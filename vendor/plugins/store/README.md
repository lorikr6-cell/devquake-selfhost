# Store

A lightweight shop, run **standalone** by the self-host shell (ADR 0054) and on
**`store.devquake.com`** for DevQuake's own merch (ADR 0059: registered offline by platform
migration 0055; the owner opens it in /admin-cp/projects). Own MySQL database (ADR 0007);
decisions in [ADR 0057](../../docs/adr/0057-store.md),
[ADR 0058](../../docs/adr/0058-store-growth.md) and
[ADR 0059](../../docs/adr/0059-store-on-devquake.md).

The owner (a signed-in member, one store each) adds **products** with **options** (size,
colour…: price, code, optional stock, an optional **sale price** with a start and an end) and up
to eight **photos**; sets the **payment methods** (Stripe Checkout, PayPal Orders v2, bank
transfer, cash on delivery — straight to the owner's own accounts), **shipping zones** (countries,
flat rate, free from an amount), **seller details** and **terms**; and follows **orders**
(awaiting payment → paid → shipped → delivered, or cancelled; courier and tracking number).

Growing the shop (ADR 0058):

- **Catalogue**: product **types** with their own fields (text, number with unit, yes/no,
  choices, colour, date, link), eleven translated templates (electronics, clothing, shoes,
  books, food, cosmetics, furniture, jewellery, toys, sports, handmade); **vendors** (contacts,
  shown as the brand); search, filters, bulk publish/unpublish/delete and copying products.
- **Marketing**: **campaigns** (percentage off everything, a category or chosen products, for a
  while), **vouchers** at checkout (percent, amount, free shipping; minimum, uses, once per
  buyer), **announcements** (bar or front-page banner, with a voucher code or a campaign link),
  **newsletters** to confirmed subscribers with product cards (on offer, new), preview, test and
  batched sending.
- **Buyers**: optional **accounts** by emailed link (orders, messages with the shop, newsletter,
  deleting the account), **reviews** (moderated, or verified buyers at once), **comparison** of
  up to four products, **sharing** and a **QR code** per product, order confirmation emails.
- **Look and reach**: the shop's own **design** (logo, banner, colours, fonts, corners, cards,
  header, columns), **SEO** texts with previews and a score per product, richer JSON-LD, site
  verification, and owner-only **tracking tags** (GA4, Google Ads, Tag Manager, Meta pixel, own
  snippets) loaded after the buyer's consent.
- **Running it**: a **team** invited by link, each member with one or more roles (manager,
  products, marketing, support, shipping and delivery, maintenance) and an Overview **task
  board** for those roles with quick actions; **statistics** (sales, orders, views, conversion
  per product); **maintenance mode** with a message for buyers.
- **Automatic discounts and free shipping**: from an amount or a number of items, shown with
  hints in the cart and at checkout, before a voucher.
- **On DevQuake** (ADR 0059): members **continue with DevQuake** (their account in the shop
  from their profile: name and the consented, read-only `email` field) and are recognised on
  later visits; buyers save **delivery details** that fill in the checkout; admin settings
  `membersOpenShops` (off: only administrators open shops, members shop like visitors) and
  `promoteDevQuake` (off: a DevQuake promotion for visitors above the shop footer); the shops'
  pages and sitemap are `searchable` for robots.txt.
- **Art gallery section** (0.15.0, owner's request): with the admin setting `promoteArtGallery` on,
  everyone sees above "Made by DevQuake" what the DevQuake art gallery is and that some of its
  most appreciated works may become designs for DevQuake products (artist's consent, copyright
  kept, a possible share under terms agreed in advance, the DevQuake name on every product),
  with links to the gallery. The full flow (artists opting in, the shop choosing works, buyers
  personalising with a preview, artists' shares) is planned in `docs/art-gallery-plan.md`.
- **Members' account page** (0.11.0): a member signed in on DevQuake sees their DevQuake name
  and email (changed on DevQuake), counters of favourites, purchases (`#orders`) and cart items
  (counted in the browser) that open each list and their delivery details. Buyers without
  DevQuake see the page as before.
- **Newsletter checkbox** (0.12.0): anyone signed in to the shop (buyer session or connected
  member) gets the newsletter with one auto-saving checkbox for their account's address on the
  account page, in the footer and on `/s/:slug/newsletter` (`ShopViewer.newsletter`,
  `PUT /api/s/:slug/newsletter { on }`), confirmed at once since the sign-in proved the address.
  Visitors keep the email form with double opt-in.
- **Signed in as on DevQuake** (Store 0.10.0): once a member allowed shops to use their sign-in
  address, every shop page connects them silently (`AutoConnect`, `shopViewer` in `guard.tsx`),
  and the header shows their name; signing out of the shop (`SIGNED_OUT`) stops it.
  DevQuake's sign-in decides whose shop session counts (`sessionFits` in `buyer-session.ts`): a
  connected account only while that member is signed in on DevQuake, an emailed-link account
  only while nobody is, so another account signing in (another tab) never mixes identities. Visitors who
  came from a DevQuake page see "←" with the DevQuake mark at the right end of the header,
  returning there (tooltip "Back: devquake.com/…"; `ReturnLink` from `@devquake/ui`).
- **Interest votes** (ADR 0060, admin setting `interestVotes`, off): a product shows a vote
  instead of a price (interested or not, an optional price range, preferred fit, size, colour or
  capacity from its type's multiple-choice fields), one per signed-in member or buyer; Statistics
  shows the demand, a suggested price, expected buyers, revenue, profit, ROI and break-even from
  the owner's cost estimates. `db/seeds/devquake-merch.sql` adds DevQuake's merch catalogue and
  `db/seeds/devquake-merch-photos.sql` its branded mockups (generated by
  `scripts/merch-mockups.mjs`; WebP copies in `db/seeds/merch-photos/`). Four special bundles
  get their photos from AI renders in `db/seeds/devquake-merch-sample-photos.sql`
  (`scripts/merch-sample-photos.mjs` removes the watermark and replaces the wrong QR codes,
  address and quote); `scripts/merch-banner.mjs` makes the shop banner
  `db/seeds/merch-photos/banner.webp` the same way).
- **Display currencies** (ADR 0061, admin setting `showCurrencies`, off): buyers pick a currency
  in the shop's header, before their account and the cart (ADR 0064), and see "≈" prices at the
  ECB's daily rates; orders and payments stay in the shop's currency.
- **Favourites** (ADR 0064): signed-in buyers and DevQuake members save products with the heart;
  `/s/:slug/favorites` lists them with the date saved, the price then and now (cheaper / dearer)
  and strikes through what can no longer be bought (deleted, unpublished, voting only) or is sold
  out. Kept per person as `u<id>` / `b<id>`, like interest votes; deleted with the account.
- **Customers** (ADR 0064, area `customers`: owner, manager, support): buyer accounts and members
  who voted or saved favourites, with their orders, reviews (answered or not), votes, favourites
  and conversations (open, answered, resolved). The owner and managers block a buyer (signed out,
  no sign-in, reviews, messages, votes or favourites; orders stay) or delete the account, or
  remove a member's votes and favourites.
- **Languages**: the owner copies the labels buyers see as JSON, translates them anywhere and
  pastes them back as a new language or changes to a built-in one; buyers pick it in the shop.

Buyers need no account to order: the **shop** (`/s/:slug`, products, cart kept in the browser,
checkout, the order's page behind a secret code, seller and terms) is made of open routes;
checkout, paying, the providers' returns and webhooks, reviews, vouchers, the newsletter and
the buyers' accounts are key routes that check everything themselves. Shop and product pages are
indexable (canonical URLs, Open Graph, schema.org `Product`/`Offer`/`AggregateRating`), listed in
`/api/sitemap.xml`. At the instance's root, visitors see the first open shop.

## Routes

Owner and team pages need a member with a role allowing the page's area (`lib/roles.ts`).

| Type | Pattern                                                              | Access                                                     | File                                                                  |
| ---- | -------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------- |
| Page | `/`                                                                  | open (see top)                                             | `src/pages/home.tsx`                                                  |
| Page | `/products`, `/products/new`, `/products/:id`                        | products                                                   | `src/pages/products.tsx`, `src/pages/product.tsx`                     |
| Page | `/products/types`                                                    | products                                                   | `src/pages/types.tsx`                                                 |
| Page | `/vendors`                                                           | products                                                   | `src/pages/vendors.tsx`                                               |
| Page | `/packages`                                                          | marketing, DevQuake staff only                             | `src/pages/packages.tsx` (Quakes point packages for claims, ADR 0079) |
| Page | `/claim/:token`                                                      | open: the member the claim is for, signed in               | `src/pages/claim.tsx`                                                 |
| Page | `/orders`, `/orders/:id`                                             | orders                                                     | `src/pages/orders.tsx`, `src/pages/order.tsx`                         |
| Page | `/messages`, `/messages/:id`                                         | messages                                                   | `src/pages/messages.tsx`, `src/pages/message.tsx`                     |
| Page | `/customers`, `/customers/:key`                                      | customers                                                  | `src/pages/customers.tsx`, `src/pages/customer.tsx`                   |
| Page | `/reviews`                                                           | reviews                                                    | `src/pages/reviews.tsx`                                               |
| Page | `/marketing`                                                         | marketing                                                  | `src/pages/marketing.tsx`                                             |
| Page | `/newsletters`, `/newsletters/new`, `/newsletters/:id`               | marketing                                                  | `src/pages/newsletters.tsx`, `src/pages/newsletter.tsx`               |
| Page | `/stats`                                                             | stats                                                      | `src/pages/stats.tsx`                                                 |
| Page | `/settings`                                                          | settings                                                   | `src/pages/settings.tsx`                                              |
| Page | `/settings/design`                                                   | design                                                     | `src/pages/design.tsx`                                                |
| Page | `/settings/seo`                                                      | seo (tracking: owner)                                      | `src/pages/seo.tsx`                                                   |
| Page | `/settings/languages`                                                | settings                                                   | `src/pages/languages.tsx`                                             |
| Page | `/settings/payments`                                                 | payments                                                   | `src/pages/payments.tsx`                                              |
| Page | `/settings/shipping`                                                 | shipping                                                   | `src/pages/shipping.tsx`                                              |
| Page | `/team`                                                              | team (owner)                                               | `src/pages/team.tsx`                                                  |
| Page | `/join/:code`                                                        | member                                                     | `src/pages/join.tsx`                                                  |
| Page | `/help`                                                              | public                                                     | `src/pages/help.tsx`                                                  |
| Page | `/s/:slug`                                                           | open                                                       | `src/pages/shop.tsx`                                                  |
| Page | `/s/:slug/p/:product`                                                | open                                                       | `src/pages/shop-product.tsx`                                          |
| Page | `/s/:slug/cart`                                                      | open                                                       | `src/pages/shop-cart.tsx`                                             |
| Page | `/s/:slug/checkout`                                                  | open                                                       | `src/pages/shop-checkout.tsx`                                         |
| Page | `/s/:slug/orders/:code`                                              | open (secret)                                              | `src/pages/shop-order.tsx`                                            |
| Page | `/s/:slug/info`                                                      | open                                                       | `src/pages/shop-info.tsx`                                             |
| Page | `/s/:slug/compare`                                                   | open                                                       | `src/pages/shop-compare.tsx`                                          |
| Page | `/s/:slug/favorites`                                                 | open (signed in)                                           | `src/pages/shop-favorites.tsx`                                        |
| Page | `/s/:slug/account`, `/s/:slug/account/messages/:id`                  | open (buyer cookie)                                        | `src/pages/shop-account.tsx`, `src/pages/shop-thread.tsx`             |
| Page | `/s/:slug/newsletter`                                                | open                                                       | `src/pages/shop-newsletter.tsx`                                       |
| API  | `/health`                                                            | member                                                     | `src/api/health.ts`                                                   |
| API  | `/store` GET, POST, PUT                                              | member / settings                                          | `src/api/store.ts`                                                    |
| API  | `/store/legal` PUT                                                   | settings                                                   | `src/api/store-legal.ts`                                              |
| API  | `/store/payments` PUT                                                | payments                                                   | `src/api/store-payments.ts`                                           |
| API  | `/store/shipping` PUT                                                | shipping                                                   | `src/api/store-shipping.ts`                                           |
| API  | `/store/seo` PUT                                                     | seo                                                        | `src/api/store-seo.ts`                                                |
| API  | `/store/theme` PUT                                                   | design                                                     | `src/api/store-theme.ts`                                              |
| API  | `/store/assets/:kind` GET, POST, DELETE                              | design                                                     | `src/api/store-asset.ts`                                              |
| API  | `/store/reviews` PUT                                                 | reviews                                                    | `src/api/store-reviews.ts`                                            |
| API  | `/store/tracking` PUT                                                | owner                                                      | `src/api/store-tracking.ts`                                           |
| API  | `/store/maintenance` PUT                                             | settings                                                   | `src/api/store-maintenance.ts`                                        |
| API  | `/store/languages` GET (export), POST, PUT                           | settings                                                   | `src/api/store-languages.ts`                                          |
| API  | `/store/languages/:code` GET, DELETE                                 | settings                                                   | `src/api/store-language.ts`                                           |
| API  | `/rules` POST, `/rules/:id` PUT, DELETE                              | marketing                                                  | `src/api/rules.ts`, `src/api/rule.ts`                                 |
| API  | `/products` POST, `/products/bulk` POST                              | products                                                   | `src/api/products.ts`, `src/api/products-bulk.ts`                     |
| API  | `/products/:id` PUT, DELETE; `/:id/duplicate` POST                   | products                                                   | `src/api/product.ts`, `src/api/product-duplicate.ts`                  |
| API  | `/products/:id/photos` POST                                          | products                                                   | `src/api/product-photos.ts`                                           |
| API  | `/products/:id/photos/:photoId` GET, PATCH, DELETE                   | products                                                   | `src/api/product-photo.ts`                                            |
| API  | `/types` POST, `/types/:id` PUT, DELETE                              | products                                                   | `src/api/types.ts`, `src/api/type.ts`                                 |
| API  | `/vendors` POST, `/vendors/:id` PUT, DELETE                          | products                                                   | `src/api/vendors.ts`, `src/api/vendor.ts`                             |
| API  | `/packages` GET, POST, DELETE                                        | marketing, DevQuake staff only                             | `src/api/packages.ts`                                                 |
| API  | `/claim/:token` POST                                                 | open: the claim's member, signed in, Origin, 10/min per IP | `src/api/claim.ts`                                                    |
| API  | `/orders/:id` PATCH                                                  | orders                                                     | `src/api/order.ts`                                                    |
| API  | `/messages/:id` POST, PATCH                                          | messages                                                   | `src/api/message.ts`                                                  |
| API  | `/customers/:key` PATCH (block), DELETE                              | customers (manage)                                         | `src/api/customer.ts`                                                 |
| API  | `/reviews/:id` PATCH, DELETE                                         | reviews                                                    | `src/api/review.ts`                                                   |
| API  | `/campaigns`, `/vouchers`, `/announcements` POST; `/:id` PUT, DELETE | marketing                                                  | `src/api/campaign(s).ts`, `voucher(s).ts`, `announcement(s).ts`       |
| API  | `/newsletters` POST, `/newsletters/:id` PUT, DELETE                  | marketing                                                  | `src/api/newsletters.ts`, `src/api/newsletter.ts`                     |
| API  | `/newsletters/:id/send`, `/batch`, `/test` POST                      | marketing                                                  | `src/api/newsletter-send.ts`, `-batch.ts`, `-test.ts`                 |
| API  | `/subscribers` GET (CSV), `/subscribers/:id` DELETE                  | marketing                                                  | `src/api/subscribers.ts`, `src/api/subscriber.ts`                     |
| API  | `/team/invites` POST, `/team/invites/:id` DELETE                     | team                                                       | `src/api/team-invites.ts`, `src/api/team-invite.ts`                   |
| API  | `/team/:userId` PATCH, DELETE; `/team/leave` POST                    | team / member                                              | `src/api/team-member.ts`, `src/api/team-leave.ts`                     |
| API  | `/join` POST                                                         | member                                                     | `src/api/join.ts`                                                     |
| API  | `/s/:slug/photos/:photoId` GET                                       | open                                                       | `src/api/shop-photo.ts`                                               |
| API  | `/s/:slug/assets/:kind` GET                                          | open                                                       | `src/api/shop-asset.ts`                                               |
| API  | `/s/:slug/p/:product/qr` GET                                         | open                                                       | `src/api/shop-qr.ts`                                                  |
| API  | `/s/:slug/cart` GET                                                  | open                                                       | `src/api/shop-cart.ts`                                                |
| API  | `/sitemap.xml` GET                                                   | open                                                       | `src/api/sitemap.ts`                                                  |
| API  | `/s/:slug/checkout` POST                                             | key route                                                  | `src/api/shop-checkout.ts`                                            |
| API  | `/s/:slug/voucher` POST                                              | key route                                                  | `src/api/shop-voucher.ts`                                             |
| API  | `/s/:slug/orders/:code/pay` POST                                     | key route                                                  | `src/api/shop-pay.ts`                                                 |
| API  | `/s/:slug/orders/:code/paypal` GET                                   | key route                                                  | `src/api/shop-paypal.ts`                                              |
| API  | `/s/:slug/orders/:code/reviews` POST                                 | key route                                                  | `src/api/shop-order-review.ts`                                        |
| API  | `/s/:slug/p/:product/reviews` POST                                   | key route                                                  | `src/api/shop-review.ts`                                              |
| API  | `/s/:slug/stripe` POST (Stripe webhook)                              | key route                                                  | `src/api/shop-stripe.ts`                                              |
| API  | `/s/:slug/newsletter` POST, `/confirm` POST                          | key route                                                  | `src/api/shop-newsletter.ts`, `-confirm.ts`                           |
| API  | `/s/:slug/newsletter/unsubscribe` POST (one-click), GET              | key route                                                  | `src/api/shop-unsubscribe.ts`                                         |
| API  | `/s/:slug/account/signin` POST, GET (email link)                     | key route                                                  | `src/api/shop-signin.ts`                                              |
| API  | `/s/:slug/account` PATCH, PUT (details), DELETE, POST (sign out)     | key route                                                  | `src/api/shop-account.ts`                                             |
| API  | `/s/:slug/account/connect` POST (Continue with DevQuake)             | key route                                                  | `src/api/shop-connect.ts`                                             |
| API  | `/s/:slug/p/:product/interest` POST, DELETE (interest vote)          | key route                                                  | `src/api/shop-interest.ts`                                            |
| API  | `/s/:slug/p/:product/favorite` POST, DELETE                          | key route                                                  | `src/api/shop-favorite.ts`                                            |
| API  | `/s/:slug/favorites/:id` DELETE                                      | key route                                                  | `src/api/shop-favorites.ts`                                           |
| API  | `/products/:id/interest` PUT (vote mode and cost estimates)          | owner, products                                            | `src/api/product-interest.ts`                                         |
| API  | `/s/:slug/account/messages` POST, `/:id` POST                        | key route                                                  | `src/api/shop-threads.ts`, `src/api/shop-thread.ts`                   |

## Configuration

| Variable           | What                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `STORE_DB_*`       | The app's own database (the self-host shell sets it up).                                                                                                                                                                                                                                                                             |
| `STORE_MASTER_KEY` | 32 random bytes, base64: encrypts the owners' Stripe and PayPal secrets (AES-256-GCM). The shell generates it. Without it, Stripe and PayPal cannot be set up.                                                                                                                                                                       |
| `SMTP_*`           | The instance's mail server (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`), shared with the shell. On devquake.com the platform's `SMTP_USER`, `SMTP_PWD` and `MAIL_FROM` work too (Hostinger's server). Without a mail server there are no email sign-ups, newsletters or order confirmations. |

## Database

`db/migrations/0001_store.sql`, `0002_growth.sql`, `0003_platform_buyers.sql` (buyers'
`platform_user_id` and saved details), `0004_interest_votes.sql` (`interest_votes`, products'
vote mode and costs) and `0005_favorites_and_customers.sql` (`favorites`, buyers' `blocked_at`)
on the app's own database: `stores`,
`products`, `variants`, `product_photos`, `shipping_zones`, `orders`, `order_items`;
`store_assets`, `store_staff`, `store_invites`, `vendors`, `product_types`, `product_fields`,
`product_values`, `campaigns`, `campaign_products`, `vouchers`, `price_rules`, `announcements`,
`store_languages`, `reviews`,
`product_views`, `buyers`, `buyer_tokens`, `threads`, `messages`, `subscribers`, `newsletters`,
`newsletter_products`, `newsletter_deliveries`, `interest_votes`, `favorites`. Money in whole cents; times in UTC.

```bash
pnpm db:migrate --plugin store
```

## Development

```bash
pnpm dev   # from the repo root, then open http://store.localhost:3000
```

## Digital goods (0.18.0)

A product can carry a link (`products.link_url`, migration `0007_product_link.sql`; https:// or a path in the shop): its card in the shop and its page show an "Open" button that leads there. DevQuake's own digital goods (the art gallery and Watchtower) are added by `db/seeds/devquake-digital-goods.sql`, which also takes the T-shirt and the hoodie off the shop. Their pictures come from `devquake-digital-goods-photos.sql` (generated by `scripts/digital-goods-photos.mjs` from the ad pictures in `apps/host/public/brand/ads`; import it after the seed).
