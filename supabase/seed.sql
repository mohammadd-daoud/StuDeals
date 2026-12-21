-- ============================================================================
-- seed.sql
-- Reference categories and sample offers. Idempotent via fixed UUIDs.
-- Run after migrations:  supabase db reset  (local)  or paste in SQL editor.
-- ============================================================================

insert into public.categories (id, name, slug, icon, sort_order) values
  ('11111111-1111-1111-1111-111111111111', 'Technology',    'technology',    'laptop',        1),
  ('22222222-2222-2222-2222-222222222222', 'Fashion',       'fashion',       'shirt',         2),
  ('33333333-3333-3333-3333-333333333333', 'Food & Drink',  'food-drink',    'utensils',      3),
  ('44444444-4444-4444-4444-444444444444', 'Entertainment', 'entertainment', 'film',          4),
  ('55555555-5555-5555-5555-555555555555', 'Travel',        'travel',        'plane',         5),
  ('66666666-6666-6666-6666-666666666666', 'Health',        'health',        'heart-pulse',   6)
on conflict (id) do update
  set name = excluded.name, slug = excluded.slug, icon = excluded.icon, sort_order = excluded.sort_order;

insert into public.offers
  (id, category_id, title, subtitle, merchant, description, image_url, terms, status, expires_at, redemption_limit)
values
  ('a0000001-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
    '20% off any laptop', 'Student exclusive', 'TechWorld',
    'Save 20% on the latest laptops and accessories. Perfect for your studies.',
    'https://picsum.photos/seed/techworld-laptop/800/450',
    'Valid on full-price items only. Cannot be combined with other offers.',
    'active', now() + interval '60 days', 1),

  ('a0000002-0000-4000-8000-000000000002', '11111111-1111-1111-1111-111111111111',
    'Free 3 months of cloud storage', 'For new accounts', 'CloudDrive',
    'Get 100GB of cloud storage free for three months when you verify as a student.',
    'https://picsum.photos/seed/clouddrive/800/450',
    'New customers only. Auto-renews unless cancelled.',
    'active', now() + interval '90 days', 1),

  ('a0000003-0000-4000-8000-000000000003', '22222222-2222-2222-2222-222222222222',
    '15% off everything', 'No minimum spend', 'UrbanThreads',
    'Refresh your wardrobe with 15% off the entire UrbanThreads collection.',
    'https://picsum.photos/seed/urbanthreads/800/450',
    'Online only. Excludes gift cards.',
    'active', now() + interval '45 days', 1),

  ('a0000004-0000-4000-8000-000000000004', '22222222-2222-2222-2222-222222222222',
    'Buy one get one 50% off', 'Footwear', 'StrideShoes',
    'Step into the new season — buy any pair and get a second pair half price.',
    'https://picsum.photos/seed/stride/800/450',
    'Discount applies to the lower-priced item.',
    'active', now() + interval '30 days', 2),

  ('a0000005-0000-4000-8000-000000000005', '33333333-3333-3333-3333-333333333333',
    'Free coffee with any meal', 'Weekdays only', 'CampusCafe',
    'Grab a free regular coffee when you buy any main meal, Monday to Friday.',
    'https://picsum.photos/seed/campuscafe/800/450',
    'One per visit. Dine-in only.',
    'active', now() + interval '120 days', null),

  ('a0000006-0000-4000-8000-000000000006', '33333333-3333-3333-3333-333333333333',
    '£5 off your first order', 'Delivery', 'QuickBite',
    'Hungry between lectures? Get £5 off your first food delivery order.',
    'https://picsum.photos/seed/quickbite/800/450',
    'Minimum order £15. First-time customers only.',
    'active', now() + interval '20 days', 1),

  ('a0000007-0000-4000-8000-000000000007', '44444444-4444-4444-4444-444444444444',
    '50% off annual streaming', 'Movies & series', 'StreamBox',
    'Unlimited movies and series at half the standard annual price for students.',
    'https://picsum.photos/seed/streambox/800/450',
    'Valid student verification required at sign-up.',
    'active', now() + interval '75 days', 1),

  ('a0000008-0000-4000-8000-000000000008', '44444444-4444-4444-4444-444444444444',
    '2-for-1 cinema tickets', 'Any screening', 'CinePlex',
    'Bring a friend — two tickets for the price of one, any day of the week.',
    'https://picsum.photos/seed/cineplex/800/450',
    'Booking fee may apply.',
    'active', now() + interval '40 days', 4),

  ('a0000009-0000-4000-8000-000000000009', '55555555-5555-5555-5555-555555555555',
    '25% off rail travel', 'Off-peak', 'RailGo',
    'Explore more for less with 25% off off-peak rail fares nationwide.',
    'https://picsum.photos/seed/railgo/800/450',
    'Off-peak times only. Photo ID required.',
    'active', now() + interval '180 days', 1),

  ('a0000010-0000-4000-8000-000000000010', '55555555-5555-5555-5555-555555555555',
    '10% off hostel stays', 'Worldwide', 'NomadStay',
    'Travel on a budget with 10% off hostel bookings across 80+ countries.',
    'https://picsum.photos/seed/nomadstay/800/450',
    'Subject to availability.',
    'active', now() + interval '100 days', 1),

  ('a0000011-0000-4000-8000-000000000011', '66666666-6666-6666-6666-666666666666',
    'Free gym day pass', 'First visit', 'FitZone',
    'Try before you commit — a free full-day gym pass for verified students.',
    'https://picsum.photos/seed/fitzone/800/450',
    'One pass per person.',
    'active', now() + interval '50 days', 1),

  -- An already-expired offer to exercise the "expired" UI state.
  ('a0000012-0000-4000-8000-000000000012', '66666666-6666-6666-6666-666666666666',
    '30% off vitamins', 'Limited time', 'WellnessLab',
    'Stay healthy through exam season with 30% off all supplements.',
    'https://picsum.photos/seed/wellnesslab/800/450',
    'While stocks last.',
    'expired', now() - interval '3 days', 1)
on conflict (id) do update
  set title = excluded.title, subtitle = excluded.subtitle, merchant = excluded.merchant,
      description = excluded.description, image_url = excluded.image_url, terms = excluded.terms,
      status = excluded.status, expires_at = excluded.expires_at,
      redemption_limit = excluded.redemption_limit, category_id = excluded.category_id;
