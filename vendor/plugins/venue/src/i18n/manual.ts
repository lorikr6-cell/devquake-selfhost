import { defineMessages } from './define';

// The illustrated user manual (manual.*): one section per screen, each with a screenshot
// (src/lib/help-shots.ts). Every Venue change that adds or changes a screen also updates its section here
// and its picture (plugins/venue/CLAUDE.md, "Keep the user manual up to date"); manual.test.ts checks
// that every page of the app has a section.

const en = {
  manual: {
    screens: 'Screen by screen',
    screensIntro:
      'Every screen of Venue, in the order you will need it. The pictures were taken in the English version with sample data; the screens look the same in your language. The red numbers on a picture match the list under it.',
    quick: 'Quick start',
    contents: 'Contents',
    apps: 'The owner apps for Windows and Linux and the waiters’ apps for Android and iPhone use the same data as this website: what you set up here shows there.',
    groups: {
      setup: 'Setting up your venue',
      floor: 'Running the floor',
      guests: 'What your guests see',
      team: 'Hygiene and your team',
      sell: 'Cards, reports and support',
    },
    sections: {
      overview: {
        title: 'The overview',
        body: 'This is where you start after signing in: the main areas (Menu, Staff, Tablets, Settings) with a count for each. The bar on top goes to the floor, the kitchen, reservations, reports and the rest. The settings pages are yours alone; staff only ever see the floor pages.',
        marks: {
          m1: 'Your menu: categories and items.',
          m2: 'Your team and their PINs.',
          m3: 'Enable tablets and pair phones.',
          m4: 'Country, currency and VAT rates.',
        },
      },
      settings: {
        title: 'Settings',
        body: 'Work down the page: the details printed on the payment note (legal name, address, tax number; it is not a fiscal receipt), your logo, loyalty cards, card payments at the table through your own Stripe account, optional support for DevQuake, guests ordering from the table, opening hours, emails to guests, happy hours, tips and connected apps. Switches save by themselves. The ? button on the card payments box opens step-by-step instructions for setting up a Stripe test account.',
        marks: {
          m1: 'Legal details for the payment note.',
          m2: 'Card payments through your own Stripe account.',
          m3: 'Let guests order from the table.',
          m4: 'Opening hours, used for online booking.',
          m5: 'Lower prices at set times.',
          m6: 'The tips offered on the bill.',
        },
      },
      menu: {
        title: 'The menu',
        body: 'Build the menu in categories. Add an item with its price (VAT included), the VAT rate, where it is prepared (kitchen, bar or coffee) and its allergens. Search for an item, rename or remove a category, and open “Design and print the menu” for the printable version.',
        marks: {
          m1: 'Find an item quickly.',
          m2: 'Rename or remove a category.',
          m3: 'Add an item: price, VAT, station and allergens.',
          m4: 'The printable menu.',
        },
      },
      design: {
        title: 'Design and print the menu',
        body: 'Choose the format (A4 or a ratio), the font (twelve bundled fonts, or up to three of your own), up to five pictures and your texts. Items that do not fit move to another page by themselves. Print it, or keep it online for your guests.',
        marks: {
          m1: 'Up to five background pictures.',
          m2: 'The paper format.',
          m3: 'The font: bundled or your own.',
          m4: 'Upload up to three fonts of your own.',
        },
      },
      tables: {
        title: 'Tables and stickers',
        body: 'Add your tables with their seats and give each a waiter’s section. Print every table’s QR sticker and stick it on the table: staff scan it to open the table, guests scan it to see the menu, call the waiter and follow their bill.',
        marks: {
          m1: 'Add a table with its seats.',
          m2: 'The waiter whose section it is.',
          m3: 'Print a new QR sticker.',
          m4: 'Go to the floor.',
        },
      },
      staff: {
        title: 'Staff',
        body: 'Add each person with a name, a role (manager, waiter, bar or kitchen) and a PIN of 4 to 6 digits. They need no DevQuake account. A PIN opens the floor pages of their role and never the settings.',
        marks: {
          m1: 'Give someone a new PIN.',
          m2: 'Remove a person.',
          m3: 'Add a person: name, role and PIN.',
          m4: 'The role decides what they can open.',
        },
      },
      tablets: {
        title: 'Tablets and phones',
        body: 'Open this page on the shared tablet and choose “Enable this device as a tablet”; staff then sign in on it with their PIN. To use a waiter’s phone, give it a name, show the pairing code and scan it once in the Venue app. A lost tablet or phone can be disabled here at once.',
        marks: {
          m1: 'Turn the shared tablet on here.',
          m2: 'Enable this device as a tablet.',
          m3: 'Pair a waiter’s phone.',
          m4: 'Shows the code the Venue app scans.',
        },
      },
      stock: {
        title: 'Stock and recipes',
        body: 'List your ingredients and drinks with a daily and a weekly level and give menu items their recipes. Every order takes its recipe off the stock and an item that ran short becomes unavailable by itself. Count the stock and send “What to buy” to your purchasing list.',
        marks: {
          m1: 'Find an ingredient.',
          m2: 'Count, deliver or write off stock.',
          m3: 'What is below its level.',
          m4: 'Add an ingredient or a drink.',
        },
      },
      suppliers: {
        title: 'Suppliers and orders',
        body: 'Add suppliers with the ingredients each one delivers. Make a purchase order (a draft you can edit), mark it as sent (copy the message or email it from your browser) and receive it: receiving adds the quantities to your stock, once.',
        marks: {
          m1: 'Back to the stock.',
          m2: 'Suppliers and what they deliver.',
          m3: 'Search suppliers and orders.',
        },
      },
      floor: {
        title: 'The floor',
        body: 'Every table at a glance: free, with an open bill or booked. Search for a table and tap it to open or continue its bill. Notifications tell the waiter when guests call or when an online card payment needs attention. The side menu goes to every staff page; booking requests show as a number. When a guest leaves a tip by card after paying, a green notice lists the table and the amount until you tap “Got it”.',
        marks: {
          m1: 'Guests calling right now.',
          m2: 'Find a table.',
          m3: 'A table with an open bill: the amount and what is still to bring.',
          m4: 'Open the side menu to every staff page.',
        },
      },
      bill: {
        title: 'A table’s bill',
        body: 'Open a bill, add what was ordered with the search bar (with a note for the kitchen) and tick what was brought. Finalise with cash, card, other or a mix of them. “Split the bill” lets guests pay separately, “Move to another table” takes the bill along, and the owner or a manager can give a discount or void an item. The QR shows the guests their bill. When guests pay the bill on their phones, this screen notices within about 10 seconds and opens the payment note with the print window. If a guest’s card is declined, a warning with the reason pops up here. With the table closed on the screen, the waiter still gets a notification for a payment or a declined card (browser notifications switched on, or the waiters’ phone app 0.6.0).',
        marks: {
          m1: 'Search and add what was ordered.',
          m2: 'Tick an item as brought.',
          m3: 'Take the payment and close the bill.',
          m4: 'Let guests pay separately.',
          m5: 'The QR that shows the guests their bill.',
        },
      },
      kitchen: {
        title: 'Kitchen, bar and coffee screens',
        body: 'Each station sees the orders for it, oldest first. Tap what is made and the waiter sees it ready to bring. With courses on, later courses wait until the waiter sends them. Accepted takeaway and delivery orders appear here too, marked 🛍️ or 🛵 with the guest’s name; tap the order when your station has made its part.',
        marks: {
          m1: 'Find a table or a dish.',
          m2: 'An order: tap it when it is made.',
          m3: 'Mark the whole ticket ready.',
        },
      },
      calls: {
        title: 'Calls',
        body: 'A guest who scans the table’s sticker can tap “Call the waiter”. The call shows here, in the waiter’s browser and, with the app, on their phone. Nothing is sent to the kitchen or the bar.',
        marks: {
          m1: 'Find a call by table or waiter.',
          m2: 'Open calls wait here until answered.',
        },
      },
      reservations: {
        title: 'Reservations',
        body: 'Add a booking with the time, number of guests, a name and optionally a phone, a note and a table; mark guests as seated, not come or cancelled. With online booking on, guests’ requests wait here: accept or decline, and the guest is emailed if they gave an address. A table is never booked twice within 90 minutes.',
        marks: {
          m1: 'Online requests waiting for you.',
          m2: 'Accept a request.',
          m3: 'Decline a request.',
          m4: 'Add a booking by hand.',
        },
      },
      closing: {
        title: 'Daily closing',
        body: 'At the end of the day see the takings by payment method and VAT rate (online card payments and tips included), count the cash in the drawer against what it should hold and close the day. Closing again corrects it. Refunds made that day are listed on their own, apart from voided items.',
        marks: {
          m1: 'Takings by payment method and VAT.',
          m2: 'The cash drawer count.',
          m3: 'Type the cash you counted.',
          m4: 'Close the day.',
        },
      },
      takeaway: {
        title: 'Takeaway and delivery',
        body: 'Orders that guests send from your venue page without a table are answered here. When you switch on pickup or delivery on the Takeaway screen, a guest without a table can also order from the page: they give a name and a phone number (and an address for a delivery), you accept or refuse the order on that screen (saying in how many minutes it will be ready, which the guest sees), mark it ready and handed over, and they pay at the handover; their contact is deleted after 30 days. When you hand a takeaway or delivery order over, say on the Takeaway screen whether it was paid in cash, by card or another way: the order goes on a bill of its own, so it counts in your sales, the daily closing and the reports, and it has a payment note. A new order notifies the waiters and managers on shift and your browser, and the waiters’ phones with version 0.4.1 of the app or newer; from version 0.5.0 the app also has a Takeaway tab to answer them. With card payments set up you can let guests pay a takeaway order by card when ordering, or require it: a paid order goes on its bill by itself when handed over; if you refuse a paid order, the money is refunded by itself (if Stripe cannot, the Online payments page lists it). You find this screen under Settings, and in the floor’s menu. With card payment the minimum order is never below the smallest card charge. A green label shows on each order how it was paid. “Paid another way” asks you to write how. Above the list you can filter by payment and by date and time; the search also finds the note of an “another way” payment. If something is missing or the order was made wrong, cancel an accepted or ready order, or refund a handed-over one: write why (the guest reads it). A card payment is refunded through Stripe (the key needs Charges and Refunds: write); money taken at the counter you give back yourself, and it is taken off that day’s takings. The waiters’ app (from 0.7.0) and the owner’s app for Linux (from 0.6.0) cancel and refund too. You can also take single dishes off an order instead of all of it: choose how many of each and write why; a dish already paid for is refunded on its own. From version 0.8.0 of the waiters’ app and 0.7.0 of the owner’s app for Linux, you can take single dishes off there too. Every order gets a number: the guest sees it large on their order page, with whether it is paid, and shows it when collecting; you find it on the Takeaway screen and in its search. At the handover, “Gift card, stamp card or several ways” lets a gift card pay part or all, gives a stamp (and the reward as a discount) and splits the rest between cash, card and another way. A refund goes back the way it was paid: the gift card part returns to the card by itself, and the screen says what to give back by hand. A stamp card keeps its stamps as they are when an order is refunded. Once you accept an order, the guest’s page also shows a QR code with the number and date: scan it with the camera of a venue tablet, or of a phone where you are signed in as the owner, and that order opens on the Takeaway screen. On an Android phone with the waiters’ app (from 0.9.0), scanning with the camera opens the order right in the app. A guest may also leave an email address when ordering: they then get one email with the order number and a link to their order page. They also get an email when the order is accepted (with the ready time), refused or cancelled, and the address is deleted once the order is over. When the kitchen is busy, pause new orders for 30 or 60 minutes or until tomorrow at the top of the Takeaway screen; the venue page says until when. If you switch on “Guests can ask for a time later today”, a guest picks a time inside your opening hours; the order shows it, and accepting keeps that time.',
        marks: {
          m1: 'The settings: pickup, delivery, minimum order, usual time, card payment.',
          m2: 'Find and filter orders: text, payment, date and time.',
          m3: 'Handed over: say how it was paid, and it goes on a bill.',
          m4: 'Accept a new order, saying in how many minutes it will be ready.',
          m5: 'More ways to pay at the handover: gift card, stamp card, several methods.',
          m6: 'Pause new orders when the kitchen is busy.',
        },
      },
      venuePage: {
        title: 'Your venue page',
        body: 'Your venue page (Settings, Venue page; switched on by you) is a presentation page at /v/<your address> with the menu and prices, the opening hours, the average rating, a button to book or call, your contact details and links; choose a light or dark look and an accent colour. You can add a cover picture at the top. A notice (such as holiday hours) can be shown at the very top. On the Venue page screen you can print its QR code for the door, tables or bills, or copy the link. The page shows the owner how many times it was opened (and how many from the QR code), as numbers only. With only a few items (up to 7) the menu is listed on the page; with more, the page shows the categories with their number of items and each opens its own page with a way back and to the next category (a search field only appears in a category with more than 7 items). Under each dish guests read its description and what it is made of (from its recipe); a dish with only a description shows it in italics with a small flourish. A “Good to know” box lists what applies to your venue (VAT, allergens, happy hour, loyalty card, booking, ordering at the table). Guests who come from a table’s QR code (the page then carries the table) can collect an order across all categories and send it as one order to the waiter, call the waiter and rate the visit. On the Venue page screen, “Print the page and menu” prints the page first and then every category on a sheet of its own. The “Full menu with allergens” link opens the whole menu with every category in a container of its own (description, what it is made of, allergens) and a search field that stays at the top while the guest scrolls. Beside the opening hours the page shows the venue’s QR code. Under the About text you can show a gallery of up to 8 photos: add them on the Venue page screen (they are shrunk in your browser), give each a short caption and remove any, and move them earlier or later; guests open one large with a click.',
        marks: {
          m1: 'The cover picture at the top of the page.',
          m2: 'The photo gallery: add, caption and reorder.',
          m3: 'How often the page was opened.',
          m4: 'The QR code to print, and the link to copy.',
        },
      },
      guestMenu: {
        title: 'The online menu',
        body: 'Anyone with the address or the QR code can read your menu with its allergens, while you keep it public. During a happy hour the lower price shows with the list price crossed out. Opened from the QR code on a table (which carries the table), the page also has a Call the waiter button, a link to book a table (when online booking is on) and a form to rate the visit with stars and leave a comment; you read the ratings under Guests’ feedback (a tile on the overview).',
      },
      sticker: {
        title: 'What guests see at the table',
        body: 'Scanning a table’s sticker shows the menu and a “Call the waiter” button. When guests ordering is on in Settings, guests can order from here: the order waits for the waiter to confirm it. It also has a button to book a table (when online booking is on) and a form to rate the visit with stars and leave a comment for you.',
        marks: {
          m1: 'Calls the waiter to the table.',
        },
      },
      guestBill: {
        title: 'The guests’ bill',
        body: 'The bill’s QR shows the order, what is still coming, the VAT and the tip choices, and the total. With card payments on, guests can pay the whole bill or only their share (one of several, or an amount) and leave a tip after paying. It is an overview, not a fiscal receipt. A guest can also tick the items they had and pay exactly those, with the tip and any discount shared in proportion.',
        marks: {
          m1: 'The guest chooses a tip.',
          m2: 'The total to pay.',
        },
      },
      booking: {
        title: 'Online booking',
        body: 'With online booking on in Settings, guests choose a day, the group size and a free time on your booking page and send a request that you answer under Reservations. Set the largest group, how many days ahead and the notice in Settings.',
      },
      hygiene: {
        title: 'Hygiene logs',
        body: 'The owner or a manager adds the points to check: fridges, freezers and hot-holding units with their temperature limits, and cleaning tasks. Staff record temperatures twice a day and tick cleaning; a value out of range needs a note of what was done. Record deliveries (accept, or refuse with a reason) and print the log for an inspector. Records are kept for 2 years.',
        marks: {
          m1: 'Today’s checks to record.',
          m2: 'Record a temperature.',
          m3: 'Log a delivery.',
          m4: 'Add a point to check.',
        },
      },
      clock: {
        title: 'Hours',
        body: 'Staff clock in and out with their PIN. Everyone sees their own month; the owner and managers see everyone’s, correct entries and export a CSV file.',
        marks: {
          m1: 'Who is on shift now.',
          m2: 'Export the hours for payroll.',
          m3: 'Add a shift by hand.',
          m4: 'Correct an entry.',
        },
      },
      rota: {
        title: 'Rota',
        body: 'Plan the week’s shifts. Everyone sees the team’s week; the owner and managers add and change shifts and copy last week onto an empty one. Planned hours appear next to the worked hours.',
        marks: {
          m1: 'Go to the previous week.',
          m2: 'Go to the next week.',
          m3: 'Add a shift.',
          m4: 'Change a shift.',
        },
      },
      giftCards: {
        title: 'Gift cards',
        body: 'Sell a gift card with an amount and a code. At the till, enter the code and its balance is used first; only the rest is paid. The money sold shows in the daily closing.',
        marks: {
          m1: 'Sell a card: amount and how it was paid.',
          m2: 'Complete the sale.',
          m3: 'All the cards sold.',
          m4: 'Cancel a card.',
        },
      },
      loyalty: {
        title: 'Loyalty cards',
        body: 'Set the stamps needed, the smallest bill that earns one and the reward in Settings. Make a card (a code and a link for the guest), enter its code when paying to give a stamp, and give the reward when it is full, optionally as a percentage off the bill.',
        marks: {
          m1: 'Make a new card.',
          m2: 'Enter a code to look a card up.',
          m3: 'Shows its stamps and reward.',
          m4: 'All the cards.',
        },
      },
      reports: {
        title: 'Reports',
        body: 'Each month: takings by day, best sellers, bills, what you bought next to what you took, loyalty numbers, online card payments (with the shares, items and tips among them) and the support share. The Online payments page lists each online payment with Stripe’s reference. The guests’ ratings and comments are under Guests’ feedback. The same figures are in the owner apps. Each paid bill in the list shows its payment note number and a “Payment note” link that opens the note as it is printed for the guest; the search finds a bill by that number too (with or without your prefix). A note keeps the seller details, logo and tip settings of the day it was paid, so changing them later does not change old notes. The page has three tabs. General shows revenue for today, this week and this month, by day, by week and for the last 12 months. Staff and shifts shows each person’s planned and worked hours, their shifts and the bills they closed. Ingredients shows what is in stock, what is low, what it is worth and what you invested; type each ingredient’s price there. Every tab can be exported as a CSV file and printed. Refunds are shown too, and a refunded bill is marked in the list, on its payment note and in Online payments.',
        marks: {
          m1: 'Go to the earlier month.',
          m2: 'Takings day by day.',
          m3: 'What sold best.',
          m4: 'Every bill of the month.',
        },
      },
      support: {
        title: 'Support DevQuake (optional)',
        body: 'You can choose a share of your net sales to support DevQuake and pay it through PayPal; it is voluntary and Venue works the same without it. Supporting venues get this page to send requests and problems, answered by email. It is on the website only, not in the Microsoft Store app.',
      },
    },
  },
};

const de = {
  manual: {
    screens: 'Bildschirm für Bildschirm',
    screensIntro:
      'Alle Bildschirme von Venue in der Reihenfolge, in der du sie brauchst. Die Bilder wurden in der englischen Version mit Beispieldaten aufgenommen; in deiner Sprache sehen die Bildschirme gleich aus. Die roten Zahlen auf einem Bild entsprechen der Liste darunter.',
    quick: 'Schnellstart',
    contents: 'Inhalt',
    apps: 'Die Besitzer-Apps für Windows und Linux und die Kellner-Apps für Android und iPhone nutzen dieselben Daten wie diese Website: Was du hier einrichtest, erscheint dort.',
    groups: {
      setup: 'Dein Lokal einrichten',
      floor: 'Den Service führen',
      guests: 'Was deine Gäste sehen',
      team: 'Hygiene und dein Team',
      sell: 'Karten, Berichte und Unterstützung',
    },
    sections: {
      overview: {
        title: 'Die Übersicht',
        body: 'Hier beginnst du nach der Anmeldung: die Hauptbereiche (Speisekarte, Personal, Tablets, Einstellungen) mit je einer Anzahl. Die Leiste oben führt zum Service, zur Küche, zu den Reservierungen, den Berichten und dem Rest. Die Einstellungen gehören nur dir; das Personal sieht nur die Service-Seiten.',
        marks: {
          m1: 'Deine Speisekarte: Kategorien und Gerichte.',
          m2: 'Dein Team und ihre PINs.',
          m3: 'Tablets aktivieren und Telefone koppeln.',
          m4: 'Land, Währung und MwSt.-Sätze.',
        },
      },
      settings: {
        title: 'Einstellungen',
        body: 'Gehe die Seite von oben nach unten durch: die Angaben auf dem Zahlungsbeleg (Firmenname, Adresse, Steuernummer; er ist kein Fiskalbeleg), dein Logo, Treuekarten, Kartenzahlung am Tisch über dein eigenes Stripe-Konto, die freiwillige Unterstützung von DevQuake, Bestellen vom Tisch aus, Öffnungszeiten, E-Mails an Gäste, Happy Hours, Trinkgeld und verbundene Apps. Schalter speichern von selbst. Die Schaltfläche ? im Feld für Kartenzahlungen öffnet eine Schritt-für-Schritt-Anleitung zum Einrichten eines Stripe-Testkontos.',
        marks: {
          m1: 'Rechtliche Angaben für den Zahlungsbeleg.',
          m2: 'Kartenzahlung über dein eigenes Stripe-Konto.',
          m3: 'Gäste vom Tisch aus bestellen lassen.',
          m4: 'Öffnungszeiten, für die Online-Buchung.',
          m5: 'Niedrigere Preise zu festen Zeiten.',
          m6: 'Die Trinkgeld-Optionen auf der Rechnung.',
        },
      },
      menu: {
        title: 'Die Speisekarte',
        body: 'Baue die Speisekarte in Kategorien auf. Füge ein Gericht mit Preis (inklusive MwSt.), MwSt.-Satz, Zubereitungsort (Küche, Bar oder Kaffee) und Allergenen hinzu. Suche nach einem Gericht, benenne Kategorien um oder entferne sie und öffne „Speisekarte gestalten und drucken“ für die Druckversion.',
        marks: {
          m1: 'Ein Gericht schnell finden.',
          m2: 'Eine Kategorie umbenennen oder entfernen.',
          m3: 'Gericht hinzufügen: Preis, MwSt., Station und Allergene.',
          m4: 'Die druckbare Speisekarte.',
        },
      },
      design: {
        title: 'Speisekarte gestalten und drucken',
        body: 'Wähle das Format (A4 oder ein Seitenverhältnis), die Schrift (zwölf mitgelieferte oder bis zu drei eigene), bis zu fünf Bilder und deine Texte. Was nicht passt, wandert von selbst auf eine weitere Seite. Drucke sie aus oder halte sie für deine Gäste online bereit.',
        marks: {
          m1: 'Bis zu fünf Hintergrundbilder.',
          m2: 'Das Papierformat.',
          m3: 'Die Schrift: mitgeliefert oder eigene.',
          m4: 'Bis zu drei eigene Schriften hochladen.',
        },
      },
      tables: {
        title: 'Tische und Aufkleber',
        body: 'Lege deine Tische mit ihren Plätzen an und gib jedem einen Bereich eines Kellners. Drucke den QR-Aufkleber jedes Tisches und klebe ihn auf: Das Personal scannt ihn, um den Tisch zu öffnen; Gäste scannen ihn, um die Speisekarte zu sehen, den Kellner zu rufen und ihre Rechnung zu verfolgen.',
        marks: {
          m1: 'Einen Tisch mit seinen Plätzen hinzufügen.',
          m2: 'Der Kellner, dem der Bereich gehört.',
          m3: 'Einen neuen QR-Aufkleber drucken.',
          m4: 'Zum Service gehen.',
        },
      },
      staff: {
        title: 'Personal',
        body: 'Füge jede Person mit Namen, Rolle (Manager, Kellner, Bar oder Küche) und einer PIN mit 4 bis 6 Ziffern hinzu. Ein DevQuake-Konto brauchen sie nicht. Eine PIN öffnet die Service-Seiten ihrer Rolle, nie die Einstellungen.',
        marks: {
          m1: 'Jemandem eine neue PIN geben.',
          m2: 'Eine Person entfernen.',
          m3: 'Person hinzufügen: Name, Rolle und PIN.',
          m4: 'Die Rolle bestimmt, was sie öffnen kann.',
        },
      },
      tablets: {
        title: 'Tablets und Telefone',
        body: 'Öffne diese Seite auf dem gemeinsamen Tablet und wähle „Dieses Gerät als Tablet aktivieren“; das Personal meldet sich dort mit der PIN an. Für das Telefon eines Kellners gib ihm einen Namen, zeige den Kopplungscode und scanne ihn einmal in der Venue-App. Ein verlorenes Tablet oder Telefon kannst du hier sofort sperren.',
        marks: {
          m1: 'Das gemeinsame Tablet hier einschalten.',
          m2: 'Dieses Gerät als Tablet aktivieren.',
          m3: 'Das Telefon eines Kellners koppeln.',
          m4: 'Zeigt den Code, den die Venue-App scannt.',
        },
      },
      stock: {
        title: 'Lager und Rezepte',
        body: 'Lege Zutaten und Getränke mit einem Tages- und einem Wochenbestand an und gib den Gerichten ihre Rezepte. Jede Bestellung zieht ihr Rezept vom Lager ab, und ein knapp gewordenes Gericht wird von selbst nicht mehr angeboten. Zähle den Bestand und sende „Einzukaufen“ an deine Einkaufsliste.',
        marks: {
          m1: 'Eine Zutat finden.',
          m2: 'Bestand zählen, liefern oder ausbuchen.',
          m3: 'Was unter seinem Bestand liegt.',
          m4: 'Eine Zutat oder ein Getränk hinzufügen.',
        },
      },
      suppliers: {
        title: 'Lieferanten und Bestellungen',
        body: 'Lege Lieferanten mit den Zutaten an, die sie liefern. Erstelle eine Bestellung (ein Entwurf, den du bearbeiten kannst), markiere sie als gesendet (Nachricht kopieren oder im Browser per E-Mail senden) und nimm sie entgegen: Der Wareneingang erhöht dein Lager, einmalig.',
        marks: {
          m1: 'Zurück zum Lager.',
          m2: 'Lieferanten und was sie liefern.',
          m3: 'Lieferanten und Bestellungen suchen.',
        },
      },
      floor: {
        title: 'Der Service',
        body: 'Jeder Tisch auf einen Blick: frei, mit offener Rechnung oder reserviert. Suche einen Tisch und tippe ihn an, um seine Rechnung zu öffnen oder fortzusetzen. Benachrichtigungen melden dem Kellner, wenn Gäste rufen oder eine Online-Kartenzahlung Aufmerksamkeit braucht. Das Seitenmenü führt zu allen Personalseiten; Buchungsanfragen erscheinen als Zahl. Gibt ein Gast nach dem Bezahlen per Karte Trinkgeld, listet ein grüner Hinweis Tisch und Betrag, bis du „Verstanden“ antippst.',
        marks: {
          m1: 'Gäste, die gerade rufen.',
          m2: 'Einen Tisch finden.',
          m3: 'Ein Tisch mit offener Rechnung: Betrag und was noch zu bringen ist.',
          m4: 'Das Seitenmenü zu allen Personalseiten öffnen.',
        },
      },
      bill: {
        title: 'Die Rechnung eines Tisches',
        body: 'Öffne eine Rechnung, füge das Bestellte mit der Suchleiste hinzu (mit einer Notiz für die Küche) und hake ab, was gebracht wurde. Schließe sie mit Bar, Karte, Sonstigem oder einer Mischung ab. „Rechnung teilen“ lässt Gäste getrennt zahlen, „An einen anderen Tisch verschieben“ nimmt die Rechnung mit, und der Inhaber oder ein Manager kann Rabatt geben oder eine Position stornieren. Der QR zeigt den Gästen ihre Rechnung. Bezahlen die Gäste die Rechnung auf dem Telefon, merkt dieser Bildschirm das innerhalb von etwa 10 Sekunden und öffnet den Zahlungsbeleg mit dem Druckfenster. Wird die Karte eines Gastes abgelehnt, erscheint hier eine Warnung mit dem Grund. Auch ohne geöffneten Tisch bekommt die Bedienung eine Mitteilung über eine Zahlung oder eine abgelehnte Karte (Browser-Mitteilungen eingeschaltet oder die Kellner-App 0.6.0).',
        marks: {
          m1: 'Suchen und hinzufügen, was bestellt wurde.',
          m2: 'Eine Position als gebracht abhaken.',
          m3: 'Zahlung annehmen und Rechnung abschließen.',
          m4: 'Gäste getrennt zahlen lassen.',
          m5: 'Der QR, der den Gästen ihre Rechnung zeigt.',
        },
      },
      kitchen: {
        title: 'Küchen-, Bar- und Kaffeebildschirm',
        body: 'Jede Station sieht ihre Bestellungen, die älteste zuerst. Tippe an, was fertig ist, und der Kellner sieht es zum Servieren bereit. Sind Gänge aktiviert, warten spätere Gänge, bis der Kellner sie freigibt. Angenommene Abhol- und Lieferbestellungen erscheinen hier ebenfalls, mit 🛍️ oder 🛵 und dem Namen des Gastes; tippe die Bestellung an, wenn deine Station ihren Teil gemacht hat.',
        marks: {
          m1: 'Einen Tisch oder ein Gericht finden.',
          m2: 'Eine Bestellung: antippen, wenn sie fertig ist.',
          m3: 'Den ganzen Bon als fertig markieren.',
        },
      },
      calls: {
        title: 'Rufe',
        body: 'Ein Gast, der den Aufkleber des Tisches scannt, kann „Kellner rufen“ antippen. Der Ruf erscheint hier, im Browser des Kellners und mit der App auf seinem Telefon. Küche und Bar erhalten nichts.',
        marks: {
          m1: 'Einen Ruf nach Tisch oder Kellner finden.',
          m2: 'Offene Rufe warten hier, bis sie beantwortet sind.',
        },
      },
      reservations: {
        title: 'Reservierungen',
        body: 'Füge eine Buchung mit Uhrzeit, Personenzahl, Namen und optional Telefon, Notiz und Tisch hinzu; markiere Gäste als platziert, nicht erschienen oder storniert. Ist die Online-Buchung aktiv, warten die Anfragen der Gäste hier: annehmen oder ablehnen, und der Gast erhält eine E-Mail, wenn er eine Adresse angegeben hat. Ein Tisch wird nie doppelt innerhalb von 90 Minuten vergeben.',
        marks: {
          m1: 'Online-Anfragen, die auf dich warten.',
          m2: 'Eine Anfrage annehmen.',
          m3: 'Eine Anfrage ablehnen.',
          m4: 'Eine Buchung von Hand hinzufügen.',
        },
      },
      closing: {
        title: 'Tagesabschluss',
        body: 'Sieh am Ende des Tages die Einnahmen nach Zahlungsart und MwSt.-Satz (Online-Kartenzahlungen und Trinkgeld eingeschlossen), zähle das Bargeld in der Kasse gegen den Sollbestand und schließe den Tag ab. Ein erneuter Abschluss korrigiert ihn. Die Erstattungen des Tages stehen getrennt von den stornierten Artikeln.',
        marks: {
          m1: 'Einnahmen nach Zahlungsart und MwSt.',
          m2: 'Die Zählung der Kasse.',
          m3: 'Das gezählte Bargeld eintragen.',
          m4: 'Den Tag abschließen.',
        },
      },
      takeaway: {
        title: 'Abholung und Lieferung',
        body: 'Hier beantwortest du die Bestellungen, die Gäste ohne Tisch von deiner Lokalseite schicken. Schaltest du auf dem Bildschirm Außer Haus Abholung oder Lieferung ein, können Gäste ohne Tisch auch von der Seite bestellen: Sie geben Namen und Telefonnummer an (bei Lieferung auch die Adresse), du nimmst die Bestellung dort an (mit der Angabe, in wie vielen Minuten sie fertig ist, die der Gast sieht) oder lehnst sie ab, markierst sie als fertig und übergeben, und bezahlt wird bei der Übergabe; ihre Kontaktdaten werden nach 30 Tagen gelöscht. Wenn du eine Abhol- oder Lieferbestellung übergibst, gib auf der Seite für Abholung und Lieferung an, ob bar, mit Karte oder anders bezahlt wurde: Die Bestellung kommt auf eine eigene Rechnung, zählt so bei Umsatz, Tagesabschluss und Berichten und hat einen Zahlungsbeleg. Eine neue Bestellung benachrichtigt die Kellner und Schichtleiter im Dienst und deinen Browser, dazu die Kellner-Handys ab App-Version 0.4.1; ab Version 0.5.0 hat die App auch einen Reiter Außer Haus, um sie zu beantworten. Mit eingerichteten Kartenzahlungen kannst du Gäste eine Außer-Haus-Bestellung schon beim Bestellen mit Karte zahlen lassen oder das verlangen: Eine bezahlte Bestellung kommt bei der Übergabe von selbst auf ihre Rechnung; lehnst du eine bezahlte Bestellung ab, wird das Geld automatisch erstattet (geht das nicht, führt die Seite Online-Zahlungen sie auf). Du findest diesen Bildschirm unter Einstellungen und im Menü des Saals. Mit Kartenzahlung liegt die Mindestbestellung nie unter dem kleinsten Kartenbetrag. Ein grünes Etikett zeigt bei jeder Bestellung, wie sie bezahlt wurde. „Anders bezahlt“ fragt dich, wie bezahlt wurde. Über der Liste kannst du nach Zahlung sowie nach Datum und Uhrzeit filtern; die Suche findet auch die Notiz einer „anderen“ Zahlung. Fehlt etwas oder wurde die Bestellung falsch gemacht, storniere eine angenommene oder fertige Bestellung oder erstatte eine übergebene: Schreib warum (der Gast liest es). Eine Kartenzahlung wird über Stripe erstattet (der Schlüssel braucht Charges and Refunds: Schreiben); an der Theke kassiertes Geld gibst du selbst zurück, und es wird von den Einnahmen des Tages abgezogen. Die Kellner-App (ab 0.7.0) und die Inhaber-App für Linux (ab 0.6.0) stornieren und erstatten ebenfalls. Du kannst auch nur einzelne Gerichte aus einer Bestellung nehmen: wähle die Anzahl und schreibe warum; ein schon bezahltes Gericht wird einzeln erstattet. Ab Version 0.8.0 der Kellner-App und 0.7.0 der Inhaber-App für Linux kannst du auch dort einzelne Gerichte entfernen. Jede Bestellung bekommt eine Nummer: Der Gast sieht sie groß auf seiner Bestellseite, zusammen mit der Angabe, ob bezahlt ist, und zeigt sie bei der Abholung; du findest sie auf dem Bildschirm Außer Haus und in dessen Suche. Bei der Übergabe kann mit „Gutschein, Stempelkarte oder mehrere Zahlarten“ ein Gutschein einen Teil oder alles bezahlen, es gibt einen Stempel (und die Belohnung als Rabatt), und der Rest lässt sich auf bar, Karte und anders aufteilen. Eine Erstattung geht den Weg der Zahlung zurück: Der Gutscheinanteil kommt von selbst auf den Gutschein, und der Bildschirm sagt, was du selbst zurückgibst. Die Stempel auf einer Stempelkarte bleiben bei einer Erstattung, wie sie sind. Sobald du eine Bestellung annimmst, zeigt die Seite des Gasts auch einen QR-Code mit Nummer und Datum: Scanne ihn mit der Kamera eines Tablets des Lokals oder eines Handys, auf dem du als Inhaber angemeldet bist, und die Bestellung öffnet sich auf dem Bildschirm Außer Haus. Auf einem Android-Handy mit der Kellner-App (ab 0.9.0) öffnet das Scannen mit der Kamera die Bestellung direkt in der App. Gäste können beim Bestellen auch eine E-Mail-Adresse angeben: Dann bekommen sie eine E-Mail mit der Bestellnummer und einem Link zu ihrer Bestellseite. Sie erhalten auch eine E-Mail, wenn die Bestellung angenommen (mit Fertigzeit), abgelehnt oder storniert wird; danach wird die Adresse gelöscht. Wenn die Küche viel zu tun hat, pausiere neue Bestellungen oben auf dem Takeaway-Bildschirm für 30 oder 60 Minuten oder bis morgen; die Seite des Lokals sagt, bis wann. Ist „Gäste können eine spätere Uhrzeit am selben Tag wählen“ eingeschaltet, wählt der Gast eine Zeit innerhalb deiner Öffnungszeiten; die Bestellung zeigt sie, und beim Annehmen bleibt es bei dieser Zeit.',
        marks: {
          m1: 'Die Einstellungen: Abholung, Lieferung, Mindestbestellwert, übliche Dauer, Kartenzahlung.',
          m2: 'Bestellungen finden und filtern: Text, Zahlung, Datum und Uhrzeit.',
          m3: 'Bei der Übergabe: angeben, wie bezahlt wurde, dann kommt sie auf eine Rechnung.',
          m4: 'Eine neue Bestellung annehmen und sagen, in wie vielen Minuten sie fertig ist.',
          m5: 'Mehr Zahlarten bei der Übergabe: Gutschein, Stempelkarte, mehrere Methoden.',
          m6: 'Neue Bestellungen pausieren, wenn die Küche viel zu tun hat.',
        },
      },
      venuePage: {
        title: 'Deine Lokalseite',
        body: 'Deine Lokalseite (Einstellungen, Lokalseite; von dir eingeschaltet) ist eine Präsentationsseite unter /v/<deine Adresse> mit Speisekarte und Preisen, Öffnungszeiten, Durchschnittsbewertung, einem Knopf zum Reservieren oder Anrufen, deinen Kontaktdaten und Links; wähle ein helles oder dunkles Aussehen und eine Akzentfarbe. Oben kannst du ein Titelbild einfügen. Ganz oben kann ein Hinweis (zum Beispiel Feiertagszeiten) stehen. Auf dem Bildschirm Lokalseite kannst du den QR-Code für Tür, Tische oder Rechnungen drucken oder den Link kopieren. Die Seite zeigt dir, wie oft sie geöffnet wurde (und wie oft über den QR-Code), nur als Zahlen. Bei nur wenigen Gerichten (bis 7) steht die Karte direkt auf der Seite; bei mehr zeigt die Seite die Kategorien mit ihrer Anzahl, und jede öffnet eine eigene Seite mit Weg zurück und zur nächsten Kategorie (ein Suchfeld gibt es nur in einer Kategorie mit mehr als 7 Einträgen). Unter jedem Gericht lesen Gäste die Beschreibung und woraus es gemacht ist (aus dem Rezept); ein Gericht nur mit Beschreibung zeigt sie kursiv mit einem kleinen Schnörkel. Ein Kasten „Gut zu wissen“ listet, was für dein Lokal gilt (MwSt., Allergene, Happy Hour, Stempelkarte, Reservierung, Bestellen am Tisch). Gäste, die über den QR-Code eines Tisches kommen (die Seite trägt dann den Tisch), können über alle Kategorien hinweg eine Bestellung sammeln und als eine Bestellung an die Bedienung senden, die Bedienung rufen und den Besuch bewerten. Auf dem Bildschirm Lokalseite druckt „Seite und Karte drucken“ zuerst die Seite und dann jede Kategorie auf einem eigenen Blatt. Der Link „Komplette Karte mit Allergenen“ öffnet die ganze Karte mit jeder Kategorie in einem eigenen Kasten (Beschreibung, woraus es gemacht ist, Allergene) und einem Suchfeld, das beim Scrollen oben bleibt. Neben den Öffnungszeiten zeigt die Seite den QR-Code des Lokals. Unter dem Über-uns-Text kannst du eine Galerie mit bis zu 8 Fotos zeigen: Füge sie auf dem Bildschirm Lokalseite hinzu (sie werden in deinem Browser verkleinert), gib jedem eine kurze Beschriftung und entferne beliebige oder verschiebe sie nach vorn oder hinten; Gäste öffnen eines mit einem Klick groß.',
        marks: {
          m1: 'Das Titelbild oben auf der Seite.',
          m2: 'Die Fotogalerie: hinzufügen, beschriften, umsortieren.',
          m3: 'Wie oft die Seite geöffnet wurde.',
          m4: 'Der QR-Code zum Drucken und der Link zum Kopieren.',
        },
      },
      guestMenu: {
        title: 'Die Online-Speisekarte',
        body: 'Jeder mit der Adresse oder dem QR-Code kann deine Speisekarte mit Allergenen lesen, solange du sie öffentlich lässt. Während einer Happy Hour erscheint der niedrigere Preis, der Listenpreis ist durchgestrichen. Vom QR-Code auf einem Tisch geöffnet (der den Tisch mitbringt), hat die Seite außerdem einen Knopf „Bedienung rufen“, einen Link zum Reservieren (wenn die Online-Reservierung an ist) und ein Formular, um den Besuch mit Sternen zu bewerten und einen Kommentar zu hinterlassen; die Bewertungen liest du unter „Feedback der Gäste“ (eine Kachel auf der Übersicht).',
      },
      sticker: {
        title: 'Was Gäste am Tisch sehen',
        body: 'Das Scannen des Tischaufklebers zeigt die Speisekarte und einen Knopf „Kellner rufen“. Ist Bestellen vom Tisch aus in den Einstellungen aktiviert, können Gäste hier bestellen: Die Bestellung wartet auf die Bestätigung des Kellners. Außerdem gibt es einen Knopf zum Reservieren eines Tisches (wenn die Online-Reservierung eingeschaltet ist) und ein Formular, um den Besuch mit Sternen zu bewerten und einen Kommentar zu hinterlassen.',
        marks: {
          m1: 'Ruft den Kellner an den Tisch.',
        },
      },
      guestBill: {
        title: 'Die Rechnung der Gäste',
        body: 'Der QR der Rechnung zeigt die Bestellung, was noch kommt, die MwSt., die Trinkgeldoptionen und die Summe. Ist Kartenzahlung aktiv, können Gäste die ganze Rechnung oder nur ihren Anteil (einen von mehreren oder einen Betrag) zahlen und nach dem Bezahlen Trinkgeld geben. Es ist eine Übersicht, kein Fiskalbeleg. Ein Gast kann auch die Positionen ankreuzen, die er hatte, und genau diese bezahlen; Trinkgeld und Rabatt werden anteilig verteilt.',
        marks: {
          m1: 'Der Gast wählt ein Trinkgeld.',
          m2: 'Die Summe zum Bezahlen.',
        },
      },
      booking: {
        title: 'Online-Buchung',
        body: 'Ist die Online-Buchung in den Einstellungen aktiv, wählen Gäste auf deiner Buchungsseite einen Tag, die Gruppengröße und eine freie Zeit und senden eine Anfrage, die du unter Reservierungen beantwortest. Größte Gruppe, Tage im Voraus und Vorlaufzeit stellst du in den Einstellungen ein.',
      },
      hygiene: {
        title: 'Hygieneprotokolle',
        body: 'Der Inhaber oder ein Manager legt die Kontrollpunkte an: Kühlschränke, Tiefkühler und Warmhalter mit ihren Temperaturgrenzen sowie Reinigungsaufgaben. Das Personal erfasst Temperaturen zweimal täglich und hakt Reinigung ab; ein Wert außerhalb des Bereichs braucht eine Notiz, was getan wurde. Erfasse Lieferungen (annehmen oder mit Grund ablehnen) und drucke das Protokoll für eine Kontrolle. Die Einträge werden 2 Jahre aufbewahrt.',
        marks: {
          m1: 'Heutige Kontrollen zum Erfassen.',
          m2: 'Eine Temperatur erfassen.',
          m3: 'Eine Lieferung erfassen.',
          m4: 'Einen Kontrollpunkt hinzufügen.',
        },
      },
      clock: {
        title: 'Arbeitszeiten',
        body: 'Das Personal stempelt sich mit der PIN ein und aus. Jede Person sieht ihren eigenen Monat; Inhaber und Manager sehen alle, korrigieren Einträge und exportieren eine CSV-Datei.',
        marks: {
          m1: 'Wer gerade im Dienst ist.',
          m2: 'Die Stunden für die Lohnabrechnung exportieren.',
          m3: 'Eine Schicht von Hand hinzufügen.',
          m4: 'Einen Eintrag korrigieren.',
        },
      },
      rota: {
        title: 'Dienstplan',
        body: 'Plane die Schichten der Woche. Alle sehen die Woche des Teams; Inhaber und Manager fügen Schichten hinzu, ändern sie und kopieren die letzte Woche in eine leere. Geplante Stunden erscheinen neben den gearbeiteten.',
        marks: {
          m1: 'Zur vorherigen Woche.',
          m2: 'Zur nächsten Woche.',
          m3: 'Eine Schicht hinzufügen.',
          m4: 'Eine Schicht ändern.',
        },
      },
      giftCards: {
        title: 'Geschenkkarten',
        body: 'Verkaufe eine Geschenkkarte mit Betrag und Code. An der Kasse gibst du den Code ein, und sein Guthaben wird zuerst verbraucht; nur der Rest wird bezahlt. Das verkaufte Geld erscheint im Tagesabschluss.',
        marks: {
          m1: 'Eine Karte verkaufen: Betrag und Zahlungsart.',
          m2: 'Den Verkauf abschließen.',
          m3: 'Alle verkauften Karten.',
          m4: 'Eine Karte stornieren.',
        },
      },
      loyalty: {
        title: 'Treuekarten',
        body: 'Lege in den Einstellungen die nötigen Stempel, die kleinste Rechnung für einen Stempel und die Belohnung fest. Erstelle eine Karte (ein Code und ein Link für den Gast), gib beim Bezahlen den Code ein, um einen Stempel zu geben, und gib die Belohnung, wenn die Karte voll ist, auf Wunsch als Prozentrabatt auf die Rechnung.',
        marks: {
          m1: 'Eine neue Karte erstellen.',
          m2: 'Einen Code eingeben, um eine Karte zu finden.',
          m3: 'Zeigt Stempel und Belohnung.',
          m4: 'Alle Karten.',
        },
      },
      reports: {
        title: 'Berichte',
        body: 'Pro Monat: Einnahmen pro Tag, Bestseller, Rechnungen, was du eingekauft hast neben dem, was du eingenommen hast, Treuekarten-Zahlen, Online-Kartenzahlungen (mit Anteilen, Posten und Trinkgeldern darunter) und der Unterstützungsanteil. Die Seite Online-Zahlungen listet jede Online-Zahlung mit der Stripe-Referenz. Die Bewertungen und Kommentare der Gäste stehen unter „Feedback der Gäste“. Dieselben Zahlen stehen in den Besitzer-Apps. Jede bezahlte Rechnung in der Liste zeigt ihre Zahlungsbeleg-Nummer und einen Link „Zahlungsbeleg“, der den Beleg so öffnet, wie er für den Gast gedruckt wird; die Suche findet eine Rechnung auch über diese Nummer (mit oder ohne dein Präfix). Ein Beleg behält die Angaben zum Betrieb, das Logo und die Trinkgeld-Einstellungen vom Tag der Zahlung; spätere Änderungen ändern alte Belege nicht. Die Seite hat drei Reiter. Überblick zeigt den Umsatz von heute, dieser Woche und diesem Monat, nach Tag, Woche und für die letzten 12 Monate. Personal und Schichten zeigt geplante und gearbeitete Stunden, Schichten und abgeschlossene Rechnungen jeder Person. Zutaten zeigt, was auf Lager ist, was knapp wird, was es wert ist und was du investiert hast; trag dort den Preis jeder Zutat ein. Jeder Reiter lässt sich als CSV-Datei exportieren und drucken. Auch Erstattungen werden gezeigt, und eine erstattete Rechnung ist in der Liste, auf dem Zahlungsbeleg und unter Online-Zahlungen markiert.',
        marks: {
          m1: 'Zum früheren Monat.',
          m2: 'Einnahmen Tag für Tag.',
          m3: 'Was sich am besten verkauft hat.',
          m4: 'Jede Rechnung des Monats.',
        },
      },
      support: {
        title: 'DevQuake unterstützen (freiwillig)',
        body: 'Du kannst einen Anteil deines Nettoumsatzes zur Unterstützung von DevQuake wählen und per PayPal zahlen; das ist freiwillig, und Venue funktioniert ohne genauso. Unterstützende Lokale erhalten diese Seite für Anfragen und Probleme, beantwortet per E-Mail. Sie gibt es nur auf der Website, nicht in der Microsoft-Store-App.',
      },
    },
  },
};

const ro = {
  manual: {
    screens: 'Ecran cu ecran',
    screensIntro:
      'Toate ecranele Venue, în ordinea în care ai nevoie de ele. Imaginile au fost făcute în versiunea în engleză, cu date de exemplu; ecranele arată la fel în limba ta. Numerele roșii de pe o imagine corespund listei de sub ea.',
    quick: 'Pornire rapidă',
    contents: 'Cuprins',
    apps: 'Aplicațiile proprietarului pentru Windows și Linux și aplicațiile ospătarilor pentru Android și iPhone folosesc aceleași date ca acest site: ce configurezi aici apare acolo.',
    groups: {
      setup: 'Configurarea localului',
      floor: 'Conducerea sălii',
      guests: 'Ce văd oaspeții',
      team: 'Igienă și echipă',
      sell: 'Carduri, rapoarte și susținere',
    },
    sections: {
      overview: {
        title: 'Prezentarea generală',
        body: 'De aici începi după autentificare: zonele principale (Meniu, Personal, Tablete, Setări), fiecare cu un număr. Bara de sus duce la sală, bucătărie, rezervări, rapoarte și restul. Paginile de setări sunt doar ale tale; personalul vede doar paginile sălii.',
        marks: {
          m1: 'Meniul tău: categorii și produse.',
          m2: 'Echipa ta și PIN-urile ei.',
          m3: 'Activează tablete și asociază telefoane.',
          m4: 'Țara, moneda și cotele de TVA.',
        },
      },
      settings: {
        title: 'Setări',
        body: 'Parcurge pagina de sus în jos: datele de pe nota de plată (denumire legală, adresă, cod fiscal; nu este bon fiscal), sigla, cardurile de fidelitate, plata cu cardul la masă prin propriul tău cont Stripe, susținerea opțională a DevQuake, comanda de la masă, programul, e-mailurile către oaspeți, happy hour, bacșișul și aplicațiile conectate. Comutatoarele se salvează singure. Butonul ? din panoul de plată cu cardul deschide instrucțiuni pas cu pas pentru un cont Stripe de test.',
        marks: {
          m1: 'Datele legale pentru nota de plată.',
          m2: 'Plata cu cardul prin propriul tău cont Stripe.',
          m3: 'Lasă oaspeții să comande de la masă.',
          m4: 'Programul, folosit la rezervarea online.',
          m5: 'Prețuri mai mici la ore stabilite.',
          m6: 'Bacșișurile oferite pe notă.',
        },
      },
      menu: {
        title: 'Meniul',
        body: 'Construiește meniul pe categorii. Adaugă un produs cu prețul (TVA inclus), cota de TVA, locul de preparare (bucătărie, bar sau cafea) și alergenii. Caută un produs, redenumește sau șterge o categorie și deschide „Proiectează și tipărește meniul” pentru versiunea tipărită.',
        marks: {
          m1: 'Găsește repede un produs.',
          m2: 'Redenumește sau șterge o categorie.',
          m3: 'Adaugă un produs: preț, TVA, post și alergeni.',
          m4: 'Meniul tipărit.',
        },
      },
      design: {
        title: 'Proiectează și tipărește meniul',
        body: 'Alege formatul (A4 sau un raport), fontul (douăsprezece incluse sau până la trei ale tale), până la cinci imagini și textele. Ce nu încape trece singur pe altă pagină. Tipărește-l sau ține-l online pentru oaspeți.',
        marks: {
          m1: 'Până la cinci imagini de fundal.',
          m2: 'Formatul hârtiei.',
          m3: 'Fontul: inclus sau al tău.',
          m4: 'Încarcă până la trei fonturi proprii.',
        },
      },
      tables: {
        title: 'Mese și autocolante',
        body: 'Adaugă mesele cu locurile lor și dă fiecăreia secțiunea unui ospătar. Tipărește autocolantul QR al fiecărei mese și lipește-l: personalul îl scanează ca să deschidă masa, oaspeții ca să vadă meniul, să cheme ospătarul și să-și urmărească nota.',
        marks: {
          m1: 'Adaugă o masă cu locurile ei.',
          m2: 'Ospătarul căruia îi aparține secțiunea.',
          m3: 'Tipărește un autocolant QR nou.',
          m4: 'Mergi la sală.',
        },
      },
      staff: {
        title: 'Personal',
        body: 'Adaugă fiecare persoană cu nume, rol (manager, ospătar, bar sau bucătărie) și un PIN de 4 până la 6 cifre. Nu au nevoie de cont DevQuake. Un PIN deschide paginile sălii pentru rolul lor, niciodată setările.',
        marks: {
          m1: 'Dă cuiva un PIN nou.',
          m2: 'Șterge o persoană.',
          m3: 'Adaugă o persoană: nume, rol și PIN.',
          m4: 'Rolul stabilește ce poate deschide.',
        },
      },
      tablets: {
        title: 'Tablete și telefoane',
        body: 'Deschide această pagină pe tableta comună și alege „Activează acest dispozitiv ca tabletă”; personalul se autentifică pe ea cu PIN-ul. Pentru telefonul unui ospătar, dă-i un nume, arată codul de asociere și scanează-l o dată în aplicația Venue. O tabletă sau un telefon pierdut poate fi dezactivat aici imediat.',
        marks: {
          m1: 'Pornește aici tableta comună.',
          m2: 'Activează acest dispozitiv ca tabletă.',
          m3: 'Asociază telefonul unui ospătar.',
          m4: 'Arată codul scanat de aplicația Venue.',
        },
      },
      stock: {
        title: 'Stoc și rețete',
        body: 'Adaugă ingredientele și băuturile cu un nivel zilnic și unul săptămânal și dă produselor rețetele lor. Fiecare comandă scade rețeta din stoc, iar un produs rămas fără ingrediente devine singur indisponibil. Numără stocul și trimite „De cumpărat” în lista ta de cumpărături.',
        marks: {
          m1: 'Găsește un ingredient.',
          m2: 'Numără, recepționează sau scoate din stoc.',
          m3: 'Ce este sub nivel.',
          m4: 'Adaugă un ingredient sau o băutură.',
        },
      },
      suppliers: {
        title: 'Furnizori și comenzi',
        body: 'Adaugă furnizori cu ingredientele pe care le livrează. Fă o comandă (o schiță pe care o poți edita), marc-o drept trimisă (copiază mesajul sau trimite-l prin e-mail din browser) și recepționeaz-o: recepția adaugă cantitățile în stoc, o singură dată.',
        marks: {
          m1: 'Înapoi la stoc.',
          m2: 'Furnizori și ce livrează.',
          m3: 'Caută furnizori și comenzi.',
        },
      },
      floor: {
        title: 'Sala',
        body: 'Fiecare masă dintr-o privire: liberă, cu notă deschisă sau rezervată. Caută o masă și atinge-o pentru a deschide sau continua nota. Notificările anunță ospătarul când oaspeții cheamă sau când o plată online cu cardul cere atenție. Meniul lateral duce la toate paginile personalului; cererile de rezervare apar ca un număr. Când un oaspete lasă bacșiș cu cardul după plată, o notificare verde arată masa și suma până atingi „Am înțeles”.',
        marks: {
          m1: 'Oaspeți care cheamă acum.',
          m2: 'Găsește o masă.',
          m3: 'O masă cu notă deschisă: suma și ce mai e de adus.',
          m4: 'Deschide meniul lateral către toate paginile personalului.',
        },
      },
      bill: {
        title: 'Nota unei mese',
        body: 'Deschide o notă, adaugă ce s-a comandat cu bara de căutare (cu o observație pentru bucătărie) și bifează ce s-a adus. Încheie cu numerar, card, altceva sau un amestec. „Împarte nota” lasă oaspeții să plătească separat, „Mută la altă masă” duce nota cu tine, iar proprietarul sau un manager poate da o reducere sau anula un produs. Codul QR le arată oaspeților nota. Când oaspeții plătesc nota de pe telefon, acest ecran observă în circa 10 secunde și deschide nota de plată cu fereastra de tipărire. Dacă un card al unui oaspete este refuzat, aici apare un avertisment cu motivul. Chiar și fără masa deschisă pe ecran, ospătarul primește o notificare pentru o plată sau un card refuzat (notificările din browser activate sau aplicația ospătarilor 0.6.0).',
        marks: {
          m1: 'Caută și adaugă ce s-a comandat.',
          m2: 'Bifează un produs ca adus.',
          m3: 'Încasează și închide nota.',
          m4: 'Lasă oaspeții să plătească separat.',
          m5: 'Codul QR care le arată oaspeților nota.',
        },
      },
      kitchen: {
        title: 'Ecranele de bucătărie, bar și cafea',
        body: 'Fiecare post vede comenzile sale, cele mai vechi primele. Atinge ce este gata și ospătarul îl vede pregătit de adus. Cu felurile activate, felurile următoare așteaptă până când ospătarul le trimite. Comenzile acceptate pentru ridicare și livrare apar și aici, marcate cu 🛍️ sau 🛵 și numele oaspetelui; atinge comanda când postul tău și-a făcut partea.',
        marks: {
          m1: 'Găsește o masă sau un fel.',
          m2: 'O comandă: atinge-o când e gata.',
          m3: 'Marchează toată comanda ca gata.',
        },
      },
      calls: {
        title: 'Apeluri',
        body: 'Un oaspete care scanează autocolantul mesei poate atinge „Cheamă ospătarul”. Apelul apare aici, în browserul ospătarului și, cu aplicația, pe telefonul lui. Nimic nu se trimite la bucătărie sau bar.',
        marks: {
          m1: 'Găsește un apel după masă sau ospătar.',
          m2: 'Apelurile deschise așteaptă aici până primesc răspuns.',
        },
      },
      reservations: {
        title: 'Rezervări',
        body: 'Adaugă o rezervare cu ora, numărul de oaspeți, un nume și, opțional, telefon, observație și masă; marchează oaspeții ca așezați, neprezentați sau anulați. Cu rezervarea online activă, cererile oaspeților așteaptă aici: acceptă sau refuză, iar oaspetele primește un e-mail dacă a dat o adresă. O masă nu se rezervă de două ori în 90 de minute.',
        marks: {
          m1: 'Cereri online care te așteaptă.',
          m2: 'Acceptă o cerere.',
          m3: 'Refuză o cerere.',
          m4: 'Adaugă o rezervare manual.',
        },
      },
      closing: {
        title: 'Închiderea zilei',
        body: 'La sfârșitul zilei vezi încasările pe metodă de plată și cotă de TVA (plățile online cu cardul și bacșișurile incluse), numără numerarul din sertar față de cât ar trebui să fie și închide ziua. O nouă închidere o corectează. Rambursările din ziua respectivă sunt afișate separat de produsele anulate.',
        marks: {
          m1: 'Încasări pe metodă de plată și TVA.',
          m2: 'Numărătoarea sertarului.',
          m3: 'Scrie numerarul numărat.',
          m4: 'Închide ziua.',
        },
      },
      takeaway: {
        title: 'Ridicare și livrare',
        body: 'Aici răspunzi la comenzile pe care oaspeții le trimit fără masă din pagina localului. Dacă pornești ridicarea sau livrarea pe ecranul La pachet, un oaspete fără masă poate comanda și din pagină: dă un nume și un număr de telefon (și o adresă pentru livrare), tu accepți (spunând în câte minute va fi gata, lucru pe care îl vede oaspetele) sau refuzi comanda pe acel ecran, o marchezi gata și predată, iar plata se face la predare; contactul lui se șterge după 30 de zile. Când predai o comandă la pachet sau de livrat, spune în ecranul de ridicare și livrare dacă s-a plătit cash, cu cardul sau altfel: comanda ajunge pe o notă separată, deci intră în vânzări, în închiderea zilei și în rapoarte și are notă de plată. O comandă nouă îi anunță pe ospătarii și managerii din tură și browserul tău, plus telefoanele ospătarilor cu versiunea 0.4.1 a aplicației sau mai nouă; de la versiunea 0.5.0 aplicația are și o filă La pachet, de unde se răspunde la ele. Cu plata cu cardul configurată poți lăsa clienții să plătească comanda la pachet cu cardul când comandă, sau poți cere asta: o comandă plătită ajunge singură pe nota ei la predare; dacă refuzi o comandă plătită, banii se rambursează automat (dacă Stripe nu poate, apare pe pagina Plăți online). Găsești acest ecran la Setări și în meniul sălii. Cu plata cu cardul, comanda minimă nu este niciodată sub suma minimă de card. O etichetă verde arată la fiecare comandă cum a fost plătită. „Plătit altfel” îți cere să scrii cum. Deasupra listei poți filtra după plată și după dată și oră; căutarea găsește și mențiunea unei plăți „altfel”. Dacă lipsește ceva sau comanda a fost greșită, anulează o comandă acceptată sau gata, ori rambursează una predată: scrie de ce (clientul citește). Plata cu cardul se rambursează prin Stripe (cheia are nevoie de Charges and Refunds: scriere); banii luați la tejghea îi returnezi tu, iar suma se scade din încasările zilei. Aplicația ospătarilor (de la 0.7.0) și aplicația proprietarului pentru Linux (de la 0.6.0) pot de asemenea anula și rambursa. Poți scoate și doar unele preparate dintr-o comandă: alegi câte din fiecare și scrii de ce; un preparat deja plătit este rambursat separat. De la versiunea 0.8.0 a aplicației ospătarilor și 0.7.0 a aplicației proprietarului pentru Linux, poți scoate preparate și de acolo. Fiecare comandă primește un număr: clientul îl vede mare pe pagina comenzii, împreună cu starea plății, și îl arată la ridicare; tu îl găsești pe ecranul La pachet și în căutarea lui. La predare, „Card cadou, card de ștampile sau mai multe metode” permite ca un card cadou să plătească o parte sau tot, dă o ștampilă (și recompensa ca reducere) și împarte restul între cash, card și altă metodă. O rambursare se întoarce pe calea plății: partea de pe cardul cadou revine automat pe card, iar ecranul îți spune ce dai înapoi de mână. Ștampilele de pe card rămân cum sunt când o comandă este rambursată. După ce accepți o comandă, pagina clientului arată și un cod QR cu numărul și data: scanează-l cu camera unei tablete a localului sau a unui telefon pe care ești autentificat ca proprietar și comanda se deschide pe ecranul La pachet. Pe un telefon Android cu aplicația ospătarilor (de la 0.9.0), scanarea cu camera deschide comanda direct în aplicație. Clientul poate lăsa și o adresă de email când comandă: primește atunci un singur email cu numărul comenzii și un link către pagina ei. Primește un email și când comanda este acceptată (cu ora la care e gata), refuzată sau anulată, iar adresa se șterge când comanda s-a încheiat. Când bucătăria e aglomerată, oprește comenzile noi din partea de sus a ecranului de comenzi la pachet pentru 30 sau 60 de minute ori până mâine; pagina localului arată până când. Dacă activezi „Clienții pot cere o oră mai târzie din aceeași zi”, clientul alege o oră din programul de funcționare; comanda o arată, iar la acceptare ora rămâne.',
        marks: {
          m1: 'Setările: ridicare, livrare, comandă minimă, timp obișnuit, plata cu cardul.',
          m2: 'Găsește și filtrează comenzile: text, plată, dată și oră.',
          m3: 'La predare: spui cum s-a plătit și comanda ajunge pe o notă.',
          m4: 'Acceptă o comandă nouă și spune în câte minute e gata.',
          m5: 'Mai multe moduri de plată la predare: card cadou, card de ștampile, mai multe metode.',
          m6: 'Oprește temporar comenzile noi când bucătăria e aglomerată.',
        },
      },
      venuePage: {
        title: 'Pagina localului',
        body: 'Pagina localului tău (Setări, Pagina localului; pornită de tine) este o pagină de prezentare la /v/<adresa ta> cu meniul și prețurile, programul, evaluarea medie, un buton de rezervare sau apel, datele tale de contact și linkuri; alege un aspect luminos sau întunecat și o culoare de accent. Poți adăuga o imagine de copertă sus. Sus poate apărea un anunț (de exemplu programul de sărbători). Pe ecranul Pagina localului poți tipări codul QR pentru ușă, mese sau note de plată sau copia linkul. Pagina îți arată de câte ori a fost deschisă (și de câte ori prin codul QR), doar ca numere. Cu doar câteva produse (până la 7) meniul apare direct pe pagină; cu mai multe, pagina arată categoriile cu numărul lor de produse, iar fiecare se deschide pe o pagină proprie, cu drum înapoi și spre categoria următoare (un câmp de căutare apare doar într-o categorie cu peste 7 produse). Sub fiecare preparat oaspeții citesc descrierea și din ce este făcut (din rețetă); un preparat doar cu descriere o arată cursiv, cu un mic ornament. Un chenar „Bine de știut” enumeră ce se aplică localului tău (TVA, alergeni, happy hour, card de fidelitate, rezervare, comandă la masă). Oaspeții care vin de la codul QR al unei mese (pagina poartă atunci masa) pot strânge o comandă din toate categoriile și o pot trimite ca o singură comandă ospătarului, pot chema ospătarul și pot evalua vizita. Pe ecranul Pagina localului, „Tipărește pagina și meniul” tipărește întâi pagina, apoi fiecare categorie pe o foaie separată. Linkul „Meniul complet cu alergeni” deschide tot meniul, cu fiecare categorie într-un chenar propriu (descriere, din ce este făcut, alergeni) și cu un câmp de căutare care rămâne sus în timp ce oaspetele derulează. Lângă programul de lucru pagina arată codul QR al localului. Sub textul Despre noi poți arăta o galerie cu până la 8 fotografii: adaugă-le pe ecranul Pagina localului (sunt micșorate în browserul tău), dă fiecăreia o legendă scurtă și șterge-le pe cele dorite sau mută-le mai devreme ori mai târziu; oaspeții deschid una mare cu un clic.',
        marks: {
          m1: 'Imaginea de copertă din partea de sus a paginii.',
          m2: 'Galeria foto: adaugi, pui legende, schimbi ordinea.',
          m3: 'De câte ori a fost deschisă pagina.',
          m4: 'Codul QR de tipărit și linkul de copiat.',
        },
      },
      guestMenu: {
        title: 'Meniul online',
        body: 'Oricine are adresa sau codul QR poate citi meniul tău cu alergeni, cât timp îl ții public. În timpul unui happy hour apare prețul mai mic, cu prețul de listă tăiat. Deschisă de la codul QR de pe o masă (care aduce masa), pagina are și butonul Cheamă ospătarul, un link pentru rezervare (când rezervările online sunt pornite) și un formular pentru a evalua vizita cu stele și a lăsa un comentariu; evaluările le citești la Părerile clienților (un panou pe prezentare).',
      },
      sticker: {
        title: 'Ce văd oaspeții la masă',
        body: 'Scanarea autocolantului mesei arată meniul și un buton „Cheamă ospătarul”. Cu comanda de la masă activă în Setări, oaspeții pot comanda de aici: comanda așteaptă confirmarea ospătarului. Mai are un buton pentru a rezerva o masă (când rezervarea online este pornită) și un formular pentru a evalua vizita cu stele și a lăsa un comentariu.',
        marks: {
          m1: 'Cheamă ospătarul la masă.',
        },
      },
      guestBill: {
        title: 'Nota oaspeților',
        body: 'Codul QR al notei arată comanda, ce mai vine, TVA-ul, opțiunile de bacșiș și totalul. Cu plata cu cardul activă, oaspeții pot plăti toată nota sau doar partea lor (una din mai multe sau o sumă) și pot lăsa bacșiș după plată. Este o prezentare, nu un bon fiscal. Un oaspete poate bifa și produsele pe care le-a avut și le plătește exact pe acestea; bacșișul și reducerea se împart proporțional.',
        marks: {
          m1: 'Oaspetele alege un bacșiș.',
          m2: 'Totalul de plată.',
        },
      },
      booking: {
        title: 'Rezervare online',
        body: 'Cu rezervarea online activă în Setări, oaspeții aleg o zi, mărimea grupului și o oră liberă pe pagina ta de rezervări și trimit o cerere la care răspunzi în Rezervări. Grupul maxim, zilele în avans și preavizul se setează în Setări.',
      },
      hygiene: {
        title: 'Registre de igienă',
        body: 'Proprietarul sau un manager adaugă punctele de verificat: frigidere, congelatoare și vitrine calde cu limitele lor de temperatură, plus sarcini de curățenie. Personalul înregistrează temperaturile de două ori pe zi și bifează curățenia; o valoare în afara limitelor cere o notă despre ce s-a făcut. Înregistrează livrările (acceptă sau refuză cu motiv) și tipărește registrul pentru un control. Înregistrările se păstrează 2 ani.',
        marks: {
          m1: 'Verificările de azi de înregistrat.',
          m2: 'Înregistrează o temperatură.',
          m3: 'Înregistrează o livrare.',
          m4: 'Adaugă un punct de verificat.',
        },
      },
      clock: {
        title: 'Ore lucrate',
        body: 'Personalul pontează intrarea și ieșirea cu PIN-ul. Fiecare își vede luna proprie; proprietarul și managerii le văd pe toate, corectează înregistrări și exportă un fișier CSV.',
        marks: {
          m1: 'Cine este acum în tură.',
          m2: 'Exportă orele pentru salarizare.',
          m3: 'Adaugă o tură manual.',
          m4: 'Corectează o înregistrare.',
        },
      },
      rota: {
        title: 'Planificarea turelor',
        body: 'Planifică turele săptămânii. Toți văd săptămâna echipei; proprietarul și managerii adaugă și schimbă ture și copiază săptămâna trecută peste una goală. Orele planificate apar lângă cele lucrate.',
        marks: {
          m1: 'Mergi la săptămâna anterioară.',
          m2: 'Mergi la săptămâna următoare.',
          m3: 'Adaugă o tură.',
          m4: 'Schimbă o tură.',
        },
      },
      giftCards: {
        title: 'Carduri cadou',
        body: 'Vinde un card cadou cu o sumă și un cod. La casă introdu codul, iar soldul lui se folosește primul; se plătește doar restul. Banii vânduți apar în închiderea zilei.',
        marks: {
          m1: 'Vinde un card: suma și cum s-a plătit.',
          m2: 'Finalizează vânzarea.',
          m3: 'Toate cardurile vândute.',
          m4: 'Anulează un card.',
        },
      },
      loyalty: {
        title: 'Carduri de fidelitate',
        body: 'Stabilește în Setări ștampilele necesare, cea mai mică notă care dă o ștampilă și recompensa. Fă un card (un cod și un link pentru oaspete), introdu codul la plată pentru a da o ștampilă și dă recompensa când cardul e plin, opțional ca reducere procentuală la notă.',
        marks: {
          m1: 'Fă un card nou.',
          m2: 'Introdu un cod pentru a găsi un card.',
          m3: 'Arată ștampilele și recompensa.',
          m4: 'Toate cardurile.',
        },
      },
      reports: {
        title: 'Rapoarte',
        body: 'Pe lună: încasări pe zi, cele mai vândute, note, ce ai cumpărat lângă ce ai încasat, cifrele cardurilor de fidelitate, plățile online cu cardul (cu părțile, articolele și bacșișurile din ele) și partea de susținere. Pagina Plăți online listează fiecare plată online cu referința Stripe. Evaluările și comentariile clienților sunt la Părerile clienților. Aceleași cifre sunt în aplicațiile proprietarului. Fiecare notă plătită din listă arată numărul notei de plată și un link „Nota de plată” care o deschide așa cum se tipărește pentru oaspete; căutarea găsește o notă și după acest număr (cu sau fără prefixul tău). O notă păstrează datele firmei, sigla și setările de bacșiș din ziua plății, așa că modificările ulterioare nu schimbă notele vechi. Pagina are trei file. General arată încasările de azi, din săptămâna și luna aceasta, pe zile, pe săptămâni și pe ultimele 12 luni. Personal și ture arată orele planificate și lucrate, turele și notele închise de fiecare. Ingrediente arată ce e în stoc, ce e pe terminate, cât valorează și cât ai investit; acolo scrii prețul fiecărui ingredient. Fiecare filă se poate exporta ca fișier CSV și tipări. Se afișează și rambursările, iar o notă rambursată este marcată în listă, pe nota de plată și la Plăți online.',
        marks: {
          m1: 'Mergi la luna anterioară.',
          m2: 'Încasările zi de zi.',
          m3: 'Ce s-a vândut cel mai bine.',
          m4: 'Toate notele lunii.',
        },
      },
      support: {
        title: 'Susține DevQuake (opțional)',
        body: 'Poți alege o parte din vânzările nete pentru a susține DevQuake și o plătești prin PayPal; este voluntar și Venue funcționează la fel fără ea. Localurile care susțin primesc această pagină pentru cereri și probleme, cu răspuns prin e-mail. Există doar pe site, nu în aplicația din Microsoft Store.',
      },
    },
  },
};

const hu = {
  manual: {
    screens: 'Képernyőről képernyőre',
    screensIntro:
      'A Venue összes képernyője abban a sorrendben, ahogy szükséged lesz rájuk. A képek az angol változatban, mintaadatokkal készültek; a képernyők a te nyelveden is ugyanígy néznek ki. A képeken lévő piros számok a kép alatti listának felelnek meg.',
    quick: 'Gyors kezdés',
    contents: 'Tartalom',
    apps: 'A tulajdonosi appok Windowsra és Linuxra, valamint a pincérek appjai Androidra és iPhone-ra ugyanazokat az adatokat használják, mint ez a weboldal: amit itt beállítasz, ott is megjelenik.',
    groups: {
      setup: 'A vendéglátóhely beállítása',
      floor: 'A terem vezetése',
      guests: 'Amit a vendégeid látnak',
      team: 'Higiénia és a csapatod',
      sell: 'Kártyák, kimutatások és támogatás',
    },
    sections: {
      overview: {
        title: 'Az áttekintés',
        body: 'Bejelentkezés után itt kezdesz: a fő területek (Étlap, Személyzet, Tabletek, Beállítások), mindegyik mellett egy számmal. A felső sáv a terembe, a konyhára, a foglalásokhoz, a kimutatásokhoz és a többihez visz. A beállítások csak a tieid; a személyzet csak a terem oldalait látja.',
        marks: {
          m1: 'Az étlapod: kategóriák és tételek.',
          m2: 'A csapatod és a PIN-jeik.',
          m3: 'Tabletek engedélyezése és telefonok párosítása.',
          m4: 'Ország, pénznem és ÁFA-kulcsok.',
        },
      },
      settings: {
        title: 'Beállítások',
        body: 'Haladj végig az oldalon fentről lefelé: a fizetési bizonylaton szereplő adatok (cégnév, cím, adószám; nem adóügyi nyugta), a logód, a hűségkártyák, a kártyás fizetés az asztalnál a saját Stripe-fiókodon át, a DevQuake önkéntes támogatása, az asztalról rendelés, a nyitvatartás, a vendégeknek küldött e-mailek, a happy hour, a borravaló és a kapcsolt appok. A kapcsolók maguktól mentenek. A kártyás fizetés dobozának ? gombja lépésről lépésre megmutatja, hogyan állíts be egy Stripe tesztfiókot.',
        marks: {
          m1: 'A fizetési bizonylat jogi adatai.',
          m2: 'Kártyás fizetés a saját Stripe-fiókodon át.',
          m3: 'A vendégek rendelhetnek az asztalról.',
          m4: 'Nyitvatartás, az online foglaláshoz.',
          m5: 'Alacsonyabb árak megadott időpontokban.',
          m6: 'A számlán felajánlott borravalók.',
        },
      },
      menu: {
        title: 'Az étlap',
        body: 'Építsd fel az étlapot kategóriákban. Vegyél fel egy tételt az árával (ÁFÁ-val), az ÁFA-kulccsal, az elkészítés helyével (konyha, bár vagy kávé) és az allergénekkel. Keress egy tételt, nevezz át vagy törölj egy kategóriát, és nyisd meg az „Étlap tervezése és nyomtatása” oldalt a nyomtatható változathoz.',
        marks: {
          m1: 'Gyorsan megtalálni egy tételt.',
          m2: 'Kategória átnevezése vagy törlése.',
          m3: 'Tétel felvétele: ár, ÁFA, állomás és allergének.',
          m4: 'A nyomtatható étlap.',
        },
      },
      design: {
        title: 'Az étlap tervezése és nyomtatása',
        body: 'Válaszd ki a formátumot (A4 vagy egy képarány), a betűtípust (tizenkét beépített vagy legfeljebb három saját), legfeljebb öt képet és a szövegeket. Ami nem fér el, magától átkerül egy újabb oldalra. Nyomtasd ki, vagy tartsd online a vendégeidnek.',
        marks: {
          m1: 'Legfeljebb öt háttérkép.',
          m2: 'A papírformátum.',
          m3: 'A betűtípus: beépített vagy saját.',
          m4: 'Legfeljebb három saját betűtípus feltöltése.',
        },
      },
      tables: {
        title: 'Asztalok és matricák',
        body: 'Vedd fel az asztalaidat a helyeikkel, és adj mindegyiknek egy pincér-körzetet. Nyomtasd ki minden asztal QR-matricáját és ragaszd fel: a személyzet beolvassa az asztal megnyitásához, a vendégek az étlap megnézéséhez, a pincér hívásához és a számlájuk követéséhez.',
        marks: {
          m1: 'Asztal felvétele a helyeivel.',
          m2: 'A pincér, akié a körzet.',
          m3: 'Új QR-matrica nyomtatása.',
          m4: 'Ugrás a terembe.',
        },
      },
      staff: {
        title: 'Személyzet',
        body: 'Vegyél fel mindenkit névvel, szerepkörrel (menedzser, pincér, bár vagy konyha) és 4–6 számjegyű PIN-nel. DevQuake-fiókra nincs szükségük. A PIN a szerepkörük terem-oldalait nyitja meg, soha a beállításokat.',
        marks: {
          m1: 'Új PIN adása valakinek.',
          m2: 'Egy személy törlése.',
          m3: 'Személy felvétele: név, szerepkör és PIN.',
          m4: 'A szerepkör dönti el, mit nyithat meg.',
        },
      },
      tablets: {
        title: 'Tabletek és telefonok',
        body: 'Nyisd meg ezt az oldalt a közös tableten, és válaszd a „Az eszköz engedélyezése tabletként” gombot; a személyzet ezután a PIN-jével jelentkezik be rajta. Egy pincér telefonjához adj neki nevet, mutasd a párosítási kódot, és olvasd be egyszer a Venue appban. Az elveszett tabletet vagy telefont itt azonnal letilthatod.',
        marks: {
          m1: 'A közös tablet bekapcsolása itt.',
          m2: 'Az eszköz engedélyezése tabletként.',
          m3: 'Egy pincér telefonjának párosítása.',
          m4: 'A Venue app által beolvasott kódot mutatja.',
        },
      },
      stock: {
        title: 'Készlet és receptek',
        body: 'Vedd fel az alapanyagokat és italokat napi és heti szinttel, és add meg a tételek receptjét. Minden rendelés levonja a receptet a készletből, a kifogyott tétel pedig magától elérhetetlenné válik. Számold meg a készletet, és küldd a „Mit vegyél” listát a bevásárlólistádra.',
        marks: {
          m1: 'Alapanyag keresése.',
          m2: 'Készlet számolása, beszállítása vagy leírása.',
          m3: 'Ami a szintje alatt van.',
          m4: 'Alapanyag vagy ital felvétele.',
        },
      },
      suppliers: {
        title: 'Beszállítók és rendelések',
        body: 'Vegyél fel beszállítókat az általuk szállított alapanyagokkal. Készíts megrendelést (szerkeszthető piszkozat), jelöld elküldöttnek (másold ki az üzenetet, vagy küldd e-mailben a böngészőből), majd vedd át: az átvétel a mennyiségeket egyszer hozzáadja a készletedhez.',
        marks: {
          m1: 'Vissza a készlethez.',
          m2: 'Beszállítók és amit szállítanak.',
          m3: 'Beszállítók és rendelések keresése.',
        },
      },
      floor: {
        title: 'A terem',
        body: 'Minden asztal egy pillantásra: szabad, nyitott számlával vagy foglalt. Keress egy asztalt, és koppints rá a számlája megnyitásához vagy folytatásához. Az értesítések szólnak a pincérnek, ha a vendégek hívnak, vagy ha egy online kártyás fizetés figyelmet kér. Az oldalsó menü a személyzet minden oldalára vezet; a foglalási kérések számként jelennek meg. Ha egy vendég fizetés után kártyával borravalót hagy, egy zöld értesítés mutatja az asztalt és az összeget, amíg az „Értem” gombra nem koppintasz.',
        marks: {
          m1: 'Éppen hívó vendégek.',
          m2: 'Asztal keresése.',
          m3: 'Nyitott számlás asztal: az összeg és ami még kiviendő.',
          m4: 'Az oldalsó menü megnyitása a személyzet minden oldalához.',
        },
      },
      bill: {
        title: 'Egy asztal számlája',
        body: 'Nyiss számlát, add hozzá a rendelteket a keresősávval (megjegyzéssel a konyhának), és pipáld ki, ami ki lett víve. Zárd le készpénzzel, kártyával, mással vagy ezek keverékével. A „Számla szétosztása” lehetővé teszi, hogy a vendégek külön fizessenek, az „Áthelyezés másik asztalhoz” viszi a számlát, a tulajdonos vagy egy menedzser pedig kedvezményt adhat vagy tételt sztornózhat. A QR megmutatja a vendégeknek a számlájukat. Ha a vendégek a telefonjukon fizetik ki a számlát, ez a képernyő körülbelül 10 másodpercen belül észreveszi, és megnyitja a fizetési bizonylatot a nyomtatási ablakkal. Ha egy vendég kártyáját elutasítják, itt felugrik egy figyelmeztetés az okkal. A pincér akkor is értesítést kap a fizetésről vagy az elutasított kártyáról, ha az asztal nincs megnyitva (bekapcsolt böngészőértesítések vagy a pincérek 0.6.0-s alkalmazása).',
        marks: {
          m1: 'Keresés és a rendeltek hozzáadása.',
          m2: 'Tétel kipipálása kivittként.',
          m3: 'A fizetés felvétele és a számla lezárása.',
          m4: 'A vendégek külön fizethetnek.',
          m5: 'A QR, ami megmutatja a vendégeknek a számlát.',
        },
      },
      kitchen: {
        title: 'Konyhai, bár és kávé képernyők',
        body: 'Minden állomás a saját rendeléseit látja, a legrégebbit elöl. Koppints arra, ami elkészült, és a pincér látja, hogy kivihető. Bekapcsolt fogásoknál a későbbi fogások várnak, amíg a pincér el nem küldi őket. Az elfogadott átvételi és kiszállítási rendelések itt is megjelennek 🛍️ vagy 🛵 jellel és a vendég nevével; koppints a rendelésre, ha az állomásod elkészítette a részét.',
        marks: {
          m1: 'Asztal vagy étel keresése.',
          m2: 'Egy rendelés: koppints rá, ha elkészült.',
          m3: 'Az egész jegy készre jelölése.',
        },
      },
      calls: {
        title: 'Hívások',
        body: 'Az a vendég, aki beolvassa az asztal matricáját, megérintheti a „Pincér hívása” gombot. A hívás itt, a pincér böngészőjében és az appal a telefonján jelenik meg. A konyhának és a bárnak nem megy semmi.',
        marks: {
          m1: 'Hívás keresése asztal vagy pincér szerint.',
          m2: 'A nyitott hívások itt várnak a válaszig.',
        },
      },
      reservations: {
        title: 'Foglalások',
        body: 'Vegyél fel foglalást időponttal, létszámmal, névvel és igény szerint telefonszámmal, megjegyzéssel és asztallal; jelöld a vendégeket leültetettnek, meg nem érkezettnek vagy lemondottnak. Bekapcsolt online foglalásnál a vendégek kérései itt várnak: fogadd el vagy utasítsd el, és a vendég e-mailt kap, ha megadott címet. Egy asztal 90 percen belül sosem foglalható kétszer.',
        marks: {
          m1: 'Rád váró online kérések.',
          m2: 'Kérés elfogadása.',
          m3: 'Kérés elutasítása.',
          m4: 'Foglalás felvétele kézzel.',
        },
      },
      closing: {
        title: 'Napi zárás',
        body: 'A nap végén nézd meg a bevételt fizetési mód és ÁFA-kulcs szerint (az online kártyás fizetésekkel és borravalókkal együtt), számold meg a fiókban lévő készpénzt ahhoz képest, amennyi lennie kell, és zárd le a napot. Az újabb zárás kijavítja. Az aznapi visszatérítések a sztornózott tételektől külön szerepelnek.',
        marks: {
          m1: 'Bevétel fizetési mód és ÁFA szerint.',
          m2: 'A pénzfiók számolása.',
          m3: 'Írd be a megszámolt készpénzt.',
          m4: 'A nap lezárása.',
        },
      },
      takeaway: {
        title: 'Elvitel és kiszállítás',
        body: 'Itt válaszolsz azokra a rendelésekre, amelyeket a vendégek asztal nélkül küldenek a helyed oldaláról. Ha az Elvitel képernyőn bekapcsolod az átvételt vagy a kiszállítást, az asztal nélküli vendég is rendelhet az oldalról: megad egy nevet és telefonszámot (kiszállításnál címet is), te ezen a képernyőn elfogadod (megadva, hány perc múlva lesz kész, amit a vendég lát) vagy elutasítod, késznek és átadottnak jelölöd, a fizetés átadáskor történik; az elérhetőségét 30 nap után töröljük. Amikor átadsz egy elviteles vagy kiszállítandó rendelést, az elvitel és kiszállítás képernyőn add meg, hogy készpénzzel, kártyával vagy más módon fizették: a rendelés saját számlára kerül, így beleszámít a forgalomba, a napi zárásba és a jelentésekbe, és fizetési bizonylata is van. Az új rendelésről értesítést kapnak a szolgálatban lévő pincérek és vezetők, a te böngésződ, valamint a pincérek telefonjai az alkalmazás 0.4.1-es vagy újabb verziójával; a 0.5.0-s verziótól az alkalmazásban Elvitel fül is van, ahol válaszolni lehet rájuk. Beállított kártyás fizetéssel a vendégek már rendeléskor fizethetnek kártyával az elviteles rendelésért, vagy ezt elő is írhatod: a kifizetett rendelés átadáskor magától számlára kerül; ha kifizetett rendelést utasítasz el, a pénzt automatikusan visszatérítjük (ha a Stripe nem tudja, az Online fizetések oldal felsorolja). Ezt a képernyőt a Beállítások alatt és a terem menüjében találod. Kártyás fizetésnél a legkisebb rendelés sosem kevesebb a legkisebb kártyás összegnél. Minden rendelésen zöld címke mutatja, hogyan fizették ki. Az „Egyéb módon fizetve” gombnál be kell írni, hogyan. A lista felett fizetés, valamint dátum és idő szerint szűrhetsz; a keresés az „egyéb módon” fizetés megjegyzését is megtalálja. Ha valami hiányzik, vagy elrontották a rendelést, töröld az elfogadott vagy elkészült rendelést, illetve térítsd vissza az átadottat: írd le, miért (a vendég elolvassa). A kártyás fizetést a Stripe-on térítjük vissza (a kulcsnak Charges and Refunds: írás kell); a pultnál átvett pénzt te adod vissza, és levonódik az aznapi bevételből. A pincérek alkalmazása (0.7.0-tól) és a tulajdonos linuxos alkalmazása (0.6.0-tól) szintén tud törölni és visszatéríteni. Egy rendelésből egyes tételeket is törölhetsz: válaszd ki, miből mennyit, és írd le, miért; a már kifizetett tétel árát külön térítik vissza. A pincérek alkalmazásának 0.8.0 és a tulajdonos linuxos alkalmazásának 0.7.0 verziójától ott is törölhetsz egyes tételeket. Minden rendelés kap egy számot: a vendég nagy betűkkel látja a rendelés oldalán, azzal együtt, hogy ki van-e fizetve, és átvételkor megmutatja; te az Elvitel képernyőn és annak keresőjében találod meg. Átadáskor az „Ajándékkártya, pecsétkártya vagy többféle fizetés” lehetőséggel egy ajándékkártya a részét vagy az egészet kifizetheti, pecsét adható (a jutalom kedvezményként is), a többi pedig megosztható készpénz, kártya és más mód között. A visszatérítés ugyanúgy megy vissza, ahogyan fizettek: az ajándékkártyás rész magától visszakerül a kártyára, a képernyő pedig megmondja, mit adj vissza kézzel. A pecsétkártya pecsétjei visszatérítéskor nem változnak. Ha elfogadsz egy rendelést, a vendég oldala QR-kódot is mutat a számmal és a dátummal: olvasd be egy helyi táblagép kamerájával, vagy olyan telefonnal, amelyen tulajdonosként be vagy jelentkezve, és a rendelés megnyílik az Elvitel képernyőn. Android telefonon a pincérek alkalmazásával (0.9.0-tól) a kamerával való beolvasás rögtön az alkalmazásban nyitja meg a rendelést. A vendég rendeléskor e-mail-címet is megadhat: ekkor egy levelet kap a rendelés számával és a rendelés oldalára mutató linkkel. Akkor is kap levelet, amikor a rendelést elfogadják (az elkészülés idejével), elutasítják vagy lemondják; a rendelés lezárása után a címet töröljük. Ha a konyha nem győzi, az elviteles rendelések képernyőjének tetején 30 vagy 60 percre, illetve holnapig szüneteltetheted az új rendeléseket; a hely oldala kiírja, meddig. Ha bekapcsolod a „A vendégek kérhetnek későbbi időpontot még aznapra” beállítást, a vendég a nyitvatartáson belül választ időpontot; a rendelésen látszik, és elfogadáskor megmarad.',
        marks: {
          m1: 'A beállítások: elvitel, kiszállítás, minimális rendelés, szokásos idő, kártyás fizetés.',
          m2: 'Rendelések keresése és szűrése: szöveg, fizetés, dátum és idő.',
          m3: 'Átadáskor: add meg, hogyan fizették, és számlára kerül.',
          m4: 'Új rendelés elfogadása, megadva, hány perc múlva lesz kész.',
          m5: 'További fizetési lehetőségek átadáskor: ajándékkártya, pecsétkártya, többféle mód.',
          m6: 'Új rendelések szüneteltetése, ha a konyha nem győzi.',
        },
      },
      venuePage: {
        title: 'A helyed oldala',
        body: 'A helyed oldala (Beállítások, Helyi oldal; te kapcsolod be) bemutatkozó oldal a /v/<a te címed> címen az étlappal és az árakkal, a nyitva tartással, az átlagos értékeléssel, foglalás vagy hívás gombbal, az elérhetőségeiddel és hivatkozásokkal; válassz világos vagy sötét megjelenést és kiemelő színt. A tetejére borítóképet is tehetsz. Legfelül közlemény is megjeleníthető (például ünnepnapi nyitva tartás). A Helyi oldal képernyőn kinyomtathatod a QR-kódot az ajtóra, az asztalokra vagy a számlákra, vagy kimásolhatod a hivatkozást. Az oldal megmutatja, hányszor nyitották meg (és hányszor a QR-kódról), csak számokban. Néhány tétellel (legfeljebb 7) az étlap közvetlenül az oldalon áll; többnél az oldal a kategóriákat mutatja a tételek számával, és mindegyik saját oldalt nyit, visszaúttal és a következő kategóriához (keresőmező csak a 7-nél több tételes kategóriában van). Minden étel alatt a vendégek elolvashatják a leírását és hogy miből készült (a receptből); a csak leírással rendelkező ételnél dőlt betűvel, kis díszítéssel jelenik meg. A „Jó tudni” doboz felsorolja, mi érvényes a helyedre (áfa, allergének, happy hour, hűségkártya, foglalás, rendelés az asztalnál). Aki egy asztal QR-kódjáról érkezik (az oldal ilyenkor az asztalt is viszi), az összes kategóriából gyűjthet rendelést, és egyetlen rendelésként elküldheti a felszolgálónak, hívhatja a felszolgálót és értékelheti a látogatást. A Helyi oldal képernyőn az „Oldal és étlap nyomtatása” először az oldalt, majd minden kategóriát külön lapra nyomtat. A „Teljes étlap allergénekkel” hivatkozás az egész étlapot nyitja, minden kategória saját dobozban (leírás, miből készült, allergének), és egy kereső mezővel, amely görgetés közben fent marad. A nyitvatartás mellett az oldal a hely QR-kódját mutatja. A Rólunk szöveg alatt legfeljebb 8 fotós galériát mutathatsz: add hozzá őket a Helyi oldal képernyőn (a böngésződ lekicsinyíti őket), adj mindegyiknek rövid feliratot, és törölj bármelyiket, vagy helyezd őket előrébb vagy hátrébb; a vendégek egy kattintással nagyban nyitják meg.',
        marks: {
          m1: 'Borítókép az oldal tetején.',
          m2: 'Fotógaléria: hozzáadás, felirat, sorrend.',
          m3: 'Hányszor nyitották meg az oldalt.',
          m4: 'Nyomtatható QR-kód és másolható hivatkozás.',
        },
      },
      guestMenu: {
        title: 'Az online étlap',
        body: 'Bárki elolvashatja az étlapodat allergénekkel, akinél a cím vagy a QR-kód van, amíg nyilvánosan tartod. Happy hour alatt az alacsonyabb ár látszik, az eredeti ár áthúzva. Az asztalon lévő QR-kódról megnyitva (ami az asztalt is hozza) az oldalon van Pincér hívása gomb, foglalási link (ha az online foglalás be van kapcsolva), valamint űrlap, amelyen csillagokkal értékelheti a látogatást és megjegyzést hagyhat; az értékeléseket A vendégek véleménye alatt olvasod (egy csempe az áttekintésen).',
      },
      sticker: {
        title: 'Amit a vendégek az asztalnál látnak',
        body: 'Az asztal matricájának beolvasása megmutatja az étlapot és a „Pincér hívása” gombot. Ha a Beállításokban be van kapcsolva az asztalról rendelés, a vendégek innen rendelhetnek: a rendelés a pincér jóváhagyására vár. Van rajta egy gomb asztalfoglaláshoz (ha az online foglalás be van kapcsolva), és egy űrlap, amellyel csillagokkal értékelhetik a látogatást, és megjegyzést hagyhatnak.',
        marks: {
          m1: 'Az asztalhoz hívja a pincért.',
        },
      },
      guestBill: {
        title: 'A vendégek számlája',
        body: 'A számla QR-kódja megmutatja a rendelést, mi van még úton, az ÁFÁ-t, a borravaló-lehetőségeket és a végösszeget. Bekapcsolt kártyás fizetésnél a vendégek kifizethetik az egész számlát vagy csak a saját részüket (több közül egyet, vagy egy összeget), és fizetés után borravalót is adhatnak. Ez áttekintés, nem adóügyi nyugta. A vendég azt is kijelölheti, amit fogyasztott, és pontosan azt fizeti; a borravalót és a kedvezményt arányosan osztjuk el.',
        marks: {
          m1: 'A vendég borravalót választ.',
          m2: 'A fizetendő végösszeg.',
        },
      },
      booking: {
        title: 'Online foglalás',
        body: 'Ha a Beállításokban be van kapcsolva az online foglalás, a vendégek a foglalási oldaladon napot, létszámot és szabad időpontot választanak, és kérést küldenek, amire a Foglalások alatt válaszolsz. A legnagyobb csoportot, az előrefoglalás napjait és az előzetes értesítést a Beállításokban adhatod meg.',
      },
      hygiene: {
        title: 'Higiéniai naplók',
        body: 'A tulajdonos vagy egy menedzser felveszi az ellenőrzési pontokat: hűtőket, fagyasztókat és melegentartókat hőmérséklet-határokkal, valamint takarítási feladatokat. A személyzet naponta kétszer rögzíti a hőmérsékleteket és kipipálja a takarítást; a tartományon kívüli értékhez jegyzet kell arról, mi történt. Rögzítsd a szállításokat (elfogadás, vagy indoklással elutasítás), és nyomtasd ki a naplót ellenőrzéshez. A bejegyzéseket 2 évig őrizzük.',
        marks: {
          m1: 'A mai rögzítendő ellenőrzések.',
          m2: 'Hőmérséklet rögzítése.',
          m3: 'Szállítás rögzítése.',
          m4: 'Ellenőrzési pont felvétele.',
        },
      },
      clock: {
        title: 'Munkaórák',
        body: 'A személyzet PIN-nel ki- és beléptet. Mindenki a saját hónapját látja; a tulajdonos és a menedzserek mindenkiét, javíthatják a bejegyzéseket és CSV-fájlt exportálhatnak.',
        marks: {
          m1: 'Ki van most műszakban.',
          m2: 'Az órák exportálása bérszámfejtéshez.',
          m3: 'Műszak felvétele kézzel.',
          m4: 'Bejegyzés javítása.',
        },
      },
      rota: {
        title: 'Beosztás',
        body: 'Tervezd meg a hét műszakjait. Mindenki látja a csapat hetét; a tulajdonos és a menedzserek műszakokat vesznek fel és módosítanak, és az előző hetet átmásolják egy üresre. A tervezett órák a ledolgozottak mellett jelennek meg.',
        marks: {
          m1: 'Ugrás az előző hétre.',
          m2: 'Ugrás a következő hétre.',
          m3: 'Műszak felvétele.',
          m4: 'Műszak módosítása.',
        },
      },
      giftCards: {
        title: 'Ajándékkártyák',
        body: 'Adj el ajándékkártyát összeggel és kóddal. A kasszánál add meg a kódot, és az egyenlege használódik fel először; csak a maradékot kell fizetni. Az eladott pénz megjelenik a napi zárásban.',
        marks: {
          m1: 'Kártya eladása: összeg és a fizetés módja.',
          m2: 'Az eladás befejezése.',
          m3: 'Az összes eladott kártya.',
          m4: 'Kártya érvénytelenítése.',
        },
      },
      loyalty: {
        title: 'Hűségkártyák',
        body: 'A Beállításokban add meg a szükséges bélyegeket, a bélyeget érő legkisebb számlát és a jutalmat. Készíts kártyát (kód és link a vendégnek), fizetéskor add meg a kódját egy bélyegért, és ha betelt, add oda a jutalmat, igény szerint százalékos kedvezményként a számlából.',
        marks: {
          m1: 'Új kártya készítése.',
          m2: 'Kód megadása egy kártya megkereséséhez.',
          m3: 'Mutatja a bélyegeit és a jutalmat.',
          m4: 'Az összes kártya.',
        },
      },
      reports: {
        title: 'Kimutatások',
        body: 'Havonta: napi bevétel, a legtöbbet eladott tételek, számlák, amit vásároltál a bevétel mellett, hűségkártya-számok, online kártyás fizetések (köztük a részfizetésekkel, tételekkel és borravalókkal) és a támogatási rész. Az Online fizetések oldal minden online fizetést felsorol a Stripe-hivatkozással. A vendégek értékelései és megjegyzései A vendégek véleménye alatt vannak. Ugyanezek a számok a tulajdonosi appokban is megvannak. A lista minden kifizetett számlája mutatja a fizetési bizonylat számát és egy „Fizetési bizonylat” hivatkozást, amely úgy nyitja meg, ahogy a vendégnek nyomtatják; a keresés ezzel a számmal is megtalálja a számlát (az előtagoddal vagy anélkül). A számla a fizetés napján érvényes cégadatokat, logót és borravaló-beállításokat őrzi meg, így a későbbi módosítás nem változtat a régi számlákon. Az oldalnak három füle van. Az Áttekintés a mai, a heti és a havi bevételt mutatja, napi és heti bontásban, valamint az utolsó 12 hónapra. A Személyzet és műszakok mindenki tervezett és ledolgozott óráit, műszakjait és lezárt számláit mutatja. A Hozzávalók azt, mi van készleten, mi fogy, mennyit ér és mennyit fektettél be; itt írhatod be minden hozzávaló árát. Minden fül exportálható CSV-fájlba és kinyomtatható. A visszatérítések is látszanak, és a visszatérített számla meg van jelölve a listában, a fizetési bizonylaton és az Online fizetések között.',
        marks: {
          m1: 'Ugrás a korábbi hónapra.',
          m2: 'Bevétel naponként.',
          m3: 'Mi fogyott a legjobban.',
          m4: 'A hónap minden számlája.',
        },
      },
      support: {
        title: 'A DevQuake támogatása (nem kötelező)',
        body: 'Választhatsz a nettó forgalmadból egy részt a DevQuake támogatására, és PayPalon át fizetheted; önkéntes, és a Venue nélküle is ugyanúgy működik. A támogató helyek megkapják ezt az oldalt kérések és hibák küldésére, e-mailben válaszolunk. Csak a weboldalon van, a Microsoft Store appban nincs.',
      },
    },
  },
};

const it = {
  manual: {
    screens: 'Schermata per schermata',
    screensIntro:
      'Tutte le schermate di Venue, nell’ordine in cui ti serviranno. Le immagini sono state fatte nella versione inglese con dati di esempio; le schermate sono uguali nella tua lingua. I numeri rossi su un’immagine corrispondono all’elenco sotto di essa.',
    quick: 'Avvio rapido',
    contents: 'Indice',
    apps: 'Le app del titolare per Windows e Linux e le app dei camerieri per Android e iPhone usano gli stessi dati di questo sito: ciò che imposti qui compare lì.',
    groups: {
      setup: 'Configurare il tuo locale',
      floor: 'Gestire la sala',
      guests: 'Cosa vedono i tuoi ospiti',
      team: 'Igiene e il tuo team',
      sell: 'Carte, rapporti e sostegno',
    },
    sections: {
      overview: {
        title: 'La panoramica',
        body: 'Da qui parti dopo l’accesso: le aree principali (Menu, Personale, Tablet, Impostazioni), ciascuna con un numero. La barra in alto porta alla sala, alla cucina, alle prenotazioni, ai rapporti e al resto. Le pagine delle impostazioni sono solo tue; il personale vede solo le pagine della sala.',
        marks: {
          m1: 'Il tuo menu: categorie e piatti.',
          m2: 'Il tuo team e i loro PIN.',
          m3: 'Abilita tablet e abbina telefoni.',
          m4: 'Paese, valuta e aliquote IVA.',
        },
      },
      settings: {
        title: 'Impostazioni',
        body: 'Scorri la pagina dall’alto in basso: i dati stampati sulla nota di pagamento (ragione sociale, indirizzo, partita IVA; non è uno scontrino fiscale), il logo, le carte fedeltà, il pagamento con carta al tavolo tramite il tuo conto Stripe, il sostegno facoltativo a DevQuake, l’ordine dal tavolo, gli orari, le e-mail agli ospiti, l’happy hour, la mancia e le app collegate. Gli interruttori si salvano da soli. Il pulsante ? nel riquadro dei pagamenti con carta apre le istruzioni passo passo per configurare un account di prova Stripe.',
        marks: {
          m1: 'Dati legali per la nota di pagamento.',
          m2: 'Pagamenti con carta tramite il tuo conto Stripe.',
          m3: 'Lascia ordinare gli ospiti dal tavolo.',
          m4: 'Orari, usati per la prenotazione online.',
          m5: 'Prezzi più bassi in orari stabiliti.',
          m6: 'Le mance proposte sul conto.',
        },
      },
      menu: {
        title: 'Il menu',
        body: 'Costruisci il menu per categorie. Aggiungi un piatto con il prezzo (IVA inclusa), l’aliquota IVA, il luogo di preparazione (cucina, bar o caffè) e gli allergeni. Cerca un piatto, rinomina o rimuovi una categoria e apri «Progetta e stampa il menu» per la versione stampabile.',
        marks: {
          m1: 'Trova subito un piatto.',
          m2: 'Rinomina o rimuovi una categoria.',
          m3: 'Aggiungi un piatto: prezzo, IVA, postazione e allergeni.',
          m4: 'Il menu stampabile.',
        },
      },
      design: {
        title: 'Progetta e stampa il menu',
        body: 'Scegli il formato (A4 o una proporzione), il carattere (dodici inclusi o fino a tre tuoi), fino a cinque immagini e i testi. Ciò che non entra passa da solo a un’altra pagina. Stampalo oppure tienilo online per i tuoi ospiti.',
        marks: {
          m1: 'Fino a cinque immagini di sfondo.',
          m2: 'Il formato della carta.',
          m3: 'Il carattere: incluso o tuo.',
          m4: 'Carica fino a tre caratteri tuoi.',
        },
      },
      tables: {
        title: 'Tavoli e adesivi',
        body: 'Aggiungi i tuoi tavoli con i loro posti e assegna a ciascuno la zona di un cameriere. Stampa l’adesivo QR di ogni tavolo e attaccalo: il personale lo scansiona per aprire il tavolo, gli ospiti per vedere il menu, chiamare il cameriere e seguire il conto.',
        marks: {
          m1: 'Aggiungi un tavolo con i suoi posti.',
          m2: 'Il cameriere a cui appartiene la zona.',
          m3: 'Stampa un nuovo adesivo QR.',
          m4: 'Vai alla sala.',
        },
      },
      staff: {
        title: 'Personale',
        body: 'Aggiungi ogni persona con un nome, un ruolo (responsabile, cameriere, bar o cucina) e un PIN da 4 a 6 cifre. Non serve un account DevQuake. Un PIN apre le pagine della sala del loro ruolo, mai le impostazioni.',
        marks: {
          m1: 'Dai un nuovo PIN a qualcuno.',
          m2: 'Rimuovi una persona.',
          m3: 'Aggiungi una persona: nome, ruolo e PIN.',
          m4: 'Il ruolo decide cosa può aprire.',
        },
      },
      tablets: {
        title: 'Tablet e telefoni',
        body: 'Apri questa pagina sul tablet condiviso e scegli «Abilita questo dispositivo come tablet»; il personale accede poi con il proprio PIN. Per il telefono di un cameriere, dagli un nome, mostra il codice di abbinamento e scansionalo una volta nell’app Venue. Un tablet o un telefono perso può essere disattivato qui subito.',
        marks: {
          m1: 'Attiva qui il tablet condiviso.',
          m2: 'Abilita questo dispositivo come tablet.',
          m3: 'Abbina il telefono di un cameriere.',
          m4: 'Mostra il codice che l’app Venue scansiona.',
        },
      },
      stock: {
        title: 'Magazzino e ricette',
        body: 'Elenca ingredienti e bevande con un livello giornaliero e uno settimanale e dai ai piatti le loro ricette. Ogni ordine scala la ricetta dal magazzino e un piatto esaurito diventa da solo non disponibile. Conta le scorte e invia «Da comprare» alla tua lista della spesa.',
        marks: {
          m1: 'Trova un ingrediente.',
          m2: 'Conta, consegna o scarica le scorte.',
          m3: 'Cosa è sotto il livello.',
          m4: 'Aggiungi un ingrediente o una bevanda.',
        },
      },
      suppliers: {
        title: 'Fornitori e ordini',
        body: 'Aggiungi fornitori con gli ingredienti che consegnano. Crea un ordine (una bozza modificabile), segnalo come inviato (copia il messaggio o invialo per e-mail dal browser) e ricevilo: la ricezione aggiunge le quantità al magazzino, una sola volta.',
        marks: {
          m1: 'Torna al magazzino.',
          m2: 'Fornitori e cosa consegnano.',
          m3: 'Cerca fornitori e ordini.',
        },
      },
      floor: {
        title: 'La sala',
        body: 'Ogni tavolo a colpo d’occhio: libero, con un conto aperto o prenotato. Cerca un tavolo e toccalo per aprire o proseguire il suo conto. Le notifiche avvisano il cameriere quando gli ospiti chiamano o quando un pagamento online con carta richiede attenzione. Il menu laterale porta a tutte le pagine del personale; le richieste di prenotazione compaiono come numero. Quando un ospite lascia una mancia con la carta dopo aver pagato, un avviso verde mostra il tavolo e l’importo finché tocchi «Ho capito».',
        marks: {
          m1: 'Ospiti che chiamano adesso.',
          m2: 'Trova un tavolo.',
          m3: 'Un tavolo con conto aperto: importo e cosa resta da portare.',
          m4: 'Apri il menu laterale verso tutte le pagine del personale.',
        },
      },
      bill: {
        title: 'Il conto di un tavolo',
        body: 'Apri un conto, aggiungi ciò che è stato ordinato con la barra di ricerca (con una nota per la cucina) e spunta ciò che è stato portato. Chiudi con contanti, carta, altro o un misto. «Dividi il conto» permette agli ospiti di pagare separatamente, «Sposta a un altro tavolo» porta con sé il conto e il titolare o un responsabile può fare uno sconto o annullare una voce. Il QR mostra agli ospiti il loro conto. Quando gli ospiti pagano il conto dal telefono, questa schermata se ne accorge entro circa 10 secondi e apre la nota di pagamento con la finestra di stampa. Se la carta di un ospite viene rifiutata, qui compare un avviso con il motivo. Anche senza il tavolo aperto sullo schermo, il cameriere riceve una notifica per un pagamento o una carta rifiutata (notifiche del browser attive o l’app dei camerieri 0.6.0).',
        marks: {
          m1: 'Cerca e aggiungi ciò che è stato ordinato.',
          m2: 'Spunta una voce come portata.',
          m3: 'Incassa e chiudi il conto.',
          m4: 'Fai pagare gli ospiti separatamente.',
          m5: 'Il QR che mostra agli ospiti il loro conto.',
        },
      },
      kitchen: {
        title: 'Schermate di cucina, bar e caffè',
        body: 'Ogni postazione vede i propri ordini, i più vecchi per primi. Tocca ciò che è pronto e il cameriere lo vede pronto da portare. Con le portate attive, quelle successive aspettano finché il cameriere non le manda. Anche gli ordini accettati per ritiro e consegna compaiono qui, con 🛍️ o 🛵 e il nome dell’ospite; tocca l’ordine quando la tua postazione ha fatto la sua parte.',
        marks: {
          m1: 'Trova un tavolo o un piatto.',
          m2: 'Un ordine: toccalo quando è pronto.',
          m3: 'Segna tutta la comanda come pronta.',
        },
      },
      calls: {
        title: 'Chiamate',
        body: 'Un ospite che scansiona l’adesivo del tavolo può toccare «Chiama il cameriere». La chiamata compare qui, nel browser del cameriere e, con l’app, sul suo telefono. Niente viene inviato a cucina o bar.',
        marks: {
          m1: 'Trova una chiamata per tavolo o cameriere.',
          m2: 'Le chiamate aperte aspettano qui una risposta.',
        },
      },
      reservations: {
        title: 'Prenotazioni',
        body: 'Aggiungi una prenotazione con orario, numero di ospiti, un nome e, facoltativamente, telefono, nota e tavolo; segna gli ospiti come seduti, non venuti o annullati. Con la prenotazione online attiva, le richieste degli ospiti aspettano qui: accetta o rifiuta, e l’ospite riceve un’e-mail se ha dato un indirizzo. Un tavolo non viene mai prenotato due volte entro 90 minuti.',
        marks: {
          m1: 'Richieste online in attesa di te.',
          m2: 'Accetta una richiesta.',
          m3: 'Rifiuta una richiesta.',
          m4: 'Aggiungi una prenotazione a mano.',
        },
      },
      closing: {
        title: 'Chiusura giornaliera',
        body: 'A fine giornata vedi gli incassi per metodo di pagamento e aliquota IVA (pagamenti online con carta e mance inclusi), conta i contanti nel cassetto rispetto a quanto dovrebbero essere e chiudi la giornata. Chiudere di nuovo la corregge. I rimborsi del giorno sono elencati a parte rispetto agli articoli stornati.',
        marks: {
          m1: 'Incassi per metodo di pagamento e IVA.',
          m2: 'Il conteggio del cassetto.',
          m3: 'Scrivi i contanti contati.',
          m4: 'Chiudi la giornata.',
        },
      },
      takeaway: {
        title: 'Asporto e consegne',
        body: 'Qui rispondi agli ordini che gli ospiti inviano senza tavolo dalla pagina del locale. Se attivi il ritiro o la consegna nella schermata Asporto, anche un ospite senza tavolo può ordinare dalla pagina: indica nome e telefono (e l’indirizzo per la consegna), tu accetti (indicando tra quanti minuti sarà pronto, cosa che l’ospite vede) o rifiuti l’ordine in quella schermata, lo segni pronto e consegnato e si paga alla consegna; i suoi dati di contatto vengono eliminati dopo 30 giorni. Quando consegni un ordine da asporto o a domicilio, indica nella schermata Asporto e consegne se è stato pagato in contanti, con carta o in altro modo: l’ordine va su un conto a parte, quindi conta nelle vendite, nella chiusura giornaliera e nei rapporti e ha una nota di pagamento. Un nuovo ordine avvisa i camerieri e i responsabili di turno e il tuo browser, e i telefoni dei camerieri con la versione 0.4.1 dell’app o successiva; dalla versione 0.5.0 l’app ha anche una scheda Asporto per rispondere. Con i pagamenti con carta configurati puoi permettere agli ospiti di pagare l’asporto con carta all’ordine, o richiederlo: un ordine pagato va da solo sul suo conto alla consegna; se rifiuti un ordine pagato, il denaro viene rimborsato automaticamente (se Stripe non può, è elencato nella pagina Pagamenti online). Trovi questa schermata in Impostazioni e nel menu della sala. Con il pagamento con carta l’ordine minimo non è mai inferiore al minimo addebitabile. Un’etichetta verde mostra su ogni ordine come è stato pagato. “Pagato in altro modo” ti chiede di scrivere come. Sopra l’elenco puoi filtrare per pagamento e per data e ora; la ricerca trova anche la nota di un pagamento “in altro modo”. Se manca qualcosa o l’ordine è sbagliato, annulla un ordine accettato o pronto, oppure rimborsa uno consegnato: scrivi il motivo (l’ospite lo legge). Il pagamento con carta è rimborsato tramite Stripe (la chiave richiede Charges and Refunds: scrittura); il denaro preso al banco lo restituisci tu, e viene tolto dagli incassi del giorno. Anche l’app dei camerieri (dalla 0.7.0) e l’app del titolare per Linux (dalla 0.6.0) annullano e rimborsano. Puoi anche togliere solo alcuni piatti da un ordine: scegli quanti e scrivi perché; un piatto già pagato viene rimborsato da solo. Dalla versione 0.8.0 dell’app dei camerieri e 0.7.0 dell’app del titolare per Linux puoi togliere singoli piatti anche da lì. Ogni ordine riceve un numero: il cliente lo vede in grande sulla pagina del suo ordine, insieme allo stato del pagamento, e lo mostra al ritiro; tu lo trovi nella schermata Asporto e nella sua ricerca. Alla consegna, “Buono regalo, tessera timbri o più metodi” permette a un buono di pagare una parte o tutto, dà un timbro (e il premio come sconto) e divide il resto tra contanti, carta e altro. Un rimborso torna per la stessa via del pagamento: la parte del buono torna da sola sul buono e la schermata dice cosa restituire a mano. I timbri della tessera restano come sono quando un ordine viene rimborsato. Quando accetti un ordine, la pagina del cliente mostra anche un codice QR con numero e data: scansionalo con la fotocamera di un tablet del locale o di un telefono su cui hai effettuato l’accesso come titolare e l’ordine si apre nella schermata Asporto. Su un telefono Android con l’app dei camerieri (dalla 0.9.0), la scansione con la fotocamera apre l’ordine direttamente nell’app. Il cliente può anche lasciare un indirizzo email ordinando: riceve allora un’email con il numero dell’ordine e il link alla sua pagina. Riceve un’email anche quando l’ordine è accettato (con l’ora prevista), rifiutato o annullato, e l’indirizzo viene cancellato a ordine concluso. Quando la cucina è piena, sospendi i nuovi ordini in cima alla schermata Asporto per 30 o 60 minuti o fino a domani; la pagina del locale dice fino a quando. Se attivi “I clienti possono chiedere un orario più tardi in giornata”, il cliente sceglie un orario entro l’apertura; l’ordine lo mostra e accettandolo l’orario resta quello.',
        marks: {
          m1: 'Le impostazioni: ritiro, consegna, ordine minimo, tempo abituale, pagamento con carta.',
          m2: 'Trova e filtra gli ordini: testo, pagamento, data e ora.',
          m3: 'Alla consegna: indica come è stato pagato e va su un conto.',
          m4: 'Accetta un nuovo ordine indicando tra quanti minuti sarà pronto.',
          m5: 'Altri modi di pagare alla consegna: buono regalo, tessera timbri, più metodi.',
          m6: 'Sospendi i nuovi ordini quando la cucina è piena.',
        },
      },
      venuePage: {
        title: 'La pagina del locale',
        body: 'La pagina del tuo locale (Impostazioni, Pagina del locale; la attivi tu) è una pagina di presentazione su /v/<il tuo indirizzo> con menu e prezzi, orari, valutazione media, un pulsante per prenotare o chiamare, i tuoi contatti e i link; scegli un aspetto chiaro o scuro e un colore d’accento. In alto puoi aggiungere un’immagine di copertina. In cima può comparire un avviso (per esempio gli orari festivi). Nella schermata Pagina del locale puoi stampare il codice QR per la porta, i tavoli o i conti, oppure copiare il link. La pagina ti mostra quante volte è stata aperta (e quante dal codice QR), solo come numeri. Con pochi piatti (fino a 7) il menu è elencato sulla pagina; con di più, la pagina mostra le categorie con il numero di voci e ognuna apre una pagina propria, con il modo di tornare indietro e di passare alla categoria successiva (il campo di ricerca compare solo in una categoria con più di 7 voci). Sotto ogni piatto gli ospiti leggono la descrizione e di cosa è fatto (dalla ricetta); un piatto con la sola descrizione la mostra in corsivo con un piccolo ornamento. Un riquadro «Da sapere» elenca ciò che vale per il tuo locale (IVA, allergeni, happy hour, carta fedeltà, prenotazione, ordini al tavolo). Gli ospiti che arrivano dal codice QR di un tavolo (la pagina porta allora il tavolo) possono raccogliere un ordine tra tutte le categorie e inviarlo come un unico ordine al cameriere, chiamare il cameriere e valutare la visita. Nella schermata Pagina del locale, «Stampa la pagina e il menu» stampa prima la pagina e poi ogni categoria su un foglio a parte. Il link «Menu completo con allergeni» apre tutto il menu con ogni categoria in un riquadro proprio (descrizione, di cosa è fatto, allergeni) e un campo di ricerca che resta in alto mentre si scorre. Accanto agli orari la pagina mostra il codice QR del locale. Sotto il testo Chi siamo puoi mostrare una galleria di fino a 8 foto: aggiungile nella schermata Pagina del locale (vengono ridotte nel tuo browser), dai a ciascuna una breve didascalia e rimuovi quelle che vuoi o spostale prima o dopo; gli ospiti ne aprono una grande con un clic.',
        marks: {
          m1: 'L’immagine di copertina in cima alla pagina.',
          m2: 'La galleria foto: aggiungi, scrivi le didascalie, riordina.',
          m3: 'Quante volte è stata aperta la pagina.',
          m4: 'Il codice QR da stampare e il link da copiare.',
        },
      },
      guestMenu: {
        title: 'Il menu online',
        body: 'Chiunque abbia l’indirizzo o il codice QR può leggere il tuo menu con gli allergeni, finché lo tieni pubblico. Durante un happy hour compare il prezzo più basso con il prezzo di listino barrato. Aperta dal codice QR di un tavolo (che porta con sé il tavolo), la pagina ha anche il pulsante Chiama il cameriere, un link per prenotare (quando la prenotazione online è attiva) e un modulo per valutare la visita con le stelle e lasciare un commento; leggi le valutazioni in I pareri degli ospiti (un riquadro nella panoramica).',
      },
      sticker: {
        title: 'Cosa vedono gli ospiti al tavolo',
        body: 'Scansionando l’adesivo del tavolo compaiono il menu e un pulsante «Chiama il cameriere». Con l’ordine dal tavolo attivo nelle Impostazioni, gli ospiti possono ordinare da qui: l’ordine aspetta la conferma del cameriere. C’è anche un pulsante per prenotare un tavolo (quando la prenotazione online è attiva) e un modulo per valutare la visita con le stelle e lasciare un commento.',
        marks: {
          m1: 'Chiama il cameriere al tavolo.',
        },
      },
      guestBill: {
        title: 'Il conto degli ospiti',
        body: 'Il QR del conto mostra l’ordine, cosa deve ancora arrivare, l’IVA, le opzioni di mancia e il totale. Con il pagamento con carta attivo, gli ospiti possono pagare tutto il conto o solo la propria parte (una su più, o un importo) e lasciare una mancia dopo aver pagato. È una panoramica, non uno scontrino fiscale. L’ospite può anche spuntare le voci che ha preso e pagare esattamente quelle; mancia e sconto sono ripartiti in proporzione.',
        marks: {
          m1: 'L’ospite sceglie una mancia.',
          m2: 'Il totale da pagare.',
        },
      },
      booking: {
        title: 'Prenotazione online',
        body: 'Con la prenotazione online attiva nelle Impostazioni, gli ospiti scelgono un giorno, la dimensione del gruppo e un orario libero sulla tua pagina di prenotazione e inviano una richiesta a cui rispondi in Prenotazioni. Gruppo massimo, giorni di anticipo e preavviso si impostano nelle Impostazioni.',
      },
      hygiene: {
        title: 'Registri di igiene',
        body: 'Il titolare o un responsabile aggiunge i punti da controllare: frigoriferi, congelatori e banchi caldi con i loro limiti di temperatura, più compiti di pulizia. Il personale registra le temperature due volte al giorno e spunta le pulizie; un valore fuori limite richiede una nota su cosa è stato fatto. Registra le consegne (accetta, o rifiuta con un motivo) e stampa il registro per un’ispezione. Le registrazioni si conservano 2 anni.',
        marks: {
          m1: 'I controlli di oggi da registrare.',
          m2: 'Registra una temperatura.',
          m3: 'Registra una consegna.',
          m4: 'Aggiungi un punto da controllare.',
        },
      },
      clock: {
        title: 'Ore di lavoro',
        body: 'Il personale timbra entrata e uscita con il PIN. Ognuno vede il proprio mese; il titolare e i responsabili vedono quelli di tutti, correggono le voci ed esportano un file CSV.',
        marks: {
          m1: 'Chi è in turno adesso.',
          m2: 'Esporta le ore per le paghe.',
          m3: 'Aggiungi un turno a mano.',
          m4: 'Correggi una voce.',
        },
      },
      rota: {
        title: 'Turni',
        body: 'Pianifica i turni della settimana. Tutti vedono la settimana del team; il titolare e i responsabili aggiungono e cambiano turni e copiano la settimana scorsa su una vuota. Le ore pianificate compaiono accanto a quelle lavorate.',
        marks: {
          m1: 'Vai alla settimana precedente.',
          m2: 'Vai alla settimana successiva.',
          m3: 'Aggiungi un turno.',
          m4: 'Cambia un turno.',
        },
      },
      giftCards: {
        title: 'Carte regalo',
        body: 'Vendi una carta regalo con un importo e un codice. In cassa inserisci il codice e il suo saldo viene usato per primo; si paga solo il resto. Il denaro venduto compare nella chiusura giornaliera.',
        marks: {
          m1: 'Vendi una carta: importo e come è stata pagata.',
          m2: 'Completa la vendita.',
          m3: 'Tutte le carte vendute.',
          m4: 'Annulla una carta.',
        },
      },
      loyalty: {
        title: 'Carte fedeltà',
        body: 'Nelle Impostazioni imposta i timbri necessari, il conto minimo che ne dà uno e il premio. Crea una carta (un codice e un link per l’ospite), inserisci il codice al pagamento per dare un timbro e consegna il premio quando è piena, a scelta come sconto percentuale sul conto.',
        marks: {
          m1: 'Crea una nuova carta.',
          m2: 'Inserisci un codice per trovare una carta.',
          m3: 'Mostra i timbri e il premio.',
          m4: 'Tutte le carte.',
        },
      },
      reports: {
        title: 'Rapporti',
        body: 'Ogni mese: incassi per giorno, più venduti, conti, ciò che hai acquistato accanto a ciò che hai incassato, numeri delle carte fedeltà, pagamenti online con carta (con quote, articoli e mance inclusi) e la quota di sostegno. La pagina Pagamenti online elenca ogni pagamento online con il riferimento Stripe. Le valutazioni e i commenti degli ospiti sono in I pareri degli ospiti. Gli stessi dati sono nelle app del titolare. Ogni conto pagato nell’elenco mostra il numero della sua ricevuta di pagamento e un link «Ricevuta di pagamento» che la apre come viene stampata per l’ospite; la ricerca trova un conto anche con quel numero (con o senza il tuo prefisso). Un conto conserva i dati dell’esercente, il logo e le impostazioni delle mance del giorno del pagamento: le modifiche successive non cambiano i conti vecchi. La pagina ha tre schede. Generale mostra i ricavi di oggi, della settimana e del mese, per giorno, per settimana e degli ultimi 12 mesi. Personale e turni mostra le ore previste e lavorate, i turni e i conti chiusi di ogni persona. Ingredienti mostra cosa c’è in magazzino, cosa scarseggia, quanto vale e quanto hai investito; lì scrivi il prezzo di ogni ingrediente. Ogni scheda si può esportare in CSV e stampare. Sono mostrati anche i rimborsi, e un conto rimborsato è segnato nell’elenco, sulla nota di pagamento e nei Pagamenti online.',
        marks: {
          m1: 'Vai al mese precedente.',
          m2: 'Incassi giorno per giorno.',
          m3: 'Cosa si è venduto meglio.',
          m4: 'Ogni conto del mese.',
        },
      },
      support: {
        title: 'Sostieni DevQuake (facoltativo)',
        body: 'Puoi scegliere una quota delle tue vendite nette per sostenere DevQuake e pagarla con PayPal; è volontario e Venue funziona allo stesso modo senza. I locali che sostengono ricevono questa pagina per inviare richieste e problemi, con risposta per e-mail. È solo sul sito, non nell’app del Microsoft Store.',
      },
    },
  },
};

const es = {
  manual: {
    screens: 'Pantalla por pantalla',
    screensIntro:
      'Todas las pantallas de Venue, en el orden en que las necesitarás. Las imágenes se hicieron en la versión en inglés con datos de ejemplo; las pantallas se ven igual en tu idioma. Los números rojos de una imagen corresponden a la lista que hay debajo.',
    quick: 'Inicio rápido',
    contents: 'Contenido',
    apps: 'Las apps del propietario para Windows y Linux y las apps de los camareros para Android y iPhone usan los mismos datos que este sitio: lo que configuras aquí aparece allí.',
    groups: {
      setup: 'Configurar tu local',
      floor: 'Dirigir la sala',
      guests: 'Lo que ven tus clientes',
      team: 'Higiene y tu equipo',
      sell: 'Tarjetas, informes y apoyo',
    },
    sections: {
      overview: {
        title: 'El resumen',
        body: 'Aquí empiezas tras iniciar sesión: las áreas principales (Carta, Personal, Tabletas, Ajustes), cada una con un número. La barra superior lleva a la sala, la cocina, las reservas, los informes y el resto. Las páginas de ajustes son solo tuyas; el personal solo ve las páginas de la sala.',
        marks: {
          m1: 'Tu carta: categorías y platos.',
          m2: 'Tu equipo y sus PIN.',
          m3: 'Activa tabletas y empareja teléfonos.',
          m4: 'País, moneda y tipos de IVA.',
        },
      },
      settings: {
        title: 'Ajustes',
        body: 'Recorre la página de arriba abajo: los datos impresos en el justificante de pago (razón social, dirección, número fiscal; no es un ticket fiscal), tu logotipo, las tarjetas de fidelidad, el pago con tarjeta en la mesa con tu propia cuenta de Stripe, el apoyo opcional a DevQuake, pedir desde la mesa, el horario, los correos a los clientes, la happy hour, la propina y las apps conectadas. Los interruptores se guardan solos. El botón ? del cuadro de pagos con tarjeta abre instrucciones paso a paso para configurar una cuenta de prueba de Stripe.',
        marks: {
          m1: 'Datos legales del justificante de pago.',
          m2: 'Pagos con tarjeta con tu propia cuenta de Stripe.',
          m3: 'Deja que los clientes pidan desde la mesa.',
          m4: 'Horario, usado para la reserva online.',
          m5: 'Precios más bajos en horas fijas.',
          m6: 'Las propinas ofrecidas en la cuenta.',
        },
      },
      menu: {
        title: 'La carta',
        body: 'Construye la carta por categorías. Añade un plato con su precio (IVA incluido), el tipo de IVA, dónde se prepara (cocina, barra o café) y sus alérgenos. Busca un plato, renombra o elimina una categoría y abre «Diseñar e imprimir la carta» para la versión imprimible.',
        marks: {
          m1: 'Encuentra un plato rápido.',
          m2: 'Renombra o elimina una categoría.',
          m3: 'Añade un plato: precio, IVA, puesto y alérgenos.',
          m4: 'La carta imprimible.',
        },
      },
      design: {
        title: 'Diseñar e imprimir la carta',
        body: 'Elige el formato (A4 o una proporción), la tipografía (doce incluidas o hasta tres propias), hasta cinco imágenes y tus textos. Lo que no cabe pasa solo a otra página. Imprímela o mantenla en línea para tus clientes.',
        marks: {
          m1: 'Hasta cinco imágenes de fondo.',
          m2: 'El formato del papel.',
          m3: 'La tipografía: incluida o propia.',
          m4: 'Sube hasta tres tipografías propias.',
        },
      },
      tables: {
        title: 'Mesas y pegatinas',
        body: 'Añade tus mesas con sus plazas y da a cada una la zona de un camarero. Imprime la pegatina QR de cada mesa y pégala: el personal la escanea para abrir la mesa, los clientes para ver la carta, llamar al camarero y seguir su cuenta.',
        marks: {
          m1: 'Añade una mesa con sus plazas.',
          m2: 'El camarero al que pertenece la zona.',
          m3: 'Imprime una nueva pegatina QR.',
          m4: 'Ve a la sala.',
        },
      },
      staff: {
        title: 'Personal',
        body: 'Añade a cada persona con un nombre, un rol (encargado, camarero, barra o cocina) y un PIN de 4 a 6 dígitos. No necesitan cuenta de DevQuake. Un PIN abre las páginas de la sala de su rol, nunca los ajustes.',
        marks: {
          m1: 'Da un PIN nuevo a alguien.',
          m2: 'Elimina a una persona.',
          m3: 'Añade a una persona: nombre, rol y PIN.',
          m4: 'El rol decide qué puede abrir.',
        },
      },
      tablets: {
        title: 'Tabletas y teléfonos',
        body: 'Abre esta página en la tableta compartida y elige «Activar este dispositivo como tableta»; el personal entra después con su PIN. Para el teléfono de un camarero, dale un nombre, muestra el código de emparejamiento y escanéalo una vez en la app Venue. Una tableta o un teléfono perdido se puede desactivar aquí al instante.',
        marks: {
          m1: 'Activa aquí la tableta compartida.',
          m2: 'Activa este dispositivo como tableta.',
          m3: 'Empareja el teléfono de un camarero.',
          m4: 'Muestra el código que escanea la app Venue.',
        },
      },
      stock: {
        title: 'Existencias y recetas',
        body: 'Anota ingredientes y bebidas con un nivel diario y uno semanal y da a los platos sus recetas. Cada pedido descuenta su receta de las existencias y un plato que se agotó queda no disponible por sí solo. Cuenta las existencias y envía «Qué comprar» a tu lista de la compra.',
        marks: {
          m1: 'Encuentra un ingrediente.',
          m2: 'Cuenta, entrega o da de baja existencias.',
          m3: 'Lo que está bajo su nivel.',
          m4: 'Añade un ingrediente o una bebida.',
        },
      },
      suppliers: {
        title: 'Proveedores y pedidos',
        body: 'Añade proveedores con los ingredientes que entrega cada uno. Haz un pedido (un borrador editable), márcalo como enviado (copia el mensaje o envíalo por correo desde el navegador) y recíbelo: la recepción suma las cantidades a tus existencias, una sola vez.',
        marks: {
          m1: 'Volver a las existencias.',
          m2: 'Proveedores y lo que entregan.',
          m3: 'Busca proveedores y pedidos.',
        },
      },
      floor: {
        title: 'La sala',
        body: 'Cada mesa de un vistazo: libre, con cuenta abierta o reservada. Busca una mesa y tócala para abrir o continuar su cuenta. Las notificaciones avisan al camarero cuando los clientes llaman o cuando un pago online con tarjeta necesita atención. El menú lateral lleva a todas las páginas del personal; las solicitudes de reserva aparecen como un número. Cuando un cliente deja una propina con tarjeta tras pagar, un aviso verde muestra la mesa y el importe hasta que toques «Entendido».',
        marks: {
          m1: 'Clientes que llaman ahora.',
          m2: 'Encuentra una mesa.',
          m3: 'Una mesa con cuenta abierta: el importe y lo que falta por servir.',
          m4: 'Abre el menú lateral a todas las páginas del personal.',
        },
      },
      bill: {
        title: 'La cuenta de una mesa',
        body: 'Abre una cuenta, añade lo pedido con la barra de búsqueda (con una nota para la cocina) y marca lo que se ha servido. Cierra con efectivo, tarjeta, otro o una mezcla. «Dividir la cuenta» deja que los clientes paguen por separado, «Mover a otra mesa» lleva la cuenta consigo y el propietario o un encargado puede dar un descuento o anular una línea. El QR muestra a los clientes su cuenta. Cuando los clientes pagan la cuenta desde el teléfono, esta pantalla lo detecta en unos 10 segundos y abre el comprobante de pago con la ventana de impresión. Si se rechaza la tarjeta de un cliente, aquí aparece un aviso con el motivo. Aunque la mesa no esté abierta en la pantalla, el camarero recibe un aviso de un pago o de una tarjeta rechazada (notificaciones del navegador activadas o la app de camareros 0.6.0).',
        marks: {
          m1: 'Busca y añade lo pedido.',
          m2: 'Marca una línea como servida.',
          m3: 'Cobra y cierra la cuenta.',
          m4: 'Deja que los clientes paguen por separado.',
          m5: 'El QR que muestra a los clientes su cuenta.',
        },
      },
      kitchen: {
        title: 'Pantallas de cocina, barra y café',
        body: 'Cada puesto ve sus pedidos, los más antiguos primero. Toca lo que está hecho y el camarero lo ve listo para servir. Con los pases activados, los siguientes esperan hasta que el camarero los envía. Los pedidos aceptados para recoger y a domicilio aparecen aquí también, con 🛍️ o 🛵 y el nombre del cliente; toca el pedido cuando tu puesto haya hecho su parte.',
        marks: {
          m1: 'Encuentra una mesa o un plato.',
          m2: 'Un pedido: tócalo cuando esté hecho.',
          m3: 'Marca toda la comanda como lista.',
        },
      },
      calls: {
        title: 'Llamadas',
        body: 'Un cliente que escanea la pegatina de la mesa puede tocar «Llamar al camarero». La llamada aparece aquí, en el navegador del camarero y, con la app, en su teléfono. No se envía nada a la cocina ni a la barra.',
        marks: {
          m1: 'Encuentra una llamada por mesa o camarero.',
          m2: 'Las llamadas abiertas esperan aquí hasta ser atendidas.',
        },
      },
      reservations: {
        title: 'Reservas',
        body: 'Añade una reserva con la hora, el número de personas, un nombre y, si quieres, teléfono, nota y mesa; marca a los clientes como sentados, no vino o cancelado. Con la reserva online activada, las solicitudes de los clientes esperan aquí: acepta o rechaza, y el cliente recibe un correo si dio una dirección. Una mesa nunca se reserva dos veces en 90 minutos.',
        marks: {
          m1: 'Solicitudes online que te esperan.',
          m2: 'Acepta una solicitud.',
          m3: 'Rechaza una solicitud.',
          m4: 'Añade una reserva a mano.',
        },
      },
      closing: {
        title: 'Cierre diario',
        body: 'Al final del día ves lo ingresado por método de pago y tipo de IVA (pagos online con tarjeta y propinas incluidos), cuentas el efectivo del cajón frente a lo que debería haber y cierras el día. Cerrar de nuevo lo corrige. Los reembolsos del día se muestran aparte de los artículos anulados.',
        marks: {
          m1: 'Ingresos por método de pago e IVA.',
          m2: 'El recuento del cajón.',
          m3: 'Escribe el efectivo contado.',
          m4: 'Cierra el día.',
        },
      },
      takeaway: {
        title: 'Para llevar y a domicilio',
        body: 'Aquí respondes a los pedidos que los clientes envían sin mesa desde la página del local. Si activas recoger o a domicilio en la pantalla Para llevar, un cliente sin mesa también puede pedir desde la página: indica nombre y teléfono (y la dirección si es a domicilio), tú aceptas (indicando en cuántos minutos estará listo, lo que ve el cliente) o rechazas el pedido en esa pantalla, lo marcas listo y entregado y se paga en la entrega; su contacto se borra a los 30 días. Cuando entregues un pedido para recoger o a domicilio, indica en la pantalla de pedidos para llevar si se pagó en efectivo, con tarjeta o de otra forma: el pedido pasa a una cuenta propia, así que cuenta en las ventas, el cierre del día y los informes y tiene justificante de pago. Un pedido nuevo avisa a los camareros y encargados de turno y a tu navegador, y a los móviles de los camareros con la versión 0.4.1 de la aplicación o posterior; desde la versión 0.5.0 la aplicación tiene además una pestaña Para llevar para responderlos. Con los pagos con tarjeta configurados puedes dejar que los clientes paguen un pedido para llevar con tarjeta al pedir, o exigirlo: un pedido pagado pasa solo a su cuenta al entregarlo; si rechazas un pedido pagado, el dinero se reembolsa automáticamente (si Stripe no puede, aparece en la página Pagos en línea). Encontrarás esta pantalla en Ajustes y en el menú de la sala. Con pago con tarjeta el pedido mínimo nunca es inferior al cargo mínimo de tarjeta. Una etiqueta verde muestra en cada pedido cómo se pagó. “Pagado de otra forma” te pide escribir cómo. Encima de la lista puedes filtrar por pago y por fecha y hora; la búsqueda también encuentra la nota de un pago “de otra forma”. Si falta algo o el pedido salió mal, cancela un pedido aceptado o listo, o reembolsa uno entregado: escribe por qué (el cliente lo lee). El pago con tarjeta se reembolsa por Stripe (la clave necesita Charges and Refunds: escritura); el dinero cobrado en el mostrador lo devuelves tú, y se resta de la caja del día. La app de camareros (desde la 0.7.0) y la app del dueño para Linux (desde la 0.6.0) también cancelan y reembolsan. También puedes quitar solo algunos platos de un pedido: elige cuántos y escribe por qué; un plato ya pagado se reembolsa por separado. Desde la versión 0.8.0 de la app de camareros y la 0.7.0 de la app del dueño para Linux, también puedes quitar platos desde allí. Cada pedido recibe un número: el cliente lo ve en grande en la página de su pedido, junto con si está pagado, y lo enseña al recogerlo; tú lo encuentras en la pantalla Para llevar y en su buscador. Al entregarlo, “Tarjeta regalo, tarjeta de sellos o varios métodos” permite que una tarjeta regalo pague una parte o todo, da un sello (y el premio como descuento) y reparte el resto entre efectivo, tarjeta y otro método. Un reembolso vuelve por donde se pagó: la parte de la tarjeta regalo vuelve sola a la tarjeta y la pantalla dice qué devolver a mano. Los sellos de la tarjeta se quedan como están cuando se reembolsa un pedido. Cuando aceptas un pedido, la página del cliente muestra además un código QR con el número y la fecha: escanéalo con la cámara de una tableta del local o de un teléfono con tu sesión de dueño y el pedido se abre en la pantalla Para llevar. En un móvil Android con la app de camareros (desde la 0.9.0), escanear con la cámara abre el pedido directamente en la app. El cliente también puede dejar un correo al pedir: recibe entonces un mensaje con el número de pedido y un enlace a su página. También recibe un correo cuando el pedido se acepta (con la hora prevista), se rechaza o se cancela, y la dirección se borra al terminar el pedido. Cuando la cocina está a tope, pausa los pedidos nuevos arriba en la pantalla Para llevar durante 30 o 60 minutos o hasta mañana; la página del local dice hasta cuándo. Si activas «Los clientes pueden pedir una hora más tarde en el día», el cliente elige una hora dentro de tu horario; el pedido la muestra y al aceptarlo se mantiene.',
        marks: {
          m1: 'Los ajustes: recoger, a domicilio, pedido mínimo, tiempo habitual, pago con tarjeta.',
          m2: 'Busca y filtra pedidos: texto, pago, fecha y hora.',
          m3: 'Al entregar: indica cómo se pagó y pasa a una cuenta.',
          m4: 'Acepta un pedido nuevo diciendo en cuántos minutos estará listo.',
          m5: 'Más formas de pagar al entregar: tarjeta regalo, tarjeta de sellos, varios métodos.',
          m6: 'Pausa los pedidos nuevos cuando la cocina está a tope.',
        },
      },
      venuePage: {
        title: 'La página de tu local',
        body: 'La página de tu local (Ajustes, Página del local; la activas tú) es una página de presentación en /v/<tu dirección> con la carta y los precios, el horario, la valoración media, un botón para reservar o llamar, tus datos de contacto y enlaces; elige un aspecto claro u oscuro y un color de acento. Arriba puedes añadir una imagen de portada. Arriba puede mostrarse un aviso (por ejemplo, el horario de festivos). En la pantalla Página del local puedes imprimir su código QR para la puerta, las mesas o las cuentas, o copiar el enlace. La página te muestra cuántas veces se abrió (y cuántas desde el código QR), solo como números. Con pocos platos (hasta 7) la carta aparece en la propia página; con más, la página muestra las categorías con su número de platos y cada una abre su propia página, con camino de vuelta y a la categoría siguiente (el campo de búsqueda solo aparece en una categoría con más de 7 platos). Bajo cada plato los clientes leen su descripción y de qué está hecho (según su receta); un plato con solo descripción la muestra en cursiva con un pequeño adorno. Un recuadro «Conviene saber» enumera lo que vale para tu local (IVA, alérgenos, hora feliz, tarjeta de fidelidad, reserva, pedidos en la mesa). Los clientes que llegan desde el código QR de una mesa (la página lleva entonces la mesa) pueden reunir un pedido de todas las categorías y enviarlo como un solo pedido al camarero, llamar al camarero y valorar la visita. En la pantalla Página del local, «Imprimir la página y la carta» imprime primero la página y luego cada categoría en una hoja aparte. El enlace «Carta completa con alérgenos» abre toda la carta con cada categoría en su propio recuadro (descripción, de qué está hecho, alérgenos) y un campo de búsqueda que se queda arriba al desplazarse. Junto al horario la página muestra el código QR del local. Bajo el texto Sobre nosotros puedes mostrar una galería de hasta 8 fotos: añádelas en la pantalla Página del local (se reducen en tu navegador), pon a cada una un pie breve y quita las que quieras o muévelas antes o después; los clientes abren una grande con un clic.',
        marks: {
          m1: 'La imagen de portada en la parte superior.',
          m2: 'La galería de fotos: añadir, poner pie y reordenar.',
          m3: 'Cuántas veces se abrió la página.',
          m4: 'El código QR para imprimir y el enlace para copiar.',
        },
      },
      guestMenu: {
        title: 'La carta online',
        body: 'Cualquiera con la dirección o el código QR puede leer tu carta con sus alérgenos, mientras la mantengas pública. Durante una happy hour aparece el precio más bajo con el precio de lista tachado. Abierta desde el código QR de una mesa (que lleva la mesa), la página también tiene el botón Llamar al camarero, un enlace para reservar (cuando la reserva online está activa) y un formulario para valorar la visita con estrellas y dejar un comentario; lees las valoraciones en Opiniones de los clientes (un recuadro en el resumen).',
      },
      sticker: {
        title: 'Lo que ven los clientes en la mesa',
        body: 'Al escanear la pegatina de la mesa aparecen la carta y un botón «Llamar al camarero». Con pedir desde la mesa activado en Ajustes, los clientes pueden pedir desde aquí: el pedido espera la confirmación del camarero. También tiene un botón para reservar una mesa (cuando la reserva en línea está activada) y un formulario para valorar la visita con estrellas y dejar un comentario.',
        marks: {
          m1: 'Llama al camarero a la mesa.',
        },
      },
      guestBill: {
        title: 'La cuenta de los clientes',
        body: 'El QR de la cuenta muestra el pedido, lo que aún viene, el IVA, las opciones de propina y el total. Con el pago con tarjeta activado, los clientes pueden pagar toda la cuenta o solo su parte (una de varias, o un importe) y dejar propina después de pagar. Es un resumen, no un ticket fiscal. El cliente también puede marcar lo que tomó y pagar exactamente eso; la propina y el descuento se reparten en proporción.',
        marks: {
          m1: 'El cliente elige una propina.',
          m2: 'El total a pagar.',
        },
      },
      booking: {
        title: 'Reserva online',
        body: 'Con la reserva online activada en Ajustes, los clientes eligen un día, el tamaño del grupo y una hora libre en tu página de reservas y envían una solicitud que respondes en Reservas. El grupo máximo, los días de antelación y el aviso previo se fijan en Ajustes.',
      },
      hygiene: {
        title: 'Registros de higiene',
        body: 'El propietario o un encargado añade los puntos a controlar: neveras, congeladores y mantenedores calientes con sus límites de temperatura, y tareas de limpieza. El personal registra las temperaturas dos veces al día y marca la limpieza; un valor fuera de rango requiere una nota de lo que se hizo. Registra las entregas (acepta, o rechaza con un motivo) e imprime el registro para una inspección. Los registros se guardan 2 años.',
        marks: {
          m1: 'Los controles de hoy por registrar.',
          m2: 'Registra una temperatura.',
          m3: 'Registra una entrega.',
          m4: 'Añade un punto de control.',
        },
      },
      clock: {
        title: 'Horas de trabajo',
        body: 'El personal ficha entrada y salida con su PIN. Cada persona ve su propio mes; el propietario y los encargados ven el de todos, corrigen entradas y exportan un archivo CSV.',
        marks: {
          m1: 'Quién está de turno ahora.',
          m2: 'Exporta las horas para la nómina.',
          m3: 'Añade un turno a mano.',
          m4: 'Corrige una entrada.',
        },
      },
      rota: {
        title: 'Turnos',
        body: 'Planifica los turnos de la semana. Todos ven la semana del equipo; el propietario y los encargados añaden y cambian turnos y copian la semana pasada a una vacía. Las horas planificadas aparecen junto a las trabajadas.',
        marks: {
          m1: 'Ve a la semana anterior.',
          m2: 'Ve a la semana siguiente.',
          m3: 'Añade un turno.',
          m4: 'Cambia un turno.',
        },
      },
      giftCards: {
        title: 'Tarjetas regalo',
        body: 'Vende una tarjeta regalo con un importe y un código. En caja introduce el código y su saldo se usa primero; solo se paga el resto. El dinero vendido aparece en el cierre diario.',
        marks: {
          m1: 'Vende una tarjeta: importe y cómo se pagó.',
          m2: 'Completa la venta.',
          m3: 'Todas las tarjetas vendidas.',
          m4: 'Anula una tarjeta.',
        },
      },
      loyalty: {
        title: 'Tarjetas de fidelidad',
        body: 'En Ajustes fija los sellos necesarios, la cuenta mínima que da uno y la recompensa. Crea una tarjeta (un código y un enlace para el cliente), introduce su código al pagar para dar un sello y entrega la recompensa cuando esté llena, si quieres como descuento porcentual en la cuenta.',
        marks: {
          m1: 'Crea una tarjeta nueva.',
          m2: 'Introduce un código para buscar una tarjeta.',
          m3: 'Muestra sus sellos y la recompensa.',
          m4: 'Todas las tarjetas.',
        },
      },
      reports: {
        title: 'Informes',
        body: 'Cada mes: ingresos por día, lo más vendido, cuentas, lo que compraste junto a lo que ingresaste, cifras de las tarjetas de fidelidad, pagos online con tarjeta (con las partes, artículos y propinas incluidos) y la parte de apoyo. La página Pagos online lista cada pago online con la referencia de Stripe. Las valoraciones y comentarios de los clientes están en Opiniones de los clientes. Las mismas cifras están en las apps del propietario. Cada cuenta pagada de la lista muestra el número de su comprobante de pago y un enlace «Comprobante de pago» que lo abre tal como se imprime para el cliente; la búsqueda encuentra una cuenta también por ese número (con o sin tu prefijo). Una cuenta conserva los datos del local, el logo y los ajustes de propina del día en que se pagó, así que cambiarlos después no modifica las cuentas antiguas. La página tiene tres pestañas. General muestra los ingresos de hoy, de esta semana y de este mes, por día, por semana y de los últimos 12 meses. Personal y turnos muestra las horas previstas y trabajadas, los turnos y las cuentas cerradas de cada persona. Ingredientes muestra lo que hay en el almacén, lo que escasea, cuánto vale y cuánto has invertido; ahí escribes el precio de cada ingrediente. Cada pestaña se puede exportar a CSV e imprimir. También se muestran los reembolsos, y una cuenta reembolsada aparece marcada en la lista, en la nota de pago y en Pagos en línea.',
        marks: {
          m1: 'Ve al mes anterior.',
          m2: 'Ingresos día a día.',
          m3: 'Lo que mejor se vendió.',
          m4: 'Cada cuenta del mes.',
        },
      },
      support: {
        title: 'Apoya a DevQuake (opcional)',
        body: 'Puedes elegir una parte de tus ventas netas para apoyar a DevQuake y pagarla con PayPal; es voluntario y Venue funciona igual sin ella. Los locales que apoyan reciben esta página para enviar solicitudes y problemas, con respuesta por correo. Solo está en el sitio web, no en la app de Microsoft Store.',
      },
    },
  },
};

export const manualTexts = defineMessages(en, { de, ro, hu, it, es });
