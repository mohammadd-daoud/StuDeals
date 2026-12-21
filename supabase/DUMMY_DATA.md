# STUDEALS — Dummy Data Audit

This documents which seeded records are placeholders vs. real, so the founders
know what to remove before launch. **Do not bulk-delete** — remove only the
dummy offers once real businesses/offers are added and verified working.

## `categories` — KEEP (real taxonomy)
6 categories seeded with fixed UUIDs: Technology, Fashion, Food & Drink,
Entertainment, Travel, Health. These are real and used by businesses/offers.
Founders may rename/re-order them for the Lebanon market (edit in DB or a future
admin categories screen). Referenced by offers & businesses via `category_id`.

## `universities` — KEEP (real data)
20 Lebanese universities seeded (0007), including the launch targets **AUB, LAU,
BAU**. These drive email-domain verification. Keep and extend as needed.

## `offers` — DUMMY, delete before launch
12 sample offers with IDs `a0000001-…` through `a0000012-…`. They use:
- Placeholder `merchant` text (TechWorld, UrbanThreads, CampusCafe, …)
- `picsum.photos` placeholder images
- **No `business_id`** (they predate the businesses table)

**Safe to delete once real offers exist.** To remove all dummy offers:
```sql
delete from public.offers where id::text like 'a0000%';
```
Their saved_offers / redemptions cascade-clean via FKs. Do this AFTER confirming
a real admin-created offer appears correctly in the student app.

## `businesses` — EMPTY
None seeded. The first records will be real businesses the founders add via the
Admin Panel.

## `redemptions` / `offer_views` / `saved_offers` — test data only
Any rows here are from your own testing. Safe to clear before launch:
```sql
truncate public.offer_views;
delete from public.redemptions where deleted_at is null;  -- optional, test redemptions
```

## Recommended pre-launch cleanup order
1. Add 1 real business + 1 real offer via Admin Panel; confirm it shows in the student app and redeems correctly.
2. Delete the 12 dummy offers (query above).
3. Clear test redemptions / offer_views if desired.
4. Keep categories + universities.
