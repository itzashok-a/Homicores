# HOMICORES — New Supabase Project Migration Guide (`bwlghluwgcrunqnedhug`)

## Step 1: Run 1-Click Database + Data Setup SQL
1. Open your new Supabase project (`hmoecore ventures` — `https://supabase.com/dashboard/project/bwlghluwgcrunqnedhug/sql/new`).
2. Copy the entire contents of `supabase/migrations/20261220000000_homicores_full_setup.sql` and click **Run**.
3. This creates all 8 tables (`site_settings`, `products`, `coupons`, `orders`, `customer_profiles`, `inquiries`, `product_reviews`, `gateway_secrets`), RLS policies, `track_order_status` RPC, `store-media` storage bucket, live brand config (`HOMICORES`), and categories.

## Step 2: Deploy the 7 Edge Functions
Run from the project root in PowerShell (login with the new owner's Supabase account):
```powershell
npx supabase login
npx supabase functions deploy --project-ref bwlghluwgcrunqnedhug --no-verify-jwt
```
Or deploy each function inside `supabase/functions/` via **Supabase Dashboard → Edge Functions**:
- `create-razorpay-order`
- `verify-razorpay-payment`
- `manage-razorpay-settings`
- `manage-email-settings`
- `send-order-email`
- `manage-shiprocket-settings`
- `schedule-shiprocket-pickup`

## Step 3: Connect New Supabase Keys in Website (`src/lib/supabase.ts` or Cloudflare Env Vars)
Copy your **Project URL** (`https://bwlghluwgcrunqnedhug.supabase.co`) and **Publishable Key** from **Project Settings → API Keys**, and either update `src/lib/supabase.ts` or set Cloudflare Pages environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).

## Step 4: Auth, Admin Role & Store Settings
1. **URL Configuration:** In **Authentication → URL Configuration**, set Site URL to `https://homicores.com` and add Redirect URLs:
   - `https://homicores.com/**`
   - `https://www.homicores.com/**`
   - `https://homicores.pages.dev/**`
2. **Google Login:** Enable **Google** provider under **Authentication → Sign In / Providers** with your Google OAuth Client ID & Secret.
3. **Make New Owner `/hc-portal` Admin:** Sign in once on the website with your new admin email, then run in **SQL Editor**:
   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   WHERE lower(email) = lower('itzashok77@gmail.com');
   ```
4. **Payment, Email & Courier Keys:** Sign in to `https://homicores.com/hc-portal` → **Payments & Settings** and enter your own Razorpay, Shiprocket, and Resend API keys.
