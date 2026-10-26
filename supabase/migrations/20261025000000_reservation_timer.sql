/*
  # Reservation timer: collect within 1 hour, or the reservation is cancelled automatically

  Run AFTER 20261024000000_fix_listing_expiry_permission.sql.  Optional feature.

  1. reservations.hold_until   : when the 1-hour hold ends (set when the customer reserves)
     reservations.cancel_reason: 'not_collected_in_time' when the system cancelled it
  2. expire_overdue_reservations(): cancels pending reservations whose hold has ended and puts the items
     back in stock (exactly what a business cancellation already does)
  3. It runs by itself every minute (pg_cron, if your project allows it) AND whenever someone reserves,
     opens their reservations, or checks / confirms a pickup, so it works even without pg_cron
  4. A pickup cannot be confirmed after the hold has ended

  To switch the timer off later:  update public.reservations set hold_until = null where status = 'pending';
  and  select cron.unschedule('luckbite-expire-reservations');
*/

-- 1. Columns ------------------------------------------------------------------------------------
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS hold_until timestamptz;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS cancel_reason text;

-- Reservations that are waiting for pickup right now get a fresh hour (change log paused for this one update)
ALTER TABLE public.reservations DISABLE TRIGGER trg_audit_reservations;
UPDATE public.reservations
   SET hold_until = now() + interval '1 hour'
 WHERE status = 'pending' AND hold_until IS NULL;
ALTER TABLE public.reservations ENABLE TRIGGER trg_audit_reservations;

CREATE INDEX IF NOT EXISTS idx_reservations_pending_hold ON public.reservations (hold_until) WHERE status = 'pending';

-- Businesses may read the hold time (but still not the pickup code)
GRANT SELECT (hold_until) ON public.reservations TO authenticated;

-- 2. The expiry function ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.expire_overdue_reservations() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r public.reservations%ROWTYPE;
  v_count integer := 0;
BEGIN
  FOR r IN
    SELECT * FROM public.reservations
     WHERE status = 'pending' AND hold_until IS NOT NULL AND hold_until <= now()
     ORDER BY hold_until
     LIMIT 200
     FOR UPDATE SKIP LOCKED
  LOOP
    -- Not written to the business change log: this is the system, not a person
    PERFORM set_config('luckbite.skip_audit', 'on', true);
    UPDATE public.reservations
       SET status = 'cancelled', cancel_reason = 'not_collected_in_time'
     WHERE id = r.id;
    UPDATE public.listings
       SET quantity_available = quantity_available + r.quantity
     WHERE id = r.listing_id;
    PERFORM set_config('luckbite.skip_audit', 'off', true);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- 3. Functions that now cancel overdue reservations first -----------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_listing(
  p_listing_id uuid, p_customer_name text, p_customer_phone text, p_quantity integer, p_session_id text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_hold timestamptz;
  v_listing public.listings%ROWTYPE;
  v_code text;
  v_id uuid;
  v_role text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please sign in to reserve a meal.';
  END IF;

  SELECT coalesce((SELECT p.role FROM public.user_profiles p WHERE p.id = auth.uid()), 'customer') INTO v_role;
  IF v_role NOT IN ('customer', 'admin') THEN
    RAISE EXCEPTION 'Only customer accounts can reserve meals.';
  END IF;

  IF length(trim(coalesce(p_customer_name, ''))) < 1 THEN
    RAISE EXCEPTION 'Please enter your name.';
  END IF;
  IF length(p_customer_name) > 100 THEN
    RAISE EXCEPTION 'Name is too long.';
  END IF;
  IF p_customer_phone IS NULL OR trim(p_customer_phone) !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit mobile number.';
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 20 THEN
    RAISE EXCEPTION 'Quantity must be between 1 and 20.';
  END IF;

  -- Free the stock of any reservation that was not collected in time, before checking availability
  PERFORM public.expire_overdue_reservations();

  -- The row is locked while we check and reduce the stock, so two people can never reserve the last item together
  SELECT * INTO v_listing FROM public.listings WHERE id = p_listing_id FOR UPDATE;
  IF NOT FOUND
     OR NOT v_listing.is_active
     OR v_listing.archived_at IS NOT NULL
     OR (v_listing.expires_at IS NOT NULL AND v_listing.expires_at <= now()) THEN
    RAISE EXCEPTION 'This listing is no longer available.';
  END IF;
  IF NOT public.business_is_approved(v_listing.business_id) THEN
    RAISE EXCEPTION 'This listing is no longer available.';
  END IF;
  IF v_listing.quantity_available <= 0 THEN
    RAISE EXCEPTION 'This item is sold out.';
  END IF;
  IF v_listing.quantity_available < p_quantity THEN
    RAISE EXCEPTION 'Only % item(s) left.', v_listing.quantity_available;
  END IF;

  LOOP
    v_code := 'LB-';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::integer, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.reservations r WHERE r.pickup_code = v_code);
  END LOOP;

  v_hold := now() + interval '1 hour';

  INSERT INTO public.reservations (listing_id, customer_name, customer_phone, quantity, pickup_code, status, session_id, customer_id, unit_price, original_unit_price, hold_until)
  VALUES (p_listing_id, trim(p_customer_name), trim(p_customer_phone), p_quantity, v_code, 'pending', p_session_id, auth.uid(), v_listing.discounted_price, v_listing.original_price, v_hold)
  RETURNING id INTO v_id;

  PERFORM set_config('luckbite.skip_audit', 'on', true);
  UPDATE public.listings SET quantity_available = quantity_available - p_quantity WHERE id = p_listing_id;
  PERFORM set_config('luckbite.skip_audit', 'off', true);

  RETURN jsonb_build_object('id', v_id, 'pickup_code', v_code, 'hold_until', v_hold);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_reservations(p_session_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Cancel reservations that were not collected in time, so the list is always up to date
  PERFORM public.expire_overdue_reservations();

  IF (p_session_id IS NULL OR length(p_session_id) < 8) AND auth.uid() IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(
      (to_jsonb(r) - 'customer_id') || jsonb_build_object(
        'listing', to_jsonb(l) || jsonb_build_object(
          'business', jsonb_build_object('id', b.id, 'name', b.name, 'business_type', b.business_type, 'location', b.location)
        )
      )
      ORDER BY r.created_at DESC
    )
    FROM public.reservations r
    JOIN public.listings l ON l.id = r.listing_id
    JOIN public.businesses b ON b.id = l.business_id
    WHERE (p_session_id IS NOT NULL AND length(p_session_id) >= 8 AND r.session_id = p_session_id)
       OR (auth.uid() IS NOT NULL AND r.customer_id = auth.uid() AND NOT EXISTS (
         SELECT 1 FROM public.user_profiles p WHERE p.id = auth.uid() AND p.role = 'business'
       ))
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.lookup_pickup(p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_code text;
  v_res public.reservations%ROWTYPE;
  v_listing public.listings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please sign in first.';
  END IF;

  PERFORM public.expire_overdue_reservations();

  v_code := public.normalize_pickup_code(p_code);

  SELECT r.* INTO v_res
    FROM public.reservations r
    JOIN public.listings l ON l.id = r.listing_id
    JOIN public.businesses b ON b.id = l.business_id
   WHERE r.pickup_code = v_code AND b.owner_id = auth.uid() AND b.status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No reservation with this code was found for your business.';
  END IF;

  SELECT * INTO v_listing FROM public.listings WHERE id = v_res.listing_id;

  RETURN jsonb_build_object(
    'reservation_id', v_res.id,
    'status', v_res.status,
    'customer_name', v_res.customer_name,
    'meal_name', v_listing.meal_name,
    'quantity', v_res.quantity,
    'total', v_res.quantity * coalesce(v_res.unit_price, v_listing.discounted_price),
    'available_until', v_listing.available_until,
    'reserved_at', v_res.created_at,
    'collected_at', v_res.collected_at,
    'hold_until', v_res.hold_until,
    'cancel_reason', v_res.cancel_reason
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_pickup(p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_code text;
  v_res public.reservations%ROWTYPE;
  v_business uuid;
  v_updated integer;
  v_at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please sign in first.';
  END IF;

  -- Cancel anything that was not collected in time first
  PERFORM public.expire_overdue_reservations();

  v_code := public.normalize_pickup_code(p_code);

  -- Lock the reservation so two people confirming at the same moment cannot both succeed
  SELECT r.* INTO v_res FROM public.reservations r WHERE r.pickup_code = v_code FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No reservation with this code was found for your business.';
  END IF;

  SELECT l.business_id INTO v_business FROM public.listings l WHERE l.id = v_res.listing_id;
  IF NOT public.owns_approved_business(v_business) THEN
    -- same message as "not found", so codes of other businesses are never revealed
    RAISE EXCEPTION 'No reservation with this code was found for your business.';
  END IF;

  IF v_res.status = 'collected' THEN
    RAISE EXCEPTION 'This pickup was already confirmed%.',
      coalesce(' on ' || to_char(v_res.collected_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon, HH24:MI'), '');
  END IF;
  IF v_res.status = 'cancelled' THEN
    IF v_res.cancel_reason = 'not_collected_in_time' THEN
      RAISE EXCEPTION 'This reservation expired because it was not collected within 1 hour.';
    END IF;
    RAISE EXCEPTION 'This reservation was cancelled.';
  END IF;
  IF v_res.status = 'pending' AND v_res.hold_until IS NOT NULL AND v_res.hold_until <= now() THEN
    RAISE EXCEPTION 'This reservation expired because it was not collected within 1 hour.';
  END IF;
  IF v_res.status <> 'pending' THEN
    RAISE EXCEPTION 'This reservation can no longer be collected.';
  END IF;

  v_at := now();
  UPDATE public.reservations
     SET status = 'collected', collected_at = v_at, collected_by = auth.uid()
   WHERE id = v_res.id AND status = 'pending';
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 1 THEN
    RAISE EXCEPTION 'This reservation can no longer be collected.';
  END IF;

  RETURN jsonb_build_object('reservation_id', v_res.id, 'status', 'collected', 'collected_at', v_at);
END;
$$;

-- 4. Who may call what ---------------------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.expire_overdue_reservations() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_listing(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_my_reservations(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.lookup_pickup(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_pickup(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.expire_overdue_reservations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_listing(uuid, text, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_reservations(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_pickup(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_pickup(text) TO authenticated;

-- 5. Run it every minute, if this project has pg_cron ---------------------------------------------------
-- (If pg_cron is not available the message below is shown and everything still works,
--  because overdue reservations are also cancelled whenever they are looked at.)
DO $do$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  BEGIN
    PERFORM cron.unschedule('luckbite-expire-reservations');
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  PERFORM cron.schedule('luckbite-expire-reservations', '* * * * *', 'select public.expire_overdue_reservations();');
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron could not be set up (%). Overdue reservations will still be cancelled when they are viewed.', SQLERRM;
END
$do$;
