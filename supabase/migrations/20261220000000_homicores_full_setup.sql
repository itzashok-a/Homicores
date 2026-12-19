-- ============================================================================
-- HOMICORES Complete Supabase Setup + Live Config Migration Script
-- Safe to run once (or re-run idempotently) in Supabase SQL Editor on new project
-- ============================================================================

-- 1. TABLES
CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY DEFAULT 'default'::text,
  config jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  category text NOT NULL,
  collection text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  code text PRIMARY KEY,
  type text NOT NULL,
  value numeric NOT NULL,
  min_order numeric NOT NULL DEFAULT 0,
  label text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY,
  created_at_label text NOT NULL,
  status text NOT NULL DEFAULT 'Confirmed'::text,
  estimated_delivery text NOT NULL,
  items jsonb NOT NULL,
  subtotal numeric NOT NULL,
  discount numeric NOT NULL DEFAULT 0,
  shipping numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL,
  coupon_code text,
  payment_method text NOT NULL,
  customer jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid,
  courier_name text,
  tracking_number text,
  tracking_url text,
  shiprocket_order_id bigint,
  shiprocket_shipment_id bigint,
  label_url text,
  pickup_status text
);

CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id uuid PRIMARY KEY,
  full_name text NOT NULL DEFAULT ''::text,
  email text NOT NULL DEFAULT ''::text,
  phone text NOT NULL DEFAULT ''::text,
  address text NOT NULL DEFAULT ''::text,
  city text NOT NULL DEFAULT ''::text,
  state text NOT NULL DEFAULT 'Maharashtra'::text,
  pincode text NOT NULL DEFAULT ''::text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id text PRIMARY KEY,
  type text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  order_id text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'Open'::text,
  created_at_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  author text NOT NULL,
  city text NOT NULL,
  rating integer NOT NULL,
  date_label text NOT NULL,
  title text NOT NULL,
  comment text NOT NULL,
  verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gateway_secrets (
  id text PRIMARY KEY,
  key_id text NOT NULL,
  key_secret text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. INDEXES
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products USING btree (category);
CREATE INDEX IF NOT EXISTS idx_products_collection ON public.products USING btree (collection);
CREATE INDEX IF NOT EXISTS idx_products_sort ON public.products USING btree (sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON public.inquiries USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.product_reviews USING btree (product_id, created_at DESC);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gateway_secrets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.gateway_secrets FROM anon, authenticated;

-- 4. RLS POLICIES

-- site_settings
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can insert site settings" ON public.site_settings;
CREATE POLICY "Admins can insert site settings" ON public.site_settings
  FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
CREATE POLICY "Admins can update site settings" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete site settings" ON public.site_settings;
CREATE POLICY "Admins can delete site settings" ON public.site_settings
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- products
DROP POLICY IF EXISTS "Public can read products" ON public.products;
CREATE POLICY "Public can read products" ON public.products
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products" ON public.products
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products" ON public.products
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- coupons
DROP POLICY IF EXISTS "Public can read active coupons" ON public.coupons;
CREATE POLICY "Public can read active coupons" ON public.coupons
  FOR SELECT TO anon, authenticated
  USING ((active = true) OR (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'));

DROP POLICY IF EXISTS "Admins can insert coupons" ON public.coupons;
CREATE POLICY "Admins can insert coupons" ON public.coupons
  FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update coupons" ON public.coupons;
CREATE POLICY "Admins can update coupons" ON public.coupons
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete coupons" ON public.coupons;
CREATE POLICY "Admins can delete coupons" ON public.coupons
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- orders
DROP POLICY IF EXISTS "Users or admins can read orders" ON public.orders;
CREATE POLICY "Users or admins can read orders" ON public.orders
  FOR SELECT TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id)
    OR (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

DROP POLICY IF EXISTS "Authenticated users can place own orders" ON public.orders;
CREATE POLICY "Authenticated users can place own orders" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (
    (status = 'Confirmed'::text)
    AND (total >= 0::numeric)
    AND (user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders" ON public.orders
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders" ON public.orders
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- customer_profiles
DROP POLICY IF EXISTS "Users or admins can view profiles" ON public.customer_profiles;
CREATE POLICY "Users or admins can view profiles" ON public.customer_profiles
  FOR SELECT TO authenticated
  USING (
    ((SELECT auth.uid()) = id)
    OR (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

DROP POLICY IF EXISTS "Users can insert own profile" ON public.customer_profiles;
CREATE POLICY "Users can insert own profile" ON public.customer_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.customer_profiles;
CREATE POLICY "Users can update own profile" ON public.customer_profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- inquiries
DROP POLICY IF EXISTS "Public can submit inquiries" ON public.inquiries;
CREATE POLICY "Public can submit inquiries" ON public.inquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'Open'::text);

DROP POLICY IF EXISTS "Admins can read inquiries" ON public.inquiries;
CREATE POLICY "Admins can read inquiries" ON public.inquiries
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;
CREATE POLICY "Admins can update inquiries" ON public.inquiries
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.inquiries;
CREATE POLICY "Admins can delete inquiries" ON public.inquiries
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- product_reviews
DROP POLICY IF EXISTS "Public can read reviews" ON public.product_reviews;
CREATE POLICY "Public can read reviews" ON public.product_reviews
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can submit reviews" ON public.product_reviews;
CREATE POLICY "Public can submit reviews" ON public.product_reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK ((rating >= 1) AND (rating <= 5));

DROP POLICY IF EXISTS "Admins can delete reviews" ON public.product_reviews;
CREATE POLICY "Admins can delete reviews" ON public.product_reviews
  FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- gateway_secrets (service_role only)
DROP POLICY IF EXISTS "Block direct client access to gateway secrets" ON public.gateway_secrets;
CREATE POLICY "Block direct client access to gateway secrets" ON public.gateway_secrets
  FOR ALL TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 5. SAFE PUBLIC TRACK ORDER RPC (hides customer PII)
CREATE OR REPLACE FUNCTION public.track_order_status(p_order_id text)
RETURNS TABLE(
  id text,
  created_at_label text,
  status text,
  estimated_delivery text,
  items jsonb,
  total numeric,
  courier_name text,
  tracking_number text,
  tracking_url text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT
    o.id,
    o.created_at_label,
    o.status,
    o.estimated_delivery,
    o.items,
    o.total,
    o.courier_name,
    o.tracking_number,
    o.tracking_url
  FROM public.orders o
  WHERE lower(o.id) = lower(trim(p_order_id))
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION public.track_order_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order_status(text) TO anon, authenticated, service_role;

-- 6. STORAGE BUCKET & MEDIA POLICIES
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'store-media',
  'store-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read store media" ON storage.objects;
CREATE POLICY "Public read store media" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'store-media'::text);

DROP POLICY IF EXISTS "Admins upload store media" ON storage.objects;
CREATE POLICY "Admins upload store media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    (bucket_id = 'store-media'::text)
    AND (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

DROP POLICY IF EXISTS "Admins update store media" ON storage.objects;
CREATE POLICY "Admins update store media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    (bucket_id = 'store-media'::text)
    AND (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  )
  WITH CHECK (
    (bucket_id = 'store-media'::text)
    AND (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

DROP POLICY IF EXISTS "Admins delete store media" ON storage.objects;
CREATE POLICY "Admins delete store media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    (bucket_id = 'store-media'::text)
    AND (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

-- 7. LIVE SITE SETTINGS & CATEGORIES SEED
INSERT INTO public.site_settings (id, config)
VALUES (
  'default',
  $cfg${"hero":{"slides":[{"id":"slide-1","to":"/collections/honeycomb","cta":"Shop Best Sellers","image":"/images/hero-cookware.webp","title":"Triply Honey Comb Cookware","eyebrow":"NEW LAUNCH · ZERO OIL SERIES","subtitle":"Stainless steel strength meets effortless zero-oil non-stick cooking."},{"id":"slide-2","to":"/collections/super-combos","cta":"Shop Super Saver Combos","image":"/images/prod-combo-set.webp","title":"Must-Have Combos For Every Home","eyebrow":"FESTIVE SALE LIVE · SAVE UPTO 60%","subtitle":"Upgrade your kitchen with 3-Pc & 5-Pc Triply Honey Comb Sets."},{"id":"slide-3","to":"/shop","cta":"Explore All Cookware","image":"/images/hero-zero-oil.webp","title":"Healthy Cooking Starts Here","eyebrow":"100% PFOA & PTFE FREE","subtitle":"Laser-etched 18/8 surgical stainless steel · Works on Gas & Induction."}],"enabled":true},"brand":{"name":"HOMICORES","email":"info@homicores.com","hours":"MON - SAT 09:00 Hrs to 19:00 Hrs","address":"Shop No. 26/27, Survey No. 824, Parshwanath 9, Near Bidco Corner, Palghar West, Maharashtra - 401404","legalName":"HOMICORES Kitchenware","showLogoIcon":true,"supportPhone":"+91 77270 69854","currencyBadge":"🇮🇳 India (INR ₹)","freeShippingThreshold":1499},"colors":{"sale":"#E11D48","primary":"#000000","footerBg":"#1F1F1F","topbarBg":"#000000","background":"#fafafa","topbarText":"#FAFAFA","cardSurface":"#f2f2f2","topbarHighlight":"#FFDDBF"},"footer":{"perks":[{"title":"Customer service","description":"Direct support Mon–Sat 09:00 to 19:00 Hrs for orders, care tips & warranty."},{"title":"Fast Free Shipping","description":"Get free express shipping across India on orders ₹1,499+."},{"title":"Secure payment","description":"Your payment information is processed securely via UPI, Cards & COD."}],"socials":{"youtube":"https://youtube.com","facebook":"https://facebook.com","instagram":"https://instagram.com","pinterest":"https://pinterest.com"},"description":"India's leading zero-oil Triply Stainless Steel & Laser-Etched Honey Comb cookware brand.","copyrightText":"HOMICORES All Rights Reserved."},"sections":{"collage":{"title":"Recommended By Top Chef of INDIA","layer1":"Made from food-grade 18/8 stainless steel, ensuring a rust-free and healthy cooking surface.","layer2":"An encapsulated aluminum core that provides consistent heat distribution, reducing cooking time and preventing food from burning.","layer3":"Crafted from AISI 430 magnetic stainless steel, making the cookware compatible with induction cooktops.","enabled":true,"card1Image":"/images/hero-zero-oil.webp","card1Title":"Zero Oil Cooking","card2Image":"/images/prod-honeycomb-kadai.webp","card3Image":"/images/hero-cookware.webp","card3Title":"Well Day Spend with HOMICORES's TRIPLY","card4Image":"/images/prod-pressure-cooker.webp"},"marquee":{"items":["Lowest Price Guaranteed","Free shipping and returns","By Air 3-Day Delivery","Same Day Dispatch"],"enabled":true},"countdown":{"image":"/images/prod-combo-set.webp","title":"BUY ANY PRODUCT & GET WOODEN SPATULA FREE","ctaLink":"/shop","ctaText":"Discover sales","enabled":true,"durationHours":86},"comparison":{"title":"INDIA'S LEADING HONEY COMB STAINLESS STEEL COOKWARE BRAND","enabled":true,"subtitle":"Made in India, Made for world","leftImage":"/images/prod-sauce-pan.webp","leftLabel":"Triply Stainless Steel","rightImage":"/images/prod-honeycomb-kadai.webp","rightLabel":"HexaPro Honey Comb"},"newsletter":{"title":"Subscribe to Our Newsletter","enabled":true,"subtitle":"Be the first to know when we launch.","successMessage":"Subscribed! Use code HOMECORE15 for 15% OFF."},"bestSellers":{"title":"Exclusive Range of Best Sellers","enabled":true},"combosRange":{"title":"SAVE UPTO 60%","enabled":true,"subtitle":"Must have combo for every home"},"legacyStory":{"body":"With decades of expertise fueling our passion, we're not just providing kitchenware, we're sharing a legacy. From our robust R&D team to our enviable laboratory and expansive sales support, we're a family dedicated to uplifting your culinary journey.","title":"More Than Just Cookware - It's Legacy","ctaLink":"/about","ctaText":"Our Story","enabled":true},"triplyRange":{"title":"Exclusive Triply Steel Range","enabled":true},"testimonials":{"items":[],"enabled":false,"backgroundImage":"/images/hero-cookware.webp"},"showcaseBanner":{"image":"/images/hero-zero-oil.webp","title":"Pure Taste. Effortless Release.","ctaLink":"/collections/honeycomb","ctaText":"Explore Honey Comb","enabled":true,"eyebrow":"Zero Oil Cooking Experience"},"featuredProduct":{"enabled":true,"stockAlert":""},"innovationStory":{"body":"That's why we decided to reinvent premium cookware. HOMICORES's Honey Comb cookware brings together the performance of stainless steel, the durability and the convenience of nonstick. The result is cookware that performs to Michelin chef standards, with the cleanup convenience you need at home. Now you can unleash your potential in the kitchen without limits.","title":"For decades the cookware industry lacked innovation. HOMICORES changed all that.","ctaLink":"/shop","ctaText":"Explore Now","enabled":true}},"categories":[{"name":"Tawa","slug":"roti-tawa","image":"/images/prod-roti-tawa.webp","tagline":"Triply Honey Comb Tawa 3.8 mm","itemCountLabel":"3 Sizes"},{"name":"Tasra & Tadka","slug":"tasra-tadka","image":"/images/prod-tadka-tasra.webp","tagline":"Triply Tasra & 11 cm Tadka Pan","itemCountLabel":"4 Essentials"},{"name":"Fry Pan","slug":"fry-pan","image":"/images/prod-honeycomb-frypan.webp","tagline":"Triply Honey Comb & Pasta Pans","itemCountLabel":"5 Sizes"},{"name":"Kadai","slug":"kadai","image":"/images/prod-honeycomb-kadai.webp","tagline":"Honey Comb & Triply Kadais with Lid","itemCountLabel":"4 Sizes"},{"name":"Tea Pan / Sauce Pan","slug":"sauce-pan","image":"/images/prod-sauce-pan.webp","tagline":"Mirror Finish SS 304 Tea & Sauce Pans","itemCountLabel":"3 Capacities"},{"name":"Biryani Pot / Casserole","slug":"casserole","image":"/images/prod-biryani-casserole.webp","tagline":"Triply Stainless Steel Casserole","itemCountLabel":"5-Yr Warranty"},{"name":"Super Cuker™ Cooker","slug":"pressure-cooker","image":"/images/prod-pressure-cooker.webp","tagline":"Outer-Lid Triply Pressure Cookers","itemCountLabel":"10-Yr Warranty"},{"name":"Super Saver Combo","slug":"combos","image":"/images/prod-combo-set.webp","tagline":"Save up to 60% on Kitchen Sets","itemCountLabel":"3-Pc to 5-Pc Sets"}],"announcement":{"slides":[{"to":"/collections/super-combos","text":"FESTIVE SALE LIVE","highlight":"🔥 BUY 2 GET 1 FREE! 🔥"},{"to":"/shop","text":"FREE EXPRESS SHIPPING ACROSS INDIA","highlight":"Use Code: HOMECORE15 for Extra 15% OFF"},{"to":"/collections/honeycomb","text":"5 TO 10 YEAR WARRANTY","highlight":"100% PFOA-Free Triply & Honey Comb"}],"enabled":true}}$cfg$::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  config = EXCLUDED.config,
  updated_at = now();

-- 8. ACTIVE COUPONS
INSERT INTO public.coupons (code, type, value, min_order, label, active)
VALUES
  ('1234', 'percent', 15, 3000, '15% OFF on ₹3000+', true)
ON CONFLICT (code) DO NOTHING;

-- 9. GRANT ADMIN ROLE FOR /hc-portal LOGIN
-- Replace email below AFTER the new owner signs up / logs in once on the website:
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- WHERE lower(email) = lower('itzashok77@gmail.com');
