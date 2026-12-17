# Changelog — Venue

## 0.128.2

- The owner's and the waiters' apps now use the venue's own time zone (or its country's) for "today": a Romanian or Hungarian venue no longer sees yesterday's bookings and takings between midnight and 2 am. Online booking uses the venue's day too, not the guest's.

## 0.128.1

- Fixes found by trying the owner's Windows app against a real server: changing a booking's details (time, party, name, table) always answered "too far ahead", and the Stock screen's changes (new ingredient, targets, deliveries, waste, counts) were refused from the owner's Windows and Linux apps. Both work now.

## 0.128.0

- Guests can ask for a pickup or delivery time later today, inside the opening hours, when the venue switches this on in the takeaway settings. Staff see the time on the order, and accepting it keeps that time.

## 0.127.0

- A busy kitchen can pause new takeaway and delivery orders for 30 or 60 minutes or until tomorrow, on the Takeaway screen. The venue page says until when. Orders already sent are not affected.

## 0.126.0

- A takeaway guest who left an email address now also hears when the order is accepted (with the time it should be ready), refused or cancelled. The address is deleted once the order is handed over, refused or cancelled.

## 0.125.0

- When ordering takeaway or delivery, a guest can leave an email address and gets one email with the order number and a link to the order. The address is not kept.

## 0.124.0

- On an Android phone with the waiters’ app 0.9.0, scanning a guest’s QR code with the camera opens that order right in the app. Without the app it opens in the browser, as before.

## 0.123.0

- Once an order is accepted, the guest’s order page shows a QR code with the order number and date. Staff scan it to open that order straight away.
- Takeaway and delivery orders have an order number. Guests see it on their order page, with whether the order is paid, and can show it when they get their order. Staff see it on the Takeaway screen and can search for it.
- When handing over an unpaid order you can now take a gift card, give a stamp (or the stamp card reward as a discount) and split the payment between cash, card and another way.
- Refunds go back the way the order was paid: a gift card's part returns to the card by itself, and you are told what to give back.

## 0.122.1

- Single dishes can be taken off a takeaway order in the apps too: the waiters’ app 0.8.0 and the owner’s app for Linux 0.7.0.

## 0.122.0

- Take single dishes off a takeaway or delivery order, or refund them, instead of the whole order: choose how many of each and write why. Card payments are refunded in part through Stripe; counter payments you give back yourself. Your guest sees what was taken off.

## 0.121.0

- A refunded order now says so everywhere: on its payment note (and the guest’s bill page), in the bills list, and in Online payments (also an order cancelled before it was handed over).
- The daily closing lists the day’s refunds apart from voided items, and Reports show what was refunded today, this week, this month and in the month you look at.

## 0.120.0

- Cancel and refund takeaway orders from the apps too: the waiters’ app 0.7.0 and the owner’s app for Linux 0.6.0. When an order is paid “another way”, they also ask how.

## 0.119.0

- Reports now have three tabs. General: revenue today, this week and this month, by day, by week and for the last 12 months. Staff and shifts: planned and worked hours, shifts and bills closed. Ingredients: what is in stock or running low, its value and what you invested (type each ingredient’s price there).
- Every report can be exported as a CSV file and printed.

## 0.118.0

- Cancel an accepted or ready takeaway order, or refund a handed-over one, with a reason your guest can read. Card payments are refunded through Stripe (give the Stripe key write access to Charges and Refunds); counter payments you give back yourself. Refunds come off that day’s takings.
- A refused order that was already paid is now refunded by itself.
- The Takeaway screen shows when its list was last updated, warns you when it cannot update, and looks again as soon as you return to the window.
- The Takeaway screen has quick filters: by payment (card online, card, cash, another way, not paid yet) and by date and time. They search all orders of the last 30 days.
- The search also finds the note of an order paid “another way”, for example “donation”.

## 0.117.3

- When a takeaway order is paid “another way”, you now write how (for example a voucher or a bank transfer). It shows on the order and in the reports.

## 0.117.2

- A green label now shows how a takeaway order was paid: on your Takeaway screen (by card online, in cash, by card or another way) and on the guest’s order page, where it takes the place of the “Pay by card” button.
- With card payment when ordering, the minimum takeaway order is now set to at least the smallest amount a card can be charged (175 HUF, or about half of most other currencies), so every order can be paid by card.

## 0.117.1

- Fixed: in dark mode, what a guest typed in the pickup and delivery form could not be seen.
- The Takeaway settings now say the smallest order that can be paid by card.
- Takeaway is now in the Settings menu too, where you set up pickup, delivery and card payment when ordering.

## 0.117.0

- Fixed: with pickup or delivery switched on, the menu pages of your venue page failed to open for a guest without a table.
- Guests can now pay a pickup or delivery order by card when they order, through your own Stripe account. On the Takeaway screen you choose: not offered, guests may, or payment required (you then get the order once it is paid).
- A paid order goes on its bill by itself when you hand it over. If you refuse a paid order, give the money back in Stripe: the Online payments page lists it.

## 0.116.1

- Fixed: the floor’s table list now shows each bill’s total with its discount and tip, as on the payment note.
- Fixed: the payment note on a waiter’s phone no longer cuts off a long tax number, and shows your local time (with version 0.6.1 of the app, which can also share or print the note after a bill is paid).

## 0.116.0

- Waiters are now alerted when guests pay a bill online or a card is declined, even when the table is not open on a screen: by browser notification and on the waiters’ phones (version 0.6.0 of the app).

## 0.115.1

- Fixed: paying by card failed with Stripe accounts that have Managed Payments switched on. Venue switches it off for its payment pages: you stay the seller and the money goes straight to you.

## 0.115.0

- When guests pay a bill on their phones, the table’s screen now opens the payment note by itself, with the print window ready.
- If a guest’s card is declined, the table’s screen shows a warning with the reason. For this, add the event **payment_intent.payment_failed** to your webhook in Stripe (Developers, then Webhooks, then your destination).

## 0.114.1

- The Stripe setup instructions now say how Apple Pay and Google Pay appear to guests.

## 0.114.0

- Settings: the card payments box has a **?** button in its corner. It opens step-by-step instructions for setting up a Stripe test account, with your webhook address ready to copy.

## 0.113.1

- Fixed: paying by card at the table, leaving a tip and paying a share failed with newer Stripe accounts ("The card payment page could not be opened"). Trying again after a failed attempt now works too.

## 0.113.0

- The public pages of a demo venue (its menu, venue page and booking form) now open only for you, signed in, or from one of its table codes. Nobody else can send a demo a test order or booking.

## 0.112.0

- The demo venue now also shows takeaway and delivery orders, the venue page with ratings, opening hours and an online booking request, a happy hour, gift and loyalty cards, suppliers with orders, worked hours and the rota. If you already have a demo, delete it and make it again to see them.

## 0.111.0

- Waiters can now answer takeaway and delivery orders on their phones: accept or refuse, mark ready and record the payment. This needs version 0.5.0 of the waiters' app.

## 0.110.0

- A new takeaway or delivery order now also notifies the waiters' phones, not only the browsers. Phones need version 0.4.1 of the waiters' app.

## 0.109.0

- The manual has new pictures of every screen, and two new chapters: "Takeaway and delivery" and "Your venue page".

## 0.108.0

- The Linux and Windows owner apps can now say how a takeaway or delivery order was paid, which puts it on a bill, and open its payment note on the website. You need the next version of the app for this.

## 0.107.0

- Takeaway and delivery orders can now go on a bill: when you hand one over, say whether the guest paid in cash, by card or another way. It then counts in your sales, the daily closing and the reports, and has its own payment note. You can still hand an order over without a bill, and add it to one later.

## 0.106.0

- A payment note now stays as it was when the bill was paid. If you later change your address, legal name, logo, currency or tip settings, old notes don't change. Bills paid before this update still follow your current details.

## 0.105.0

- In Reports, every paid bill now shows its payment note number and a "Payment note" link that opens the note as it is printed for the guest. The bill search also finds a bill by that number, with or without your prefix (for example 123 or A000123).

## 0.104.0

- When you accept a takeaway or delivery order you can say in how many minutes it will be ready (the field starts at your usual preparation time). The guest sees "Estimated ready around 14:35" on their order page, and you see the time on the Takeaway screen.

## 0.103.0

- You can now move the photos of your venue page's gallery earlier or later: each photo in the editor has Earlier and Later buttons, and guests see them in that order.

## 0.102.0

- Accepted takeaway and delivery orders now show on the kitchen, bar and coffee screens, marked 🛍️ (pickup) or 🛵 (delivery) with the guest's name. Each station sees only its own items and taps the order when its part is made. Accepting an order also takes its dishes' recipes off the stock, as a table order does.
- The QR code on the venue page now looks like the “Share and print” card in the settings (the venue's name above the code) and fits beside the opening hours.

## 0.101.0

- The owner's Windows and Linux apps now show takeaway and delivery orders: a Takeaway screen to accept or refuse each order and mark it ready and handed over, and a tile on the overview with the number waiting.

## 0.100.0

- Your venue page can now show a photo gallery: add up to 8 photos on the “Venue page” screen (they are shrunk in your browser), give each a short caption and remove any of them. Guests see them as a grid and open one large with a click.

## 0.99.0

- Guests without a table can now order for pickup or delivery from your venue page. Switch it on in the new Takeaway screen (staff menu): pickup and delivery separately, an optional minimum order, the usual preparation time and a note about where you deliver. The guest gives a name and a phone number (and an address for a delivery) and follows the order on their own page; they pay when it is handed over.
- On the Takeaway screen you accept or refuse each order, mark it ready and then handed over, and search the list by name, phone or dish. Waiters and managers hear about a new order at once. A guest's contact is deleted after 30 days.
- The venue page's “Full menu with allergens” link now opens every category in its own container with all its items, descriptions, ingredients and allergens, under a search field that stays at the top while you scroll.
- Beside the opening hours the venue page now shows the venue's QR code, as in the settings.

## 0.98.1

- “Made with DevQuake Venue” now sits at the bottom right of every venue page screen (the page and each category), and “DevQuake” links to devquake.com.

## 0.98.0

- The menu on your venue page now guides guests: with only a few items (up to 7) they are listed on the page; with more, the page shows the categories with the number of items in each, and a click opens that category on its own page with a way back and to the next category. A search field appears only in a category with more than 7 items.
- Under each dish guests read its short description and what it is made of (from its recipe, names only); a dish with only a description shows it in italics with a small flourish.
- A new “Good to know” box lists what applies to your venue: prices include VAT, allergens, happy hour, loyalty card, card payment, online booking and ordering at the table.
- Guests who open the page from the QR code on their table can collect an order across all categories and send it as one order to the waiter (who confirms it, as with the table sticker), call the waiter and rate the visit. The table's sticker page has a “Visit our page” link.
- On the “Venue page” screen, “Print the page and menu” prints the page first and then every category on a sheet of its own, without the search field.

## 0.97.1

- You can now switch your venue page on and off right on the overview, in the “Your venue page” box, where it also shows the link that opens the page and the link to customise it.

## 0.97.0

- The “Venue page” screen now shows how many times your page was opened in the last 7 and 30 days, and how many of those came from the QR code you print there. Only numbers are counted, nothing about the visitors; your own visits do not count. Needs migration 0046 in the venue database.

## 0.96.0

- On the “Venue page” screen you can now print the QR code of your venue page, for the door, the tables or the bills, and copy its link for social media. Guests who scan it land on your page.

## 0.95.1

- On your venue page the menu now looks the way you designed it (your background, font and colours) when you show your design on the online menu; without a design it stays a simple list in the page's colours. The search field is only on the online menu page, not on the venue page.

## 0.95.0

- Your venue page can show a notice at the very top, for example holiday hours or “closed today”: type a short text under “Venue page” in the settings, tick “Show the notice” and save. Untick it when it no longer applies. Needs migration 0045 in the venue database.

## 0.94.0

- The Windows and Linux owner apps get a “Guests’ feedback” screen: the average rating, how many ratings and the newest comments with their stars, with a search box. It shows what the website's “Guests’ feedback” page shows.

## 0.93.0

- Your venue page now looks like your own website: the DevQuake bar at the top is hidden for guests, and only a small language picker stays. Signed in as the owner you also see an edit link above the page.

## 0.92.0

- Your venue page can now have a cover picture: one wide banner at the top. Choose a picture under “Venue page” in the settings; it is shrunk in your browser and saved at once, and you can remove it any time. Needs migration 0044 in the venue database.

## 0.91.0

- The Windows and Linux owner apps can now show the address of your venue page and switch it on or off, on the Venue screen, so you can put it online or take it down without opening the website. Looks, texts and links are still edited on the website.

## 0.90.0

- The page a table's QR sticker opens now has everything in one place: the menu, the “Call the waiter” button and ordering as before, plus a button to book a table (when online booking is on) and the form to rate the visit and leave a comment. Print a sticker per table on the Tables page; you read the ratings under “Guests’ feedback”.

## 0.89.0

- Your venue now has its own page for guests at `venue.devquake.com/v/<your address>`, made from what Venue already knows: your name and logo, a tagline and a few words about you, the menu with prices, the opening hours, the average rating (from three ratings, never the comments), a button to book a table (or to call you) and a footer with your address, phone, email and your own links with a small icon and a label (up to 8, https only). Switch it on under “Venue page” in the settings, choose a light or dark look and an accent colour, and decide which sections show. The overview has a tile and a link that opens the page. Needs migration 0043 in the venue database.

## 0.88.0

- Guests who scan the QR code on their table can now rate their visit with 1 to 5 stars and leave a comment for you, on the same menu page that has the “Call the waiter” button and the link to book a table. You read it all under “Guests’ feedback”, a new tile on the overview with the average rating, the number of ratings and the newest comments, which you can search and filter by stars. Nothing about the guest is kept, not even a name; a table can send one every 30 minutes, and feedback is deleted after 400 days. Needs migration 0042 in the venue database.

## 0.87.0

- A new “Online payments” page lists the last 60 card payments guests made on their phones (whole bills, shares, items and tips) with the time, the table, the amount and Stripe's reference, with a search box. Open it from the “Paid by card online” box in the reports.

## 0.86.0

- The Windows and Linux owner apps get an “Online payments” list: the last 60 card payments guests made on their phones (whole bills, shares, items and tips) with the time, the table, the amount and Stripe's reference, so you can match them with your Stripe dashboard. (Needs the next app version.)

## 0.85.0

- The Help screen of the Windows and Linux owner apps can now show each screen's picture with its numbered notes, as the website manual does. (Needs the next app version.)

## 0.84.0

- The Windows and Linux owner apps get a Help screen with the user manual: the quick start and what every screen is for, with its numbered notes, in your language. The pictures stay on the website manual, which the screen links to.

## 0.83.0

- The monthly report's “Paid by card online” box now also says how many of those payments were shares or items that guests paid for, and how many were tips, each with its amount. The owner apps for Windows and Linux show the same line.

## 0.82.0

- The waiters' phones now get a notification when a guest leaves a tip by card after paying: the table's waiter, or the waiters and managers on shift. It needs the newest Android and iPhone apps; older apps just do not show it.

## 0.81.0

- Guests who pay by card can now pay for the items they had: on the bill they tick their items (with + and −) and pay exactly those, with the tip and any discount shared in proportion. Items another guest already paid for, or is paying for, cannot be picked again, and the last guest pays exactly what is left. Needs migration 0041 in the venue database; without it the equal share and the typed amount keep working.

## 0.80.0

- When a guest leaves a tip by card after paying, the floor now shows a green notice with the table and the amount (with a sound) until you tap “Got it”, and the table’s waiter, or the waiters and managers on shift and the owner, get a browser notification. The tips were only in the day’s closing before.

## 0.79.1

- The pictures in the user manual now carry red numbers, with a short list under each picture saying what every number is, so you can see exactly where to tap. The pictures also show real examples: open bills, a guest calling, shifts and bookings.

## 0.79.0

- The user manual is now an illustrated guide you can follow to set up your whole venue: a quick start, then every screen in turn (the overview, settings, menu, tables, staff, stock, the floor, bills, the kitchen, reservations, closing, what your guests see, hygiene, hours, rota, gift cards, loyalty cards, reports) with a picture and a description of what to do there. It is in all six languages; the pictures show the English screens.

## 0.78.1

- The link to the user manual no longer shows on the public menu or on any other page a guest sees (a bill, a booking, a table’s sticker); it stays for you, signed in.

## 0.78.0

- When an online card payment could not be applied to a bill, the warning now says exactly what to refund: the amount and Stripe’s payment number (one tap copies it) with a link to your payments in Stripe, on the tablet and in Settings. Needs migration 0040 in the venue database; warnings raised before it show as before, without the amount.

## 0.77.1

- The count of open booking requests now shows on “Reservations” in the side menu of every staff page (Kitchen, Calls, Hygiene, Hours, Rota, Gift cards, Loyalty cards, Closing, Stock and Suppliers), not only on the floor and the Reservations page.

## 0.77.0

- The daily closing now shows what the guests paid by card online that day (whole bills, their shares, and tips left after paying), with the tips on their own line, so you can match it with your Stripe payments of the day. It is already inside the card takings and not in the drawer, so the cash count is unchanged.

## 0.76.0

- Guests can now pay only their own share of the bill by card. On the bill page, “Pay only my share” offers “one of N people” (2 to 12) or an amount of their own; each guest pays on Stripe’s secure page from their own phone, straight to your Stripe account. The bill shows what was already paid online and what is still due, and it closes by itself when the shares add up to the total. If the guests do not pay all of it online, the waiter takes the rest at the table: the tablet shows “already paid online” and asks only for the rest. A bill with online shares cannot be split at the till (the rest is paid in one go). If an online payment cannot be applied (the bill changed, or it was paid at the table meanwhile) it is flagged on the tablet as before, so it can be refunded in Stripe. Needs migration 0039 in the venue database.

## 0.75.0

- The menu on the left of the floor now follows you: it is also on the Kitchen, Bar and Coffee machine screens, Calls, Reservations, Hygiene, Hours, Rota, Gift cards, Loyalty cards, Closing, Stock and Suppliers (for managers), with the page you are on marked. Move between them without going back to the floor. The “back to floor” buttons in the page headers are gone (the Floor entry in the menu does the same).

## 0.74.0

- Guests can now leave a tip by card after the bill was paid. For 24 hours the paid bill’s page offers your tip choices (or an amount of their own), paid on Stripe’s secure page straight to your Stripe account. It needs card payments switched on and tips not off. A tip counts as tips and card takings of the day it arrives and shows in the month’s “Paid by card online”; it is not part of the bill.
- The floor’s buttons (Kitchen, Bar, Coffee machine, Calls, Reservations, Hygiene, Hours, Rota, Gift cards, Loyalty cards, Closing, Stock, Suppliers) are now a menu on the left of the floor page, collapsed to icons until you open it, so the page itself has more room. Everyone still sees only the buttons their role allows, and the open booking requests show as a count on Reservations.

## 0.73.0

- The waiters’ phones now get an alert, in their own language, when an online card payment could not be applied to a bill, with the table’s name: “Card payment: check T5”. It reaches the Android and iPhone apps from the next app release on (older apps simply do not show it). It goes to the table’s waiter, or else to every waiter and manager on shift.

## 0.72.0

- When an online card payment arrives that the bill cannot take (the bill changed after the guests started paying, or it was paid at the table meanwhile), the staff now get a browser notification so the refund is not forgotten: the table’s waiter, or else every waiter and manager on shift and the owner’s browser, at this venue only. It shows a warning sign, the table and the amount. Phones with the Android and iPhone apps are not notified yet.

## 0.71.0

- The monthly report now shows how much guests paid by card on their phones that month (how many payments and the total, before Stripe’s fees), so you can match it against your Stripe dashboard. The owner’s apps receive the same numbers.

## 0.70.0

- The overview of the owner’s Windows and Linux apps now has a “Card payments at the table” card: whether card payments are on (and in test or live mode), how many online card payments came in over the last 24 hours and their total, and any online payment that could not be applied to a bill, so you can refund it in Stripe. It is read-only: the keys are still set up in Settings on the website.

## 0.69.0

- New “Support” page in Settings for venues that support DevQuake with a share of their sales (VIP venues): send a problem or a feature request straight from your venue. We read every message and email you when it is resolved. Other venues see how to become a VIP. Supporting stays voluntary and Venue works the same without it.

## 0.68.0

- The top menu now underlines the page you are on in DevQuake orange (the whole Settings area counts as one place).
- The Settings pages (General, Menu, Stock, Suppliers, Tables, Staff, Tablets) now have a floating menu on the left on wide screens. It starts collapsed, showing only icons; the « » button opens it to show the names, and Venue remembers your choice. It never covers the page (the page makes room for it) and marks the page you are on. On narrow screens you still get the row of tabs.

## 0.67.0

- Guests can now pay their bill by card on their phone. Once your DevQuake server has switched it on and you have saved your Stripe keys and switched card payments on in Settings, the guests’ bill page shows a “Pay by card” button that opens Stripe’s secure payment page. The money goes straight to your own Stripe account; DevQuake never holds it and nobody at the venue sees the card. The bill closes by itself as paid by card as soon as Stripe confirms the payment, and the tablet shows “Paid by card online”.
- Settings shows the address to add as a webhook in your Stripe account. If money ever arrives that the bill cannot take (the bill changed after the guest started paying, or it was paid at the table meanwhile), the tablet warns the staff and Settings lists it until you mark it handled; you refund it in your Stripe dashboard.
- This is not a fiscal receipt; refunds are made in your Stripe dashboard.

## 0.66.0

- Preparing card payments at the table: once your DevQuake server has switched it on, Settings gets a “Card payments at the table (Stripe)” card where you save your own Stripe keys. They are stored encrypted and never shown again. Guests cannot pay by card yet; paying comes in a later update.

## 0.65.0

- When you support DevQuake with a share of your sales, the monthly report now shows it: the share, the month’s net sales and the amount, with the PayPal link. The owner’s Windows and Linux apps show it in their reports too.

## 0.64.0

- New in Settings: “Support DevQuake (optional)”. If you like Venue, you can choose to give DevQuake a small share of your sales (up to 10 %), every day or every month, to help us improve it and keep supporting it. It is voluntary, off by default and you can change or stop it at any time. Nothing is taken automatically: Venue works out the amount from your net sales (without VAT and tips) and links to PayPal.

## 0.63.0

- The overview of the owner’s Windows and Linux apps now lists this month’s five best-selling items with how many were sold.

## 0.62.0

- The overview of the owner’s Windows and Linux apps now shows the takings of the last seven days next to today’s.

## 0.61.0

- The overview of the owner’s Windows and Linux apps now shows who is clocked in right now and since when, and the Hours screen marks the people who are clocked in. Clocking in and corrections stay on the tablets and the website.

## 0.60.0

- The overview of the owner’s Windows and Linux apps now lists today’s bookings (time, name, number of guests and table), not only how many there are.

## 0.59.0

- The overview of the owner’s Windows and Linux apps now also shows how many guest orders are waiting for an answer, with a link to the Guest orders screen.

## 0.58.0

- The overview of the owner’s Windows and Linux apps now shows how many online booking requests are waiting for an answer, with a link to the Reservations screen.

## 0.57.0

- The owner’s Windows and Linux apps have a new “Guest orders” screen: it lists the orders guests sent from the table and waiting for an answer, and you can confirm one (it goes onto the table’s bill and to the kitchen and bar) or refuse it.

## 0.56.0

- The owner’s Windows and Linux apps can now sell a gift card from the “Gift cards” screen: type the amount and how it was paid, and the app shows the code to hand to the guest. The money goes into today’s drawer like a sale at the till.

## 0.55.0

- The owner’s Windows and Linux apps have a new “Venue settings” screen: change the venue’s name, switch the public menu on or off, and allow or stop guests ordering from the table. Country, currency and VAT rates stay on the website.

## 0.54.0

- The owner’s Windows and Linux apps have a new “Tips” screen: choose no tips, percentages to choose from, or one fixed amount, as on the website.

## 0.53.0

- The owner’s Windows and Linux apps have a new “Online booking” screen: switch online booking on or off, set the largest group, how far ahead and how much notice, open the guests’ booking page, and change the opening hours that online booking offers times inside.

## 0.52.0

- The owner’s Windows and Linux apps can now switch courses on or off from the Menu screen and set each dish’s course (starters, mains, desserts) when editing it.
- Fixed: changing a dish in the Windows or Linux app reset its course to “none”; it now keeps it.

## 0.51.0

- A loyalty reward can now also be given when only some guests pay their part: in the split panel, type the card and tick “Give the reward”; the percentage comes off that part only and the stamps come off the card. As on a whole bill, a bill that already has a discount gets no second one.

## 0.50.0

- The owner’s Windows and Linux apps have a new “Gift cards” screen: what you still owe on cards with money left, every card with its balance, who sold it and when it was last used, a search over the code, and a way to cancel a card. Selling and paying with a card stay at the till.

## 0.49.0

- A loyalty reward can now be a discount: in Settings, give the reward a percentage. When a guest’s card is full, the pay panel offers “Give the reward” and takes that percentage off the bill (the stamps come off the card). Leave the percentage empty if the reward is something you hand over, like a free coffee. A bill that already has a discount gets no second one.

## 0.48.0

- Paying with more than one method now has an “equal shares” helper: type the number of guests (2 to 20), see each guest’s share (a leftover cent goes to the first guests), pick how each one pays, and fill in the amounts with one tap. It works on the whole bill and on a split part.

## 0.47.0

- The owner’s Windows and Linux apps have a new “Loyalty” screen: switch the stamp cards on or off, set the stamps for a reward, the smallest bill that earns a stamp and the reward, and see the month’s cards made, stamps given and rewards given.

## 0.46.0

- A gift card can now pay a part of a split bill: the split panel has a “Gift card code” field with Check, like paying a whole bill. The card pays what it can of that part and the rest is paid in cash, by card or with several methods. A wrong code is caught before anything is moved or paid.

## 0.45.0

- When some guests pay their part of a bill, they can now pay it with more than one method (for example part cash, part card): the split panel has “Pay with several methods”, with the same amounts check as paying a whole bill. A wrong sum is caught before anything is moved or paid.

## 0.44.0

- The waiters’ phone apps (Android 0.3.3, iPhone 0.3.3) have a new “Loyalty” tab: make a loyalty card for a guest, look a card up by its code and give the reward when it is full. The card can be shared as a link, and the guest sees their stamps on their own phone.
- A card lookup now tells “loyalty is switched off” apart from “no card with that code”.

## 0.43.0

- Reports now show how the loyalty cards do: for the month, the cards made, the stamps given and the rewards given.
- Only the daily totals are counted (numbers, no card codes, no guests), and they are deleted after 2 years.
- Migration `0032_venue_loyalty_days.sql` (import it in phpMyAdmin). Counting starts from the day it is imported.

## 0.42.0

- A bill printed before it is paid now has its own number, “Pre-bill no.” (for example P000012), given the first time it is printed or shared from a phone; every reprint shows the same number. The numbers are a separate series, so the payment notes’ serial numbers stay without gaps.
- When the bill is paid, the payment note shows its serial number and, as a reference, the pre-bill number that was printed for the guest.
- Migration `0031_venue_prebill.sql` (import it in phpMyAdmin).

## 0.41.1

- A sold-out item on a table's menu (the waiter's order list and the guest's menu at the table) showed a code (“table.soldOut”) instead of “Sold out”; it now reads correctly, in all six languages.

## 0.41.0

- Managers can now open Stock and Suppliers (with the purchase orders) from the tablet: the floor shows both buttons to managers, next to “Closing”. They count stock, add ingredients, and make and receive orders like the owner.
- Waiters, kitchen and bar still cannot open them. Filling the Shopping list from the stock stays with the owner, because it uses the owner’s own DevQuake sign-in.

## 0.40.1

- A loyalty card can now also get its stamp when some guests pay their part of a bill: the split panel has a “Loyalty card” field. A wrong code is caught before anything is moved or paid.

## 0.40.0

- Loyalty stamp cards. Switch them on in Settings: choose how many stamps earn a reward, the smallest bill that earns a stamp and what the reward is (for example a free coffee).
- A new “Loyalty cards” button on the floor: make a card for a guest (a short code, no name), look a card up and press “Reward given” when it is full.
- When paying a bill, type the guest’s card code and the bill adds a stamp. A wrong code is caught before the payment is saved.
- The guest can open their card on their phone (a link with the code) and see their stamps.
- Managers see every card with a search bar. Cards hold only a code and a number of stamps and are deleted after 2 years without a stamp.
- Migration `0030_venue_loyalty.sql` (import it in phpMyAdmin).

## 0.39.2

- On the Hygiene page the button that adds the usual checks showed a code (“hygiene.preset”) instead of its name; it now reads “Add the usual checks”, in all six languages.

## 0.39.1

- The floor now has buttons for the Kitchen, Bar and Coffee machine screens, so staff on a tablet can open them without typing an address.

## 0.39.0

- Waiters can share or print the bill from their phone: in the Venue app (Android 0.3.2, iPhone 0.3.2), a table has “Share the bill” and “Print the bill”. It sends the bill as plain text in the app's language: your venue's details, the items with and without VAT, the VAT, the tip and the total, and the serial number once the bill is paid. Paying still happens on the tablet.

## 0.38.0

- A tidier top bar for the owner: the pages used once to set things up (Menu, Stock, Suppliers, Tables, Staff, Tablets) moved under Settings, which now has its own tabs (General, Menu, Stock, Suppliers, Tables, Staff, Tablets). The top bar keeps what is used every day: Overview, Floor, Kitchen, Reservations, Hygiene, Clock, Rota, Gift cards, Closing, Reports and Settings. Only the owner sees these pages; staff on a tablet reach their pages from the floor as before.

## 0.37.0

- Paying one bill with more than one method: under “Finish bill”, choose “Pay with more than one method”, enter how much was paid in cash, by card and in another way, and pay once the amounts add up to what is due (a gift card's part is already taken off). The day's closing counts each part in its own method, and the payment note lists each part.

## 0.36.1

- Printing the payment note now prints only the note: no site header, banners or menus. The paper is set to 80 mm wide and as long as the note, in the print preview and on the printer. The venue's name and details at the top and the closing text, which were missing from the printout, are back.

## 0.36.0

- Your logo on the payment note: in Settings, under the payment note details, choose a picture (PNG, JPEG or WebP); it is shrunk in your browser and printed at the top of the note, in black and white. You can remove it again.
- On a table there is now a single printer button for the bill (hover it to read “Print the bill”); the second print button that printed the whole page is gone.

## 0.35.3

- The payment note is shown as white paper with black text on the screen, also in dark mode, so it is easy to read before printing.

## 0.35.2

- Fixed the floor and the tablet not opening (“Temporarily unavailable”) when a table had an item marked as brought that the kitchen or bar had not marked as made. They open again and count it as brought.

## 0.35.1

- If the floor cannot load, it now says what went wrong instead of only “Temporarily unavailable”, so the problem can be found and fixed.

## 0.35.0

- A proper bill to print: on a table, “Print the bill” now prints only the payment note, not the web page. It shows your venue's details, the date and time, the table and waiter, the booking that sat at the table (time and guests), every item with its quantity and its price with and without VAT, the VAT by rate, a discount, the tip, a gift card if one paid, how the rest was paid and the grand total. A paid bill gets a serial number that counts up by one for every bill. Narrow printer rolls (80 mm) and A4 both work. It says plainly that it is a payment note, not a fiscal receipt: the fiscal receipt still comes from your certified till.
- New in Settings: “Details on the printed payment note”. Enter the company's legal name, registered address and VAT or tax number (the EU's minimum for an invoice; in Hungary the adószám, in Romania the CUI), and optionally the registration number, phone, a prefix for the serial number and a closing line. The print page tells you what is still missing.

## 0.34.0

- Gift cards: sell a card for an amount (cash, card or other) on the new Gift cards page; it gets a code to hand to the guest. At the end of a bill, type the code under “Finish bill”, tap “Check” to see the balance, and the card pays up to its balance first; the rest is paid as usual. Managers see every card with what is left on it and can cancel one. The day's closing lists what the day's gift card sales took in (it is in the drawer) and what gift cards paid. Cards that are used up are deleted after two years; cards with money left stay.

## 0.33.1

- While a happy hour runs, the normal price is shown crossed out next to the lower one on the public menu, when guests order from the table and on the tablet's menu.

## 0.33.0

- Happy hours: in Settings you can give a percentage off the whole menu or one category at set times (for example 20 % on drinks on weekdays 17:00–19:00). Dishes added to a bill during the happy hour are charged the lower price on the website, the tablets and the phone apps, and guests see it on the public menu and when ordering from the table. Set the venue's time zone there too: the rules follow that clock. The price is fixed when a dish is added, so a bill keeps it after the happy hour ends.

## 0.32.0

- A new online booking request now also notifies the waiters' and managers' phones (the Android and iPhone apps), not only the browsers. The message only says that a request is waiting; it carries no name or phone number.

## 0.31.0

- The owner's Windows and Linux apps can now show the weekly rota (plan, change and remove shifts, copy last week) and the month's hours of everyone, worked and planned. Clocking in and correcting hours stay on the tablets and the website.

## 0.30.3

- Accepting or declining a guest's online request in the owner's Windows or Linux app now emails the guest too, like on the website (before, only the website did).

## 0.30.2

- Guests who open the public menu from their table (the address of the menu followed by `?t=` and the table sticker's code) now also get the “Call the waiter” button, as on the sticker page. Without a table there is no button, so nobody can ring a table from afar.

## 0.30.1

- When you accept or decline an online booking request, the screen now tells you what happened to the guest's email: sent, no email address given, the address already got its emails for today, or the email could not be sent. When the guest was not emailed, the message asks you to call them.

## 0.30.0

- **A notification for every new booking request.** When a guest sends a request on the booking page, the waiters and managers (and the owner's browser) with notifications turned on get a notice: “New booking request”, with the number of guests, the day and the time. Tap it to open the Reservations page. Only this venue's staff are told; never the kitchen or bar.

## 0.29.0

- **Courses.** In Settings the owner can switch on “The waiter sends each course”. Each dish in the menu editor then gets a course: no course (goes at once, e.g. drinks), starters, main courses or desserts.
- At the table the waiter taps **Send next course**. Until then the kitchen and bar do not see that course's dishes: their screens list them as held, so the cooks know what is coming. Each dish on the bill shows its course and whether it is held.
- With courses off nothing changes: everything goes to the kitchen and bar at once.

## 0.28.0

- **The guest gets an email with your answer.** The online booking form now asks for an email address. When you accept or decline a request on the Reservations page, the guest gets a friendly email in their own language with a link to their booking page. The address is used only for that one email and then removed.
- **Your own words.** In Settings you can write the text of the “accepted” and “declined” emails (leave a text empty to keep the friendly default). You can use the guest's name, the day, the time, the number of guests and your venue's name in it.
- The default “declined” email is kind: it says the venue cannot honour the request at that time and invites the guest to try another day or time.

## 0.27.0

- **Opening hours.** In Settings the owner sets the opening and closing time of each weekday (or marks a day closed). They are shown on the booking page.
- **Guests see only times that are really free.** On the booking page the time is now chosen from buttons: only times inside the opening hours (the last one an hour before closing), after the notice you set, and with a table of enough seats that nobody else holds around that time. If a day or group size has no free time, the page says so.
- A request now holds a table right away (the smallest one that fits), so two guests cannot ask for the same table. The table shows on the request in Reservations.
- **A paid bill frees the table.** When the bill of a table whose booking was marked “seated” is paid, the booking is marked done and that time is open for other guests again.

## 0.26.1

- Guests without an account (the public menu, a table's page, the booking pages) no longer see the “← Back” bar with the page name and address at the top; they see just the page and its actions.

## 0.26.0

- **Online booking.** In Settings the owner can switch on a public booking page (`/book/<your venue>`), also linked from the public menu. Guests choose a day, a time, how many people, give a name and a phone number, and send a request. The owner sets the largest group, how many days ahead and how many hours of notice.
- A request is not a booking yet: it shows on the Reservations page (with a count on the floor screen) where the owner, a manager or a waiter accepts or declines it. The guest follows the answer on their own booking page and can cancel it there.
- Guests' details are kept like other bookings: deleted 30 days after the day. Online requests are limited per venue and per phone number against abuse.

## 0.25.0

- New page **Rota** (`/rota`, also linked on the floor screen): the week's planned shifts for the whole team. The owner and managers add, change and delete shifts (also ones that end after midnight) or copy last week's rota onto an empty week; everyone on the tablet sees the team, with their own shifts highlighted, and the planned hours per person.
- The Hours page now shows each person's planned hours next to the hours they worked.
- Everything you can print now shows a printer icon; its name appears when you hold the pointer over it.
- Planned shifts are deleted 400 days after their day.
- The row of admin links at the top (Overview, Floor, Menu, Stock, …) is now shown only to the owner of a venue, no longer to every signed-in member.

## 0.24.1

- When “Get notifications on this device” cannot register (the browser could not reach its push service), the page now says what to check instead of showing the browser's own error. In Brave it names the setting to switch on (Use Google services for push messaging).
- The notification button now shows its state: turned on (🔔, highlighted), blocked in the browser (🚫), allowed but not registered with a way to try again (⚠️), or off (🔕).
- On the floor screen, Calls, Reservations, Hygiene, Hours, Closing and Switch person are real buttons, and every “Back to the floor” link is a button too, so they are easier to tap.

## 0.24.0

- New page **Hours** (`/clock`, also linked on the floor screen): staff clock in when their shift starts and clock out when it ends, on the venue's tablet with their PIN, and everyone sees who is on shift now.
- Each person sees their own hours of the month; the owner and managers see everyone's, can correct the times of a shift, add a forgotten one or delete a wrong one, and export the month as a CSV file for payroll.
- Someone who forgets to clock out is closed automatically at the next clock-in and shown as “to fix” (counting 0 hours) until a manager corrects it.
- Clock entries are kept for 3 years and then deleted.

## 0.23.0

- On the Suppliers page you can now build an order by hand: “Empty order” starts a draft for a supplier, and inside any draft “Add ingredient” puts any ingredient on the order with a quantity, also one that is not below its level or that the supplier does not deliver yet. Save keeps the lines.
- “New order” now opens the new draft right away, as it was meant to.
- An order with no lines can no longer be marked as sent or received.

## 0.22.3

- “Write an email” opens in a small window beside the page, so the order page stays where it is: in your mail program, in the webmail your browser uses for email links, or in Gmail when neither answers. When that window closes, the page asks “Did you send the email?”, and one tap on Yes marks the order as sent.

## 0.22.2

- On the Suppliers page the Save button now has its text in your language.
- A saved order closes and stays in the Orders list as one line (supplier, status, date and what is in it); tap Open to see it again. A new order opens by itself so you can set the quantities, and received or cancelled orders close too.
- “Write an email” opens the mail program of your computer or phone first. If none answers, the message opens in Gmail in a new tab, and that tab closes when you mark the order as sent.

## 0.22.1

- The Suppliers page now always shows your current suppliers and orders when you come back to it, instead of the list it had the first time it opened.

## 0.22.0

- New page Suppliers: add the suppliers you buy from (a name and, if you like, a phone, an email address and a note) and tick the ingredients each one delivers.
- Make an order for a supplier with one tap: it lists what that supplier delivers that is below your daily or weekly stock level. Change the quantities, copy the message or write an email, and mark it as sent.
- When the delivery arrives, type what really came and put it on the stock in one step. Orders are kept for two years.

## 0.21.0

- Colour fields open an advanced colour picker. Right-click one of the colour blocks to change it, or drag a colour onto a block to keep it there; your blocks are remembered on this device.

## 0.20.0

- The owner’s Windows app can show today’s reservations and the hygiene checks still due on its overview.

## 0.19.0

- Ready for the owner’s Windows app to show the daily closing, the reservations and the hygiene logs: the owner can close the day, book and change reservations, and set up the hygiene points from the app, with the same rules as on the website.

## 0.18.0

- The demo café now shows the newer features too: bills with discounts, a dish sent back (a void), reservations for today and the next days, the last days’ daily closings (one with cash missing), and a week of hygiene logs with temperatures, cleaning, deliveries and one fridge out of range with its corrective action. A demo café made earlier keeps what it had: delete it and make it again to see the new data.

## 0.17.0

- Hygiene logs (HACCP): the owner or a manager sets up the points to check (fridges, freezers and hot-holding units with their allowed temperature range, and cleaning tasks; the usual ones with one tap). Staff record each temperature twice a day and tick off the cleaning; a temperature out of range needs a note of what was done about it. Deliveries are recorded with the supplier, an optional temperature, and accepted or refused (a refusal needs a reason). The owner and managers can print the log for an inspector. Records are kept for 2 years.

## 0.16.0

- The menu is laid out in pages of the format you choose (A4 or a ratio), in the designer and when printing. Items that do not fit move to an additional page, and the pages change as soon as you change the format, the columns, the font or the texts. The background repeats on every page and pages are numbered.
- Twelve real fonts instead of the system ones (Lora, Inter, Caveat, Playfair Display, Montserrat, Dancing Script, Cormorant Garamond, Roboto Slab, Nunito, Oswald, Abril Fatface and Courier Prime), so handwriting and classic finally look different and every device and printer shows the same menu. Choose them from a list that shows each one.
- Add up to three fonts of your own (woff2, woff, ttf or otf, up to 400 KB each) for your menu, if you have the right to use them there.

## 0.15.0

- Reservations: open Reservations to see a day’s bookings by time, add one (time, number of guests, a name, and optionally a phone, a note and a table), change it, and mark the guests as seated, not come or cancelled. There is a search bar, a print view and a day picker, and the floor links to it. A table is not booked twice within 90 minutes. Owner, managers and waiters can use it; a booking holds a guest’s name and phone, so it is deleted 30 days after its day.

## 0.14.0

- Discounts: the owner or a manager can give a discount on an open bill, as a percentage or an amount, under “Discount” on the table. It comes off before the tip, the VAT is lowered with it, and the guests see it on their bill.
- Voids: the owner or a manager can take off an item that was already brought, with a reason (a dish sent back, a mistake found late).
- The daily closing now lists the discounts given and the voided items with their reasons.

## 0.13.0

- Daily closing: at the end of the day, open Closing (the owner, or a manager on a tablet) to see the day’s takings by payment method and by VAT rate, count the cash in the drawer against what it should hold (the float you started with plus the cash payments) and close the day. Closing again corrects it, and the recent closings are listed with their differences.
- Split the bill: when guests pay separately, choose what each of them pays on the table, even part of a quantity (2 of the 4 beers). The rest stays open on the table.
- Move to another table: take an open bill to a free table without losing the order, the waiter or the guests’ bill QR.

## 0.12.1

- Notifications about a guest calling or ordering now go only to the people concerned: the table’s waiter when it has one, otherwise the venue’s waiters and managers (never the kitchen or the bar). A guest’s order goes to the waiter already looking after the table.

## 0.12.0

- Guests can order from the menu on their table’s sticker. Each order waits on the floor with a sound and a notification, and the table’s waiter confirms it (then it goes onto the bill and to the kitchen and bar) or refuses it. You can switch this off under Settings. The demo café has an order waiting to try it.

## 0.11.0

- Try the demo café: from the home page, a sample café beside your own venue with a menu, stock and recipes, tables with waiters, open and paid bills, three weeks of reports and guests calling. Switch back to your venue any time, and delete the demo when you are done.

## 0.10.1

- The app’s front page now says how guests reach the menu (the QR sticker on their table, no app needed), and what the waiters’ phone app and the owner’s Windows app are for.

## 0.10.0

- Ready for the owner’s Windows app: it can show your whole venue (menu, tables, staff, devices, stock, today’s takings) and the month’s reports, and change them as the website does.

## 0.9.0

- Waiters’ phones: under Tablets, pair a waiter’s phone by showing a code that the DevQuake Venue app scans once; the waiter then switches in with their PIN. The phone gets a notification when a guest calls, even with the screen off, and a lost phone can be disabled at once. The phone apps for Android and iPhone follow.

## 0.8.0

- Stock: keep your ingredients and drinks with what is on hand and a daily and a weekly level, note deliveries and waste, and count daily or weekly. Give menu items a recipe and each order takes it off the stock; an item whose ingredient runs short is unavailable on its own, on the menu, the sticker page and for the waiter. “What to buy” fills up to the daily or weekly level and goes onto your purchasing list in Shopping with one tap.

## 0.7.0

- Guests can call their waiter: scanning a table’s sticker gives them the table’s waiter (their section, or the least busy one on shift) and a “Call the waiter” button. The waiter hears it on the floor, answers “I’m coming”, and can get it as a notification on the phone too; the calls of the last 30 days are listed. Waiters get sections under Tables and can hand a table to a colleague. The menu design now comes in A4 or nine other formats (1:1, 4:3, 3:4, 16:9, 9:16, 3:2, 2:3, 5:4, 4:5).

## 0.6.0

- Kitchen, bar and coffee screens: each table’s order waits there, oldest first, with how long it has waited; tap what is made, and the waiter sees it ready to bring on the table and the floor.

## 0.5.0

- Connect Expenses, Utilities and Darts: book a month’s purchases or utility bills in an expense group with one tap, see the bills of the venue’s utilities as running costs in the reports, and show your open darts tournaments on the public menu with a link to join.

## 0.4.1

- Connecting another app shows its NPS points on the button; without enough points the button says how many are needed.

## 0.4.0

- Connect Shopping and choose your purchasing list: the reports show what was bought each month next to your takings. Connect your Cookbook and add a recipe to the menu with its name, ingredients and allergens filled in.

## 0.3.0

- Design your menu: place up to 5 pictures on an A4 page, drag and size them, choose the font, colours, a panel behind the texts and one or two columns. Saving turns the pictures into one background; print the menu from the print view, and show the same design on your online menu.

## 0.2.0

- Tables with QR stickers to print: on your tablet or phone a table's sticker opens its order;
  guests who scan it see your menu.
- Take orders at the table, search the menu as you type, and tick off what was brought. The floor
  shows every table, what is still to bring and the amount so far.
- Each seating gets its own bill QR: guests see their whole order without an account, what is
  still coming, the VAT, the tip they choose and the total.
- Finalise a bill with cash, card or other: the table is free again and the bill's code stops
  working. Bills are deleted after six months; the sales numbers stay.
- Staff switch in on a tablet with their PIN. New reports: sales and income by day and month,
  tips, the best-selling items, and a search through the bills.
- Search bars on the menu, the menu editor, the floor and the tables.

## 0.1.0

- The first version, for cafés, bistros, fast food places and bars. Set up your venue with its
  country: Hungary and Romania come with their currency and VAT rates ready, any other country
  is set up by hand.
- Build your menu: categories, then items with the price, the VAT rate, where they are prepared
  and the 14 allergens. Mark an item sold out with one tick.
- Add your staff with a role and a PIN, and enable your shared tablets. Only you, the owner, see
  these settings; a lost tablet can be disabled at once.
- Your guests can read the menu online, for example from a QR code on the tables.
- Choose how tips work on the bill: switched off, a few percentages of the bill before VAT for
  the guest to pick (15, 20 and 25 % to start with), or a fixed tip.
