# Luck Bite

Luck Bite connects local food businesses with customers so that safe surplus food is eaten instead of thrown away.
Businesses list surplus items at a lower price. Customers discover items near them, reserve them and collect them
with a QR code or pickup code.

## Features

**Customers**
- Discover Food with a "near me" search (radius 1 / 5 / 10 / 20 km) using the browser location
- Account required to reserve (sign up with a valid 10-digit mobile number)
- Reservations are held for 1 hour, with a live countdown; if not collected in time they are cancelled automatically
- QR code and pickup code for collection, clear "Collected" status
- Favourites, Help & Support (FAQ and contact form), About, Food Safety & Trust, Terms & Privacy

**Businesses**
- Separate business sign-up, registration with map location, and admin verification before listing food
- Add, edit, hide, relist and archive food items (sold-out and expired items are hidden from customers)
- Confirm pickups by scanning the customer's QR code or typing the pickup code (verified on the server, once only)
- Impact & Performance page: items listed, reserved and collected, revenue recovered, collection and cancellation
  rates, estimated food saved from waste, weekly and monthly charts

**Administrators**
- Review and approve or reject businesses, read support requests, and view the change log
  (open the site address followed by `#admin`)

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Supabase (Postgres, Auth, Storage, Row Level Security),
Leaflet with OpenStreetMap, qrcode.react, jsQR.

## Run it locally

1. `npm install`
2. Create a `.env` file in the project folder:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
3. In the Supabase SQL Editor, run every file in `supabase/migrations`, in file-name order.
4. Make yourself an administrator (after signing up once on the site):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'YOUR_EMAIL_HERE';
   ```
5. `npm run dev`

## Deploy

The site is a static Vite build (`npm run build`, publish folder `dist`). Add the two `VITE_SUPABASE_*` values as
environment variables on the host.

## Notes

- Luck Bite does not take payments in the app. Payment, if any, is arranged with the business at collection.
- Environmental figures on the Impact & Performance page are estimates (they assume an average weight per item).
- Never commit the `.env` file.
