-- Luck Bite: vegetarian / non-vegetarian classification for listings
--
-- Safe to run on a database that already has listings:
--   * The new column is NULLABLE and has NO default, so every existing listing stays "unknown" (NULL).
--     Nothing is guessed or auto-classified, and unknown listings never appear in "Vegetarian only".
--   * New listings must have a food type (enforced by a trigger on INSERT only, so existing rows,
--     stock updates from reservations, archiving, hiding, etc. keep working exactly as before).
--   * Once a listing has a food type it cannot be cleared back to unknown.
-- nearby_listings() and get_my_reservations() return to_jsonb(listing), so they include the new column
-- automatically and do not need to be changed.

ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS food_type text;

ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_food_type_check;
ALTER TABLE public.listings
  ADD CONSTRAINT listings_food_type_check
  CHECK (food_type IS NULL OR food_type IN ('veg', 'non_veg'));

CREATE OR REPLACE FUNCTION public.enforce_listing_food_type() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.food_type IS NULL THEN
      RAISE EXCEPTION 'Please choose a food type (vegetarian or non-vegetarian) for this listing.'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.food_type IS NOT NULL AND NEW.food_type IS NULL THEN
      RAISE EXCEPTION 'A listing''s food type (vegetarian or non-vegetarian) cannot be removed.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_food_type ON public.listings;
CREATE TRIGGER trg_listings_food_type
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_listing_food_type();
