import { defineMessages } from './define';

/** Which page shows which tips (tips.<key>), matched by the address (PageTips, @devquake/ui). */
export const TIPS_PAGES: Record<string, string> = {
  '/': 'home',
  '/settings': 'settings',
  '/menu': 'menu',
  '/staff': 'staff',
  '/tablets': 'tablets',
  '/m/:slug': 'publicMenu',
  '/help': 'help',
  '/about': 'about',
  '/floor': 'floor',
  '/tablet': 'floor',
  '/tables': 'tables',
  '/reports': 'reports',
  '/reports/staff': 'reportsStaff',
  '/reports/stock': 'reportsStock',
  '/online-payments': 'onlinePayments',
  '/feedback': 'feedback',
  '/landing': 'landing',
  '/v/:slug': 'venuePage',
  '/v/:slug/c/:id': 'venuePage',
  '/v/:slug/menu': 'venuePage',
  '/landing/print': 'landing',
  '/support': 'vip',
  '/closing': 'closing',
  '/reservations': 'reservations',
  '/hygiene': 'hygiene',
  '/hygiene/print': 'hygienePrint',
  '/t/:code': 'table',
  '/b/:code': 'guestBill',
  '/menu/design': 'menuDesign',
  '/menu/print': 'menuPrint',
  '/station/:station': 'station',
  '/calls': 'calls',
  '/stock': 'stock',
  '/suppliers': 'suppliers',
  '/clock': 'clock',
  '/rota': 'rota',
  '/gift-cards': 'gift',
  '/loyalty': 'loyalty',
  '/l/:slug/:code': 'loyaltyCard',
  '/receipt/:id': 'receipt',
  '/book/:slug': 'book',
  '/r/:code': 'bookingStatus',
  '/takeaway': 'takeaway',
  '/o/:code': 'takeawayStatus',
};

/** How-to tips for each page: how to see the details, how to add, how to change. */
export const tips = defineMessages(
  {
    tips: {
      home: {
        see: 'Your venue at a glance: the menu, staff, tablets and settings.',
        create: 'The first time, set up your venue here.',
        edit: 'Open a section to change it.',
      },
      settings: {
        see: 'The venue’s name, country, currency and VAT rates.',
        create: 'Add a VAT rate to the list, separated by a comma.',
        edit: 'Change any field and save; switch the public menu on or off; set the tips on the bill.',
      },
      menu: {
        see: 'Your categories with their items, prices and allergens.',
        create: 'Add a category at the bottom, then a new item.',
        edit: 'Click an item to change it or mark it sold out.',
      },
      staff: {
        see: 'Your staff with their roles and whether a PIN is set.',
        create: 'Add a staff member with a role and a PIN.',
        edit: 'Give someone a new PIN, or remove them.',
      },
      tablets: {
        see: 'The devices enabled as tablets and when they were last used.',
        create: 'Open this page on the tablet itself and enable it.',
        edit: 'Disable a lost or replaced tablet at once.',
      },
      publicMenu: {
        see: 'The menu as your guests see it.',
        create: 'Items are added by the owner in the menu editor.',
        edit: 'Ask the staff about allergens and today’s offers.',
      },
      help: {
        see: 'How the app works, step by step.',
        create: 'Start by setting up your venue on the overview.',
        edit: 'Come back here whenever something is unclear.',
      },
      about: {
        see: 'What this app is for.',
        create: 'Open the overview to start.',
        edit: 'Your venue’s data is deleted with your account.',
      },
      floor: {
        see: 'Every table: free, or its bill with what is still to bring.',
        create: 'Tap a table to open a bill or add to the order.',
        edit: 'Find a table with the search bar; switch user on a tablet.',
      },
      tables: {
        see: 'Your tables with their QR stickers.',
        create: 'Add a table, then print the stickers.',
        edit: 'Rename a table, make a new sticker or remove it.',
      },
      closing: {
        see: 'The day’s takings by payment and VAT rate, and the cash drawer against what it should hold.',
        create: 'Count the cash, type it in and close the day.',
        edit: 'Pick another day to look back, or close a day again to correct it.',
      },
      hygiene: {
        see: 'The day’s temperature checks, cleaning tasks and deliveries, and what is still due.',
        create: 'Type the temperature and record it; tick off cleaning; record a delivery.',
        edit: 'Owners and managers add or remove check points and print the log for an inspector.',
      },
      hygienePrint: {
        see: 'Every check between two days, with the value, the result, the corrective action and who.',
        create: 'Nothing to add here: records are made on the Hygiene page.',
        edit: 'Change the two days and press Show, then Print.',
      },
      reservations: {
        see: 'The day’s bookings by time, with the party size and the table.',
        create: 'Fill in the time, the number of guests and a name, then book.',
        edit: 'Mark guests as seated, not come or cancelled, or change a booking.',
      },
      reportsStaff: {
        see: 'Each person’s planned and worked hours and the bills they closed in the month.',
        create: 'Export the month as a CSV file or print it with the buttons at the top.',
        edit: 'Correct shifts on the Hours screen and plan them on the Rota.',
      },
      reportsStock: {
        see: 'What is in stock, whether it is enough, what it is worth and what you bought.',
        create: 'Type the price of a kilogram, litre or piece next to an ingredient and save.',
        edit: 'Change a price any time; export or print the month with the buttons at the top.',
      },
      reports: {
        see: 'Sales, VAT, tips and payments for a month, by day.',
        create: 'Sales add up as bills are finalised.',
        edit: 'Go to another month or search the bills.',
      },
      onlinePayments: {
        see: 'Each online card payment with its time, table and amount.',
        create: 'Payments arrive by themselves when guests pay by card.',
        edit: 'Search by table, kind or Stripe reference.',
      },
      feedback: {
        see: "The average rating and every comment guests sent from the table's menu page.",
        create: 'Guests send feedback by scanning the QR code on their table.',
        edit: 'Search the comments or pick a number of stars.',
      },
      landing: {
        see: 'Switch your venue page on, then open it with the link under the switch.',
        create:
          'Pick light or dark, an accent colour, and write a tagline and a few words about you.',
        edit: 'Add up to 8 links with a label and an icon, and your contact details for the footer.',
      },
      venuePage: {
        see: 'The menu, opening hours and rating of this venue.',
        create: 'Book a table or call the venue with the big button.',
        edit: 'The links at the bottom lead to the venue’s other pages.',
      },
      vip: {
        see: 'What you sent is listed in your DevQuake account’s feedback; you are told when it is resolved.',
        create: 'Choose what it is about, write a subject and a few sentences, then send.',
        edit: 'Only VIP venues see the form; the others see how to become one.',
      },
      table: {
        see: 'The table’s order: brought and still to bring, with the totals.',
        create: 'Search the menu to add items, with a note for the kitchen.',
        edit: 'Tick off what was brought; finalise when the guests pay.',
      },
      guestBill: {
        see: 'Your order, what is still coming, the VAT and the total.',
        create: 'Choose a tip if you like.',
        edit: 'It refreshes by itself until the bill is paid.',
      },
      menuDesign: {
        see: 'The menu page as it will print, with your pictures and texts.',
        create: 'Add up to 5 pictures, drag them into place and size them.',
        edit: 'Change the font, colours, panel and columns, then save.',
      },
      menuPrint: {
        see: 'Your menu in its design, ready for A4.',
        create: 'Print it from here; the background repeats on each page.',
        edit: 'Change the design or the items, and print again.',
      },
      station: {
        see: 'What is still to make here, one ticket per table, oldest first.',
        create: 'New orders appear by themselves within seconds.',
        edit: 'Tap a line or “All ready” when it is made.',
      },
      calls: {
        see: 'The calls of the last 30 days, newest first.',
        create: 'Guests call from the sticker on their table.',
        edit: 'Find a table or a waiter with the search bar.',
      },
      stock: {
        see: 'Every ingredient with what is on hand and its daily and weekly level.',
        create: 'Add an ingredient below; give items a recipe in the menu editor.',
        edit: 'Note deliveries and waste, count daily or weekly, send what to buy to Shopping.',
      },
      suppliers: {
        see: 'The suppliers you buy from, what each delivers, and the orders made, sent and received.',
        create:
          'Add a supplier and tick what it delivers; “New order” makes a draft from what is below the stock level.',
        edit: 'Change the quantities, “Copy the message” or write an email, “Mark as sent”; when it arrives, “The delivery arrived” puts it on the stock.',
      },
      clock: {
        see: 'The shift you are on, who is on shift now, and the hours of the month.',
        create: 'Tap “Clock in” when your shift starts and “Clock out” when it ends.',
        edit: 'Managers: use “Change” on a shift to fix the times, “Add a shift” for a forgotten one, and the CSV export for payroll.',
      },
      rota: {
        see: "The team's planned shifts for the week; yours are highlighted.",
        create: 'Managers: “Add a shift” on a day, choose the person and the times.',
        edit: "Change or delete a shift, or copy last week's rota onto an empty week.",
      },
      gift: {
        see: 'Sell gift cards and, as a manager, see every card with what is left on it.',
        create:
          'Enter the amount and how it was paid, then “Sell”; the code appears for the guest.',
        edit: 'At the till, type the code under “Finish bill” and tap “Check”; managers can cancel a card in the list.',
      },
      receipt: {
        see: 'The bill to print for the guest: venue, time, items with and without VAT, tip and the total.',
        create: 'Nothing to add here: the serial number is given when the bill is paid.',
        edit: 'Fill in the company details in Settings; then press the printer icon.',
      },
      loyalty: {
        see: 'Make a card for a guest and look up a card by its code; managers see every card.',
        create: 'Tap “Make a new card” and hand the code to the guest.',
        edit: 'At the till, type the code under “Finish bill”; when a card is full, press “Reward given”.',
      },
      loyaltyCard: {
        see: 'Your stamp card: the stamps you have and what the reward is.',
        create: 'Nothing to add: ask for a stamp when you pay and give the code at the till.',
        edit: 'Keep this page or the code; show it at the till when the card is full.',
      },
      book: {
        see: 'Book a table: a request the venue confirms.',
        create: 'Pick the day, time and number of guests, then your name and a phone number.',
        edit: "After sending, keep the page you land on: it shows the venue's answer.",
      },
      takeaway: {
        see: 'Each order shows the guest, the phone, what was ordered and its state; the search bar finds one by name, phone or dish.',
        create:
          'Guests send orders from your venue page when you switch pickup or delivery on here (owners only).',
        edit: 'Accept or refuse a waiting order, then mark it ready and handed over. Saying how it was paid puts it on a bill.',
      },
      takeawayStatus: {
        see: 'This page shows the state of your order and updates by itself.',
        create: 'Order again from the venue page.',
        edit: 'Call the venue if something is wrong.',
      },
      bookingStatus: {
        see: "Your booking and the venue's answer.",
        create: 'The venue confirms or declines your request here.',
        edit: 'You can cancel while the booking is still to come.',
      },
    },
  },
  {
    de: {
      tips: {
        home: {
          see: 'Dein Lokal auf einen Blick: Karte, Personal, Tablets und Einstellungen.',
          create: 'Beim ersten Mal richtest du hier dein Lokal ein.',
          edit: 'Öffne einen Bereich, um ihn zu ändern.',
        },
        settings: {
          see: 'Name, Land, Währung und Mehrwertsteuersätze des Lokals.',
          create: 'Füge einen Mehrwertsteuersatz mit Komma getrennt hinzu.',
          edit: 'Ändere ein Feld und speichere; schalte die öffentliche Karte ein oder aus; lege das Trinkgeld fest.',
        },
        menu: {
          see: 'Deine Kategorien mit Einträgen, Preisen und Allergenen.',
          create: 'Füge unten eine Kategorie hinzu, dann einen neuen Eintrag.',
          edit: 'Klicke auf einen Eintrag, um ihn zu ändern oder als ausverkauft zu markieren.',
        },
        staff: {
          see: 'Dein Personal mit Rollen und ob eine PIN gesetzt ist.',
          create: 'Füge eine Person mit Rolle und PIN hinzu.',
          edit: 'Gib jemandem eine neue PIN oder entferne die Person.',
        },
        tablets: {
          see: 'Die als Tablet freigeschalteten Geräte und wann sie zuletzt genutzt wurden.',
          create: 'Öffne diese Seite auf dem Tablet selbst und schalte es frei.',
          edit: 'Sperre ein verlorenes oder ersetztes Tablet sofort.',
        },
        publicMenu: {
          see: 'Die Karte, wie deine Gäste sie sehen.',
          create: 'Einträge fügt der Inhaber im Karten-Editor hinzu.',
          edit: 'Frag das Personal nach Allergenen und Tagesangeboten.',
        },
        help: {
          see: 'Wie die App funktioniert, Schritt für Schritt.',
          create: 'Beginne damit, dein Lokal in der Übersicht einzurichten.',
          edit: 'Komm hierher zurück, wenn etwas unklar ist.',
        },
        about: {
          see: 'Wofür diese App da ist.',
          create: 'Öffne die Übersicht, um zu beginnen.',
          edit: 'Die Daten deines Lokals werden mit deinem Konto gelöscht.',
        },
        floor: {
          see: 'Jeder Tisch: frei oder seine Rechnung mit dem, was noch zu bringen ist.',
          create: 'Tippe auf einen Tisch, um eine Rechnung zu öffnen oder zu bestellen.',
          edit: 'Finde einen Tisch mit der Suche; wechsle am Tablet die Person.',
        },
        tables: {
          see: 'Deine Tische mit ihren QR-Stickern.',
          create: 'Füge einen Tisch hinzu und drucke die Sticker.',
          edit: 'Benenne einen Tisch um, erstelle einen neuen Sticker oder entferne ihn.',
        },
        closing: {
          see: 'Die Tageseinnahmen nach Zahlungsart und MwSt.-Satz und die Kasse im Vergleich zum Soll.',
          create: 'Zähle das Bargeld, trage es ein und schließe den Tag ab.',
          edit: 'Wähle einen anderen Tag zum Zurückblicken oder schließe einen Tag erneut, um ihn zu korrigieren.',
        },
        hygiene: {
          see: 'Die Temperaturkontrollen, Reinigungen und Lieferungen des Tages und was noch aussteht.',
          create:
            'Gib die Temperatur ein und erfasse sie; hake die Reinigung ab; erfasse eine Lieferung.',
          edit: 'Inhaber und Manager fügen Kontrollpunkte hinzu oder entfernen sie und drucken das Protokoll für eine Kontrolle.',
        },
        hygienePrint: {
          see: 'Alle Kontrollen zwischen zwei Tagen, mit Wert, Ergebnis, Korrekturmaßnahme und wer.',
          create:
            'Hier gibt es nichts hinzuzufügen: Aufzeichnungen entstehen auf der Hygiene-Seite.',
          edit: 'Ändere die beiden Tage und drücke auf Anzeigen, dann auf Drucken.',
        },
        reservations: {
          see: 'Die Reservierungen des Tages nach Uhrzeit, mit Gästezahl und Tisch.',
          create: 'Trage Uhrzeit, Gästezahl und Name ein und reserviere.',
          edit: 'Markiere Gäste als platziert, nicht erschienen oder storniert, oder ändere eine Reservierung.',
        },
        reportsStaff: {
          see: 'Geplante und gearbeitete Stunden jeder Person und ihre abgeschlossenen Rechnungen im Monat.',
          create: 'Exportiere den Monat als CSV-Datei oder drucke ihn mit den Knöpfen oben.',
          edit: 'Korrigiere Schichten in der Zeiterfassung und plane sie im Dienstplan.',
        },
        reportsStock: {
          see: 'Was auf Lager ist, ob es reicht, was es wert ist und was du gekauft hast.',
          create:
            'Trag neben einer Zutat den Preis pro Kilogramm, Liter oder Stück ein und speichere.',
          edit: 'Ändere einen Preis jederzeit; exportiere oder drucke den Monat mit den Knöpfen oben.',
        },
        reports: {
          see: 'Umsatz, MwSt., Trinkgeld und Zahlungen eines Monats, nach Tagen.',
          create: 'Der Umsatz entsteht, wenn Rechnungen abgeschlossen werden.',
          edit: 'Wechsle den Monat oder durchsuche die Rechnungen.',
        },
        onlinePayments: {
          see: 'Jede Online-Kartenzahlung mit Zeit, Tisch und Betrag.',
          create: 'Zahlungen kommen von selbst, wenn Gäste per Karte zahlen.',
          edit: 'Suche nach Tisch, Art oder Stripe-Referenz.',
        },
        feedback: {
          see: 'Die Durchschnittsbewertung und jeder Kommentar, den Gäste von der Speisekartenseite ihres Tisches geschickt haben.',
          create: 'Gäste senden Feedback, indem sie den QR-Code an ihrem Tisch scannen.',
          edit: 'Durchsuche die Kommentare oder wähle eine Sternezahl.',
        },
        landing: {
          see: 'Schalte deine Lokalseite ein und öffne sie über den Link unter dem Schalter.',
          create:
            'Wähle hell oder dunkel und eine Akzentfarbe und schreibe einen Slogan und ein paar Worte über euch.',
          edit: 'Füge bis zu 8 Links mit Beschriftung und Symbol sowie deine Kontaktdaten für die Fußzeile hinzu.',
        },
        venuePage: {
          see: 'Speisekarte, Öffnungszeiten und Bewertung dieses Lokals.',
          create: 'Reserviere einen Tisch oder ruf das Lokal über den großen Knopf an.',
          edit: 'Die Links unten führen zu den anderen Seiten des Lokals.',
        },
        vip: {
          see: 'Was du gesendet hast, steht im Feedback deines DevQuake-Kontos; du erfährst, wenn es erledigt ist.',
          create: 'Wähle das Thema, schreibe einen Betreff und ein paar Sätze und sende.',
          edit: 'Nur VIP-Lokale sehen das Formular; die anderen sehen, wie man VIP wird.',
        },
        table: {
          see: 'Die Bestellung des Tisches: gebracht und noch zu bringen, mit Summen.',
          create: 'Durchsuche die Karte und füge hinzu, mit Notiz für die Küche.',
          edit: 'Hake ab, was gebracht wurde; schließe ab, wenn die Gäste zahlen.',
        },
        guestBill: {
          see: 'Deine Bestellung, was noch kommt, die MwSt. und die Summe.',
          create: 'Wähle auf Wunsch ein Trinkgeld.',
          edit: 'Sie aktualisiert sich selbst, bis bezahlt ist.',
        },
        menuDesign: {
          see: 'Die Kartenseite, wie sie gedruckt wird, mit deinen Bildern und Texten.',
          create: 'Füge bis zu 5 Bilder hinzu, zieh sie an ihren Platz und ändere die Größe.',
          edit: 'Ändere Schrift, Farben, Fläche und Spalten und speichere.',
        },
        menuPrint: {
          see: 'Deine Karte in ihrer Gestaltung, bereit für A4.',
          create: 'Drucke sie von hier; der Hintergrund wiederholt sich auf jeder Seite.',
          edit: 'Ändere Gestaltung oder Einträge und drucke erneut.',
        },
        station: {
          see: 'Was hier noch zuzubereiten ist, ein Bon pro Tisch, der älteste zuerst.',
          create: 'Neue Bestellungen erscheinen von selbst innerhalb von Sekunden.',
          edit: 'Tippe eine Zeile oder „Alles fertig“ an, wenn es fertig ist.',
        },
        calls: {
          see: 'Die Rufe der letzten 30 Tage, die neuesten zuerst.',
          create: 'Gäste rufen über den Sticker auf ihrem Tisch.',
          edit: 'Finde einen Tisch oder eine Bedienung mit der Suche.',
        },
        stock: {
          see: 'Jede Zutat mit Bestand, Tages- und Wochenstand.',
          create: 'Füge unten eine Zutat hinzu; Rezepte gibst du Einträgen im Karten-Editor.',
          edit: 'Trage Lieferungen und Verluste ein, zähle täglich oder wöchentlich, sende den Einkauf an Einkaufen.',
        },
        suppliers: {
          see: 'Die Lieferanten, bei denen du einkaufst, was jeder liefert, und die erstellten, gesendeten und erhaltenen Bestellungen.',
          create:
            'Füge einen Lieferanten hinzu und hake an, was er liefert; „Neue Bestellung“ macht einen Entwurf aus dem, was unter dem Bestandsniveau liegt.',
          edit: 'Ändere die Mengen, „Nachricht kopieren“ oder eine E-Mail schreiben, „Als gesendet markieren“; bei Ankunft bucht „Die Lieferung ist angekommen“ sie in den Bestand.',
        },
        clock: {
          see: 'Deine Schicht, wer jetzt im Dienst ist und die Stunden des Monats.',
          create:
            'Tippe „Einstempeln“, wenn deine Schicht beginnt, und „Ausstempeln“, wenn sie endet.',
          edit: 'Manager: „Ändern“ korrigiert die Zeiten einer Schicht, „Schicht hinzufügen“ trägt eine vergessene nach, der CSV-Export ist für die Lohnabrechnung.',
        },
        rota: {
          see: 'Die geplanten Schichten des Teams für die Woche; deine sind hervorgehoben.',
          create: 'Manager: „Schicht hinzufügen“ an einem Tag, Person und Zeiten wählen.',
          edit: 'Eine Schicht ändern oder löschen, oder den Dienstplan der letzten Woche auf eine leere Woche kopieren.',
        },
        gift: {
          see: 'Verkaufe Geschenkkarten und sieh als Manager jede Karte mit dem Restguthaben.',
          create:
            'Gib Betrag und Zahlungsart ein, dann „Verkaufen“; der Code erscheint für den Gast.',
          edit: 'An der Kasse gibst du den Code unter „Rechnung abschließen“ ein und tippst „Prüfen“; Manager können eine Karte in der Liste stornieren.',
        },
        receipt: {
          see: 'Die Rechnung zum Drucken für den Gast: Lokal, Zeit, Positionen mit und ohne USt., Trinkgeld und Summe.',
          create: 'Hier gibt es nichts hinzuzufügen: Die Belegnummer wird beim Bezahlen vergeben.',
          edit: 'Trage die Firmendaten unter Einstellungen ein und drücke dann auf das Druckersymbol.',
        },
        loyalty: {
          see: 'Lege eine Karte für einen Gast an und suche eine Karte über ihren Code; Manager sehen jede Karte.',
          create: 'Tippe auf „Neue Karte anlegen“ und gib dem Gast den Code.',
          edit: 'An der Kasse gibst du den Code unter „Rechnung abschließen“ ein; ist die Karte voll, drücke „Belohnung ausgegeben“.',
        },
        loyaltyCard: {
          see: 'Deine Stempelkarte: die Stempel, die du hast, und die Belohnung.',
          create:
            'Nichts hinzuzufügen: nenne beim Bezahlen den Code an der Kasse, dann gibt es einen Stempel.',
          edit: 'Behalte diese Seite oder den Code; zeige sie an der Kasse, wenn die Karte voll ist.',
        },
        book: {
          see: 'Tisch reservieren: eine Anfrage, die das Lokal bestätigt.',
          create: 'Wähle Tag, Uhrzeit und Gästezahl, dann deinen Namen und eine Telefonnummer.',
          edit: 'Behalte nach dem Senden die Seite, auf der du landest: Sie zeigt die Antwort des Lokals.',
        },
        takeaway: {
          see: 'Jede Bestellung zeigt Gast, Telefon, das Bestellte und den Stand; die Suche findet eine nach Name, Telefon oder Gericht.',
          create:
            'Gäste bestellen über deine Lokalseite, wenn du hier Abholung oder Lieferung einschaltest (nur Inhaber).',
          edit: 'Nimm eine wartende Bestellung an oder lehne sie ab, markiere sie dann als fertig und übergeben. Mit der Angabe, wie bezahlt wurde, kommt sie auf eine Rechnung.',
        },
        takeawayStatus: {
          see: 'Diese Seite zeigt den Stand deiner Bestellung und aktualisiert sich selbst.',
          create: 'Bestelle erneut über die Lokalseite.',
          edit: 'Ruf das Lokal an, wenn etwas nicht stimmt.',
        },
        bookingStatus: {
          see: 'Deine Reservierung und die Antwort des Lokals.',
          create: 'Das Lokal bestätigt oder lehnt deine Anfrage hier ab.',
          edit: 'Du kannst stornieren, solange die Reservierung noch bevorsteht.',
        },
      },
    },
    ro: {
      tips: {
        home: {
          see: 'Localul tău dintr-o privire: meniul, personalul, tabletele și setările.',
          create: 'Prima dată, configurează-ți localul aici.',
          edit: 'Deschide o secțiune ca s-o schimbi.',
        },
        settings: {
          see: 'Numele, țara, moneda și cotele de TVA ale localului.',
          create: 'Adaugă o cotă de TVA în listă, separată prin virgulă.',
          edit: 'Schimbă orice câmp și salvează; activează sau dezactivează meniul public; setează bacșișul.',
        },
        menu: {
          see: 'Categoriile tale cu produse, prețuri și alergeni.',
          create: 'Adaugă o categorie jos, apoi un produs nou.',
          edit: 'Apasă pe un produs ca să-l schimbi sau să-l marchezi epuizat.',
        },
        staff: {
          see: 'Personalul cu rolurile sale și dacă are PIN.',
          create: 'Adaugă o persoană cu un rol și un PIN.',
          edit: 'Dă cuiva un PIN nou sau elimină persoana.',
        },
        tablets: {
          see: 'Dispozitivele activate ca tablete și când au fost folosite ultima dată.',
          create: 'Deschide această pagină pe tableta însăși și activeaz-o.',
          edit: 'Dezactivează imediat o tabletă pierdută sau înlocuită.',
        },
        publicMenu: {
          see: 'Meniul așa cum îl văd clienții.',
          create: 'Produsele le adaugă proprietarul în editorul de meniu.',
          edit: 'Întreabă personalul despre alergeni și ofertele zilei.',
        },
        help: {
          see: 'Cum funcționează aplicația, pas cu pas.',
          create: 'Începe prin a-ți configura localul în prezentare.',
          edit: 'Revino aici oricând ceva nu e clar.',
        },
        about: {
          see: 'La ce folosește această aplicație.',
          create: 'Deschide prezentarea ca să începi.',
          edit: 'Datele localului se șterg odată cu contul tău.',
        },
        floor: {
          see: 'Fiecare masă: liberă sau nota ei cu ce mai e de adus.',
          create: 'Atinge o masă ca să deschizi o notă sau să adaugi la comandă.',
          edit: 'Găsește o masă cu căutarea; schimbă persoana pe tabletă.',
        },
        tables: {
          see: 'Mesele tale cu abțibildurile QR.',
          create: 'Adaugă o masă, apoi tipărește abțibildurile.',
          edit: 'Redenumește o masă, fă un abțibild nou sau elimin-o.',
        },
        closing: {
          see: 'Încasările zilei după metoda de plată și cota de TVA și sertarul de numerar față de ce ar trebui să conțină.',
          create: 'Numără numerarul, introdu-l și închide ziua.',
          edit: 'Alege altă zi ca să te uiți înapoi sau închide din nou o zi ca să o corectezi.',
        },
        hygiene: {
          see: 'Controalele de temperatură, curățenia și livrările zilei și ce mai este de făcut.',
          create:
            'Scrie temperatura și înregistreaz-o; bifează curățenia; înregistrează o livrare.',
          edit: 'Proprietarii și managerii adaugă sau elimină puncte de control și tipăresc registrul pentru inspector.',
        },
        hygienePrint: {
          see: 'Toate controalele dintre două zile, cu valoarea, rezultatul, acțiunea corectivă și cine.',
          create: 'Nu ai ce adăuga aici: înregistrările se fac pe pagina Igienă.',
          edit: 'Schimbă cele două zile și apasă Arată, apoi Tipărește.',
        },
        reservations: {
          see: 'Rezervările zilei după oră, cu numărul de oaspeți și masa.',
          create: 'Completează ora, numărul de oaspeți și un nume, apoi rezervă.',
          edit: 'Marchează oaspeții ca așezați, nevenit sau anulați, sau modifică o rezervare.',
        },
        reportsStaff: {
          see: 'Orele planificate și lucrate ale fiecărei persoane și notele închise în lună.',
          create: 'Exportă luna ca fișier CSV sau tipărește-o cu butoanele de sus.',
          edit: 'Corectează turele în ecranul Ore și planifică-le în Program.',
        },
        reportsStock: {
          see: 'Ce e în stoc, dacă ajunge, cât valorează și ce ai cumpărat.',
          create: 'Scrie lângă un ingredient prețul pe kilogram, litru sau bucată și salvează.',
          edit: 'Schimbă oricând un preț; exportă sau tipărește luna cu butoanele de sus.',
        },
        reports: {
          see: 'Vânzări, TVA, bacșiș și plăți pe o lună, pe zile.',
          create: 'Vânzările se adună când se închid notele.',
          edit: 'Treci la altă lună sau caută în note.',
        },
        onlinePayments: {
          see: 'Fiecare plată online cu cardul, cu ora, masa și suma.',
          create: 'Plățile apar singure când clienții plătesc cu cardul.',
          edit: 'Caută după masă, tip sau referința Stripe.',
        },
        feedback: {
          see: 'Media evaluărilor și fiecare comentariu trimis de clienți de pe pagina meniului de la masă.',
          create: 'Clienții trimit păreri scanând codul QR de la masă.',
          edit: 'Caută în comentarii sau alege un număr de stele.',
        },
        landing: {
          see: 'Pornește pagina localului, apoi deschide-o cu linkul de sub comutator.',
          create:
            'Alege luminos sau întunecat, o culoare de accent și scrie un slogan și câteva cuvinte despre voi.',
          edit: 'Adaugă până la 8 linkuri cu etichetă și pictogramă și datele tale de contact pentru subsol.',
        },
        venuePage: {
          see: 'Meniul, programul și evaluarea acestui local.',
          create: 'Rezervă o masă sau sună localul cu butonul mare.',
          edit: 'Linkurile din subsol duc la celelalte pagini ale localului.',
        },
        vip: {
          see: 'Ce ai trimis apare în feedbackul contului tău DevQuake; ești anunțat când e rezolvat.',
          create: 'Alege subiectul, scrie un titlu și câteva propoziții, apoi trimite.',
          edit: 'Doar localurile VIP văd formularul; celelalte văd cum devii VIP.',
        },
        table: {
          see: 'Comanda mesei: adus și de adus, cu totalurile.',
          create: 'Caută în meniu ca să adaugi, cu o notă pentru bucătărie.',
          edit: 'Bifează ce a fost adus; închide nota când clienții plătesc.',
        },
        guestBill: {
          see: 'Comanda ta, ce mai vine, TVA-ul și totalul.',
          create: 'Alege un bacșiș dacă vrei.',
          edit: 'Se actualizează singură până la plată.',
        },
        menuDesign: {
          see: 'Pagina meniului așa cum se va tipări, cu imaginile și textele tale.',
          create: 'Adaugă până la 5 imagini, trage-le la locul lor și redimensionează-le.',
          edit: 'Schimbă fontul, culorile, panoul și coloanele, apoi salvează.',
        },
        menuPrint: {
          see: 'Meniul tău în designul lui, gata pentru A4.',
          create: 'Tipărește-l de aici; fundalul se repetă pe fiecare pagină.',
          edit: 'Schimbă designul sau produsele și tipărește din nou.',
        },
        station: {
          see: 'Ce mai e de pregătit aici, un bon pe masă, cel mai vechi întâi.',
          create: 'Comenzile noi apar singure în câteva secunde.',
          edit: 'Atinge o linie sau „Tot e gata” când e gata.',
        },
        calls: {
          see: 'Chemările din ultimele 30 de zile, cele mai noi întâi.',
          create: 'Clienții cheamă din abțibildul de pe masă.',
          edit: 'Găsește o masă sau un ospătar cu căutarea.',
        },
        stock: {
          see: 'Fiecare ingredient cu stocul și nivelurile zilnic și săptămânal.',
          create: 'Adaugă un ingredient mai jos; rețetele le dai produselor în editorul de meniu.',
          edit: 'Notează livrări și pierderi, fă inventar, trimite ce trebuie cumpărat în Cumpărături.',
        },
        suppliers: {
          see: 'Furnizorii de la care cumperi, ce livrează fiecare și comenzile făcute, trimise și primite.',
          create:
            'Adaugă un furnizor și bifează ce livrează; „Comandă nouă” face o ciornă din ce e sub nivelul stocului.',
          edit: 'Schimbă cantitățile, „Copiază mesajul” sau scrie un e-mail, „Marchează ca trimisă”; când sosește, „Livrarea a sosit” o pune în stoc.',
        },
        clock: {
          see: 'Tura ta, cine este în tură acum și orele lunii.',
          create:
            'Atinge „Pontează intrarea” când începe tura și „Pontează ieșirea” când se termină.',
          edit: 'Manageri: „Modifică” corectează orele unei ture, „Adaugă o tură” completează una uitată, iar exportul CSV este pentru salarii.',
        },
        rota: {
          see: 'Turele planificate ale echipei pentru săptămână; ale tale sunt evidențiate.',
          create: 'Manageri: „Adaugă o tură” într-o zi, alege persoana și orele.',
          edit: 'Modifică sau șterge o tură ori copiază programul săptămânii trecute pe o săptămână goală.',
        },
        gift: {
          see: 'Vinde carduri cadou și, ca manager, vezi fiecare card cu ce a mai rămas pe el.',
          create: 'Introdu suma și cum a fost plătit, apoi „Vinde”; codul apare pentru oaspete.',
          edit: 'La casă, scrie codul sub „Încheie nota” și apasă „Verifică”; managerii pot anula un card în listă.',
        },
        receipt: {
          see: 'Nota de tipărit pentru oaspete: local, ora, produse cu și fără TVA, bacșiș și totalul.',
          create: 'Nu ai ce adăuga aici: numărul de serie se dă când nota este plătită.',
          edit: 'Completează datele firmei la Setări, apoi apasă pictograma imprimantei.',
        },
        loyalty: {
          see: 'Fă un card pentru un client și caută un card după cod; managerii văd fiecare card.',
          create: 'Atinge „Fă un card nou” și dă codul clientului.',
          edit: 'La casă, scrie codul sub „Încheie nota”; când cardul e plin, apasă „Recompensă dată”.',
        },
        loyaltyCard: {
          see: 'Cardul tău cu ștampile: ștampilele pe care le ai și recompensa.',
          create: 'Nimic de adăugat: spune codul la casă când plătești și primești o ștampilă.',
          edit: 'Păstrează această pagină sau codul; arată-le la casă când cardul e plin.',
        },
        book: {
          see: 'Rezervă o masă: o cerere pe care localul o confirmă.',
          create: 'Alege ziua, ora și numărul de persoane, apoi numele tău și un număr de telefon.',
          edit: 'După trimitere, păstrează pagina pe care ajungi: arată răspunsul localului.',
        },
        takeaway: {
          see: 'Fiecare comandă arată oaspetele, telefonul, ce s-a comandat și starea; bara de căutare găsește una după nume, telefon sau preparat.',
          create:
            'Oaspeții trimit comenzi din pagina localului când pornești aici ridicarea sau livrarea (doar proprietarul).',
          edit: 'Acceptă sau refuză o comandă în așteptare, apoi marcheaz-o gata și predată. Dacă spui cum a fost plătită, ajunge pe o notă.',
        },
        takeawayStatus: {
          see: 'Această pagină arată starea comenzii tale și se actualizează singură.',
          create: 'Comandă din nou din pagina localului.',
          edit: 'Sună localul dacă ceva nu e în regulă.',
        },
        bookingStatus: {
          see: 'Rezervarea ta și răspunsul localului.',
          create: 'Localul îți confirmă sau îți refuză cererea aici.',
          edit: 'Poți anula cât timp rezervarea este încă în viitor.',
        },
      },
    },
    hu: {
      tips: {
        home: {
          see: 'A helyed egy pillantással: étlap, személyzet, tabletek és beállítások.',
          create: 'Először itt állítsd be a helyed.',
          edit: 'Nyiss meg egy részt a módosításhoz.',
        },
        settings: {
          see: 'A hely neve, országa, pénzneme és áfakulcsai.',
          create: 'Adj hozzá egy áfakulcsot vesszővel elválasztva.',
          edit: 'Módosíts bármelyik mezőt és ments; kapcsold be vagy ki a nyilvános étlapot; állítsd be a borravalót.',
        },
        menu: {
          see: 'A kategóriáid tételekkel, árakkal és allergénekkel.',
          create: 'Adj hozzá lent egy kategóriát, majd egy új tételt.',
          edit: 'Kattints egy tételre a módosításhoz vagy hogy elfogyottnak jelöld.',
        },
        staff: {
          see: 'A személyzet a szerepekkel, és hogy van-e PIN.',
          create: 'Adj hozzá egy munkatársat szereppel és PIN-nel.',
          edit: 'Adj valakinek új PIN-t, vagy távolítsd el.',
        },
        tablets: {
          see: 'A tabletként engedélyezett eszközök és utolsó használatuk.',
          create: 'Nyisd meg ezt az oldalt magán a tableten, és engedélyezd.',
          edit: 'Az elveszett vagy lecserélt tabletet azonnal tiltsd le.',
        },
        publicMenu: {
          see: 'Az étlap úgy, ahogy a vendégek látják.',
          create: 'A tételeket a tulajdonos adja hozzá az étlapszerkesztőben.',
          edit: 'Az allergénekről és a napi ajánlatról kérdezd a személyzetet.',
        },
        help: {
          see: 'Hogyan működik az alkalmazás, lépésről lépésre.',
          create: 'Kezdd azzal, hogy az áttekintésben beállítod a helyed.',
          edit: 'Gyere vissza ide, ha valami nem világos.',
        },
        about: {
          see: 'Mire való ez az alkalmazás.',
          create: 'Nyisd meg az áttekintést a kezdéshez.',
          edit: 'A hely adatai a fiókoddal együtt törlődnek.',
        },
        floor: {
          see: 'Minden asztal: szabad, vagy a számlája azzal, ami még kihozandó.',
          create: 'Koppints egy asztalra számlanyitáshoz vagy rendeléshez.',
          edit: 'Keress asztalt a keresővel; a tableten válts személyt.',
        },
        tables: {
          see: 'Az asztalaid a QR-matricáikkal.',
          create: 'Adj hozzá egy asztalt, aztán nyomtasd ki a matricákat.',
          edit: 'Nevezz át egy asztalt, készíts új matricát, vagy távolítsd el.',
        },
        closing: {
          see: 'A nap bevétele fizetési mód és ÁFA-kulcs szerint, és a pénztárfiók a várt összeghez képest.',
          create: 'Számold meg a készpénzt, írd be, és zárd le a napot.',
          edit: 'Válassz másik napot a visszatekintéshez, vagy zárj le újra egy napot a javításhoz.',
        },
        hygiene: {
          see: 'A nap hőmérséklet-ellenőrzései, takarításai és szállítmányai, és ami még hátravan.',
          create:
            'Írd be a hőmérsékletet és rögzítsd; pipáld ki a takarítást; rögzíts egy szállítmányt.',
          edit: 'A tulajdonosok és a vezetők ellenőrzési pontokat vehetnek fel vagy távolíthatnak el, és kinyomtathatják a naplót az ellenőrnek.',
        },
        hygienePrint: {
          see: 'Minden ellenőrzés két nap között, az értékkel, az eredménnyel, a korrekciós intézkedéssel és a személlyel.',
          create: 'Itt nincs mit hozzáadni: a feljegyzések a Higiénia oldalon készülnek.',
          edit: 'Módosítsd a két napot, nyomd meg a Mutat gombot, majd a Nyomtatást.',
        },
        reservations: {
          see: 'A nap foglalásai időpont szerint, a vendégek számával és az asztallal.',
          create: 'Add meg az időpontot, a vendégek számát és egy nevet, majd foglalj.',
          edit: 'Jelöld a vendégeket leültnek, meg nem jelentnek vagy lemondottnak, vagy módosíts egy foglalást.',
        },
        reportsStaff: {
          see: 'Mindenki tervezett és ledolgozott órái és a hónapban lezárt számlái.',
          create: 'A fenti gombokkal exportáld a hónapot CSV-fájlba, vagy nyomtasd ki.',
          edit: 'A műszakokat az Órák képernyőn javítsd, és a Beosztásban tervezd.',
        },
        reportsStock: {
          see: 'Mi van készleten, elég-e, mennyit ér és mit vásároltál.',
          create: 'Írd a hozzávaló mellé a kilogramm, liter vagy darab árát, és mentsd el.',
          edit: 'Az árat bármikor módosíthatod; a hónapot a fenti gombokkal exportálhatod vagy nyomtathatod.',
        },
        reports: {
          see: 'Egy hónap forgalma, áfája, borravalója és fizetései naponként.',
          create: 'A forgalom a számlák lezárásával gyűlik.',
          edit: 'Válts hónapot, vagy keress a számlák között.',
        },
        onlinePayments: {
          see: 'Minden online kártyás fizetés idővel, asztallal és összeggel.',
          create: 'A fizetések maguktól megjelennek, amikor a vendégek kártyával fizetnek.',
          edit: 'Keress asztal, fajta vagy Stripe-hivatkozás szerint.',
        },
        feedback: {
          see: 'Az átlagos értékelés és minden megjegyzés, amit a vendégek az asztaluk étlapoldaláról küldtek.',
          create: 'A vendégek az asztalukon lévő QR-kód beolvasásával küldenek véleményt.',
          edit: 'Keress a megjegyzések között, vagy válassz csillagszámot.',
        },
        landing: {
          see: 'Kapcsold be a helyed oldalát, majd nyisd meg a kapcsoló alatti hivatkozással.',
          create:
            'Válassz világos vagy sötét megjelenést és kiemelő színt, írj szlogent és néhány szót magatokról.',
          edit: 'Adj hozzá legfeljebb 8 hivatkozást felirattal és ikonnal, valamint elérhetőséget a láblécbe.',
        },
        venuePage: {
          see: 'A hely étlapja, nyitva tartása és értékelése.',
          create: 'Foglalj asztalt vagy hívd a helyet a nagy gombbal.',
          edit: 'Az alul lévő hivatkozások a hely további oldalaira visznek.',
        },
        vip: {
          see: 'Amit küldtél, megjelenik a DevQuake-fiókod visszajelzései között; értesítünk, ha megoldottuk.',
          create: 'Válaszd ki a témát, írj tárgyat és néhány mondatot, majd küldd el.',
          edit: 'Az űrlapot csak a VIP helyek látják; a többiek azt látják, hogyan lehet VIP-vé válni.',
        },
        table: {
          see: 'Az asztal rendelése: kihozva és kihozandó, összegekkel.',
          create: 'Keress az étlapon a hozzáadáshoz, megjegyzéssel a konyhának.',
          edit: 'Jelöld, mi került ki; zárd le, amikor a vendégek fizetnek.',
        },
        guestBill: {
          see: 'A rendelésed, ami még jön, az áfa és a végösszeg.',
          create: 'Ha szeretnél, válassz borravalót.',
          edit: 'Fizetésig magától frissül.',
        },
        menuDesign: {
          see: 'Az étlap oldala úgy, ahogy nyomtatásban lesz, a képeiddel és szövegeiddel.',
          create: 'Adj hozzá legfeljebb 5 képet, húzd a helyükre és méretezd őket.',
          edit: 'Módosítsd a betűtípust, a színeket, a panelt és az oszlopokat, majd ments.',
        },
        menuPrint: {
          see: 'Az étlapod a saját dizájnjában, A4-re készen.',
          create: 'Innen nyomtathatod; a háttér minden oldalon ismétlődik.',
          edit: 'Módosítsd a dizájnt vagy a tételeket, és nyomtass újra.',
        },
        station: {
          see: 'Ami itt még elkészítendő, asztalonként egy blokk, a legrégebbi elöl.',
          create: 'Az új rendelések néhány másodpercen belül maguktól megjelennek.',
          edit: 'Koppints egy sorra vagy a „Minden kész” gombra, ha elkészült.',
        },
        calls: {
          see: 'Az elmúlt 30 nap hívásai, a legújabb elöl.',
          create: 'A vendégek az asztalukon lévő matricáról hívnak.',
          edit: 'Keress asztalt vagy felszolgálót a keresővel.',
        },
        stock: {
          see: 'Minden hozzávaló a készlettel, a napi és a heti szinttel.',
          create: 'Adj hozzá lent egy hozzávalót; a receptet az étlapszerkesztőben adod meg.',
          edit: 'Rögzítsd a szállítást és a selejtet, leltározz, küldd a vásárlást a Bevásárlásba.',
        },
        suppliers: {
          see: 'A beszállítóid, hogy ki mit szállít, és a megrendelt, elküldött és megérkezett rendelések.',
          create:
            'Adj hozzá egy beszállítót, és pipáld ki, mit szállít; az „Új rendelés” vázlatot készít abból, ami a készletszint alatt van.',
          edit: 'Módosítsd a mennyiségeket, „Üzenet másolása” vagy e-mail írása, „Megjelölés elküldöttként”; ha megérkezik, a „Megérkezett a szállítmány” a készletbe veszi.',
        },
        clock: {
          see: 'A műszakod, ki van most műszakban, és a hónap órái.',
          create:
            'Koppints a „Bélyegzés be” gombra, amikor a műszakod kezdődik, és a „Bélyegzés ki” gombra, amikor véget ér.',
          edit: 'Vezetők: a „Módosítás” javítja egy műszak időpontjait, a „Műszak hozzáadása” pótol egy elfelejtettet, a CSV-export a bérszámfejtéshez való.',
        },
        rota: {
          see: 'A csapat tervezett műszakjai a hétre; a tieid ki vannak emelve.',
          create:
            'Vezetők: a „Műszak hozzáadása” egy napnál, válaszd ki a személyt és az időpontokat.',
          edit: 'Műszak módosítása vagy törlése, vagy a múlt heti beosztás másolása egy üres hétre.',
        },
        gift: {
          see: 'Adj el ajándékkártyákat, és vezetőként lásd mindegyiket a megmaradt összeggel.',
          create:
            'Add meg az összeget és a fizetés módját, majd „Eladás”; a kód megjelenik a vendégnek.',
          edit: 'A pénztárnál írd be a kódot a „Számla lezárása” alatt, és koppints az „Ellenőrzés”-re; a vezetők a listában érvényteleníthetnek egy kártyát.',
        },
        receipt: {
          see: 'A vendégnek nyomtatandó számla: hely, idő, tételek áfával és anélkül, borravaló és végösszeg.',
          create: 'Itt nincs mit hozzáadni: a sorszámot a fizetéskor kapja a számla.',
          edit: 'Töltsd ki a cég adatait a Beállításokban, majd koppints a nyomtató ikonjára.',
        },
        loyalty: {
          see: 'Készítsen kártyát egy vendégnek, és keressen kártyát a kódja alapján; a menedzserek minden kártyát látnak.',
          create: 'Koppintson az „Új kártya készítése” gombra, és adja át a kódot a vendégnek.',
          edit: 'A pénztárnál írja be a kódot a „Számla lezárása” alatt; ha a kártya megtelt, nyomja meg a „Jutalom átadva” gombot.',
        },
        loyaltyCard: {
          see: 'Az Ön bélyegzőkártyája: a bélyegzői és a jutalom.',
          create:
            'Nincs mit hozzáadni: fizetéskor mondja meg a kódot a pénztárnál, és kap egy bélyegzőt.',
          edit: 'Őrizze meg ezt az oldalt vagy a kódot; mutassa meg a pénztárnál, ha megtelt a kártya.',
        },
        book: {
          see: 'Asztalfoglalás: egy kérés, amelyet a hely megerősít.',
          create:
            'Válaszd ki a napot, az időpontot és a vendégek számát, majd add meg a neved és egy telefonszámot.',
          edit: 'Küldés után őrizd meg az oldalt, ahová érkezel: ott látod a hely válaszát.',
        },
        takeaway: {
          see: 'Minden rendelésnél látszik a vendég, a telefonszám, a rendelt tételek és az állapot; a kereső név, telefon vagy étel szerint talál.',
          create:
            'A vendégek a helyi oldalról rendelnek, ha itt bekapcsolod az átvételt vagy a kiszállítást (csak a tulajdonos).',
          edit: 'Fogadd el vagy utasítsd el a várakozó rendelést, majd jelöld késznek és átadottnak. Ha megadod, hogyan fizették ki, számlára kerül.',
        },
        takeawayStatus: {
          see: 'Ez az oldal a rendelésed állapotát mutatja, és magától frissül.',
          create: 'Rendelj újra a hely oldaláról.',
          edit: 'Hívd a helyet, ha valami nincs rendben.',
        },
        bookingStatus: {
          see: 'A foglalásod és a hely válasza.',
          create: 'A hely itt erősíti meg vagy utasítja el a kérésed.',
          edit: 'Lemondhatod, amíg a foglalás még előttünk áll.',
        },
      },
    },
    it: {
      tips: {
        home: {
          see: 'Il tuo locale in un colpo d’occhio: menu, personale, tablet e impostazioni.',
          create: 'La prima volta, configura qui il tuo locale.',
          edit: 'Apri una sezione per modificarla.',
        },
        settings: {
          see: 'Nome, paese, valuta e aliquote IVA del locale.',
          create: 'Aggiungi un’aliquota IVA all’elenco, separata da una virgola.',
          edit: 'Cambia un campo e salva; attiva o disattiva il menu pubblico; imposta la mancia.',
        },
        menu: {
          see: 'Le tue categorie con voci, prezzi e allergeni.',
          create: 'Aggiungi una categoria in fondo, poi una nuova voce.',
          edit: 'Fai clic su una voce per modificarla o segnarla esaurita.',
        },
        staff: {
          see: 'Il personale con i ruoli e se ha un PIN.',
          create: 'Aggiungi una persona con ruolo e PIN.',
          edit: 'Dai a qualcuno un nuovo PIN o rimuovilo.',
        },
        tablets: {
          see: 'I dispositivi abilitati come tablet e il loro ultimo uso.',
          create: 'Apri questa pagina sul tablet stesso e abilitalo.',
          edit: 'Disabilita subito un tablet perso o sostituito.',
        },
        publicMenu: {
          see: 'Il menu come lo vedono i clienti.',
          create: 'Le voci le aggiunge il titolare nell’editor del menu.',
          edit: 'Chiedi al personale per allergeni e offerte del giorno.',
        },
        help: {
          see: 'Come funziona l’app, passo dopo passo.',
          create: 'Inizia configurando il locale nella panoramica.',
          edit: 'Torna qui quando qualcosa non è chiaro.',
        },
        about: {
          see: 'A cosa serve questa app.',
          create: 'Apri la panoramica per iniziare.',
          edit: 'I dati del locale vengono eliminati con il tuo account.',
        },
        floor: {
          see: 'Ogni tavolo: libero o il suo conto con cosa resta da portare.',
          create: 'Tocca un tavolo per aprire un conto o aggiungere all’ordine.',
          edit: 'Trova un tavolo con la ricerca; cambia persona sul tablet.',
        },
        tables: {
          see: 'I tuoi tavoli con i loro adesivi QR.',
          create: 'Aggiungi un tavolo, poi stampa gli adesivi.',
          edit: 'Rinomina un tavolo, crea un nuovo adesivo o rimuovilo.',
        },
        closing: {
          see: 'Gli incassi del giorno per metodo di pagamento e aliquota IVA, e il cassetto rispetto a quanto dovrebbe contenere.',
          create: 'Conta i contanti, inseriscili e chiudi la giornata.',
          edit: 'Scegli un altro giorno per guardare indietro o chiudi di nuovo un giorno per correggerlo.',
        },
        hygiene: {
          see: 'I controlli di temperatura, le pulizie e le consegne del giorno e cosa resta da fare.',
          create: 'Scrivi la temperatura e registrala; spunta le pulizie; registra una consegna.',
          edit: 'Titolari e responsabili aggiungono o rimuovono punti di controllo e stampano il registro per un ispettore.',
        },
        hygienePrint: {
          see: 'Tutti i controlli tra due giorni, con valore, esito, azione correttiva e chi.',
          create: 'Qui non c’è nulla da aggiungere: i registri si fanno nella pagina Igiene.',
          edit: 'Cambia i due giorni e premi Mostra, poi Stampa.',
        },
        reservations: {
          see: 'Le prenotazioni del giorno per orario, con il numero di ospiti e il tavolo.',
          create: 'Inserisci l’ora, il numero di ospiti e un nome, poi prenota.',
          edit: 'Segna gli ospiti come accomodati, non venuti o annullati, oppure modifica una prenotazione.',
        },
        reportsStaff: {
          see: 'Ore previste e lavorate di ogni persona e i conti chiusi nel mese.',
          create: 'Esporta il mese in un file CSV o stampalo con i pulsanti in alto.',
          edit: 'Correggi i turni nella schermata Ore e pianificali nella Tabella turni.',
        },
        reportsStock: {
          see: 'Cosa c’è in magazzino, se basta, quanto vale e cosa hai comprato.',
          create:
            'Scrivi accanto a un ingrediente il prezzo al chilo, al litro o al pezzo e salva.',
          edit: 'Cambia un prezzo quando vuoi; esporta o stampa il mese con i pulsanti in alto.',
        },
        reports: {
          see: 'Vendite, IVA, mance e pagamenti di un mese, per giorno.',
          create: 'Le vendite si sommano quando i conti vengono chiusi.',
          edit: 'Passa a un altro mese o cerca tra i conti.',
        },
        onlinePayments: {
          see: 'Ogni pagamento online con carta con ora, tavolo e importo.',
          create: 'I pagamenti arrivano da soli quando gli ospiti pagano con la carta.',
          edit: 'Cerca per tavolo, tipo o riferimento Stripe.',
        },
        feedback: {
          see: 'La valutazione media e ogni commento che gli ospiti hanno inviato dalla pagina del menu del tavolo.',
          create: 'Gli ospiti inviano un parere inquadrando il codice QR del tavolo.',
          edit: 'Cerca nei commenti o scegli un numero di stelle.',
        },
        landing: {
          see: 'Attiva la pagina del locale, poi aprila con il link sotto l’interruttore.',
          create:
            'Scegli chiaro o scuro, un colore d’accento e scrivi uno slogan e due parole su di voi.',
          edit: 'Aggiungi fino a 8 link con etichetta e icona e i tuoi contatti per il piè di pagina.',
        },
        venuePage: {
          see: 'Il menu, gli orari e la valutazione di questo locale.',
          create: 'Prenota un tavolo o chiama il locale con il pulsante grande.',
          edit: 'I link in fondo portano alle altre pagine del locale.',
        },
        vip: {
          see: 'Ciò che hai inviato compare nel feedback del tuo account DevQuake; vieni avvisato quando è risolto.',
          create: 'Scegli l’argomento, scrivi un oggetto e qualche frase, poi invia.',
          edit: 'Solo i locali VIP vedono il modulo; gli altri vedono come diventarlo.',
        },
        table: {
          see: 'L’ordine del tavolo: portato e da portare, con i totali.',
          create: 'Cerca nel menu per aggiungere, con una nota per la cucina.',
          edit: 'Segna ciò che è stato portato; chiudi quando i clienti pagano.',
        },
        guestBill: {
          see: 'Il tuo ordine, cosa arriva ancora, l’IVA e il totale.',
          create: 'Scegli una mancia se vuoi.',
          edit: 'Si aggiorna da solo fino al pagamento.',
        },
        menuDesign: {
          see: 'La pagina del menu come verrà stampata, con le tue immagini e i testi.',
          create: 'Aggiungi fino a 5 immagini, trascinale al loro posto e ridimensionale.',
          edit: 'Cambia carattere, colori, pannello e colonne, poi salva.',
        },
        menuPrint: {
          see: 'Il tuo menu nel suo design, pronto per l’A4.',
          create: 'Stampalo da qui; lo sfondo si ripete su ogni pagina.',
          edit: 'Cambia il design o le voci e stampa di nuovo.',
        },
        station: {
          see: 'Ciò che resta da preparare qui, una comanda per tavolo, la più vecchia per prima.',
          create: 'I nuovi ordini compaiono da soli in pochi secondi.',
          edit: 'Tocca una riga o «Tutto pronto» quando è pronto.',
        },
        calls: {
          see: 'Le chiamate degli ultimi 30 giorni, le più recenti per prime.',
          create: 'I clienti chiamano dall’adesivo sul loro tavolo.',
          edit: 'Trova un tavolo o un cameriere con la ricerca.',
        },
        stock: {
          see: 'Ogni ingrediente con la giacenza e i livelli giornaliero e settimanale.',
          create:
            'Aggiungi un ingrediente qui sotto; le ricette si danno alle voci nell’editor del menu.',
          edit: 'Registra consegne e scarti, conta, invia cosa comprare a Spesa.',
        },
        suppliers: {
          see: 'I fornitori da cui compri, cosa consegna ciascuno e gli ordini fatti, inviati e ricevuti.',
          create:
            'Aggiungi un fornitore e spunta cosa consegna; «Nuovo ordine» fa una bozza con ciò che è sotto il livello di scorta.',
          edit: 'Cambia le quantità, «Copia il messaggio» o scrivi un’email, «Segna come inviato»; quando arriva, «La consegna è arrivata» la mette in scorta.',
        },
        clock: {
          see: 'Il tuo turno, chi è in turno ora e le ore del mese.',
          create: 'Tocca “Timbra entrata” quando inizia il turno e “Timbra uscita” quando finisce.',
          edit: 'Responsabili: “Modifica” corregge gli orari di un turno, “Aggiungi un turno” inserisce uno dimenticato, l’esportazione CSV serve per le paghe.',
        },
        rota: {
          see: 'I turni pianificati della squadra per la settimana; i tuoi sono evidenziati.',
          create: 'Responsabili: “Aggiungi un turno” in un giorno, scegli la persona e gli orari.',
          edit: 'Modifica o elimina un turno, oppure copia i turni della settimana scorsa su una settimana vuota.',
        },
        gift: {
          see: 'Vendi carte regalo e, da responsabile, vedi ogni carta con quanto resta.',
          create:
            "Inserisci l'importo e come è stato pagato, poi «Vendi»; il codice compare per l'ospite.",
          edit: "In cassa scrivi il codice sotto «Chiudi il conto» e tocca «Verifica»; i responsabili possono annullare una carta nell'elenco.",
        },
        receipt: {
          see: 'Il conto da stampare per l’ospite: locale, ora, articoli con e senza IVA, mancia e totale.',
          create:
            'Qui non c’è nulla da aggiungere: il numero di serie viene dato quando il conto è pagato.',
          edit: 'Compila i dati dell’azienda in Impostazioni, poi tocca l’icona della stampante.',
        },
        loyalty: {
          see: 'Crea una carta per un ospite e cerca una carta dal suo codice; i manager vedono ogni carta.',
          create: "Tocca «Crea una nuova carta» e dai il codice all'ospite.",
          edit: 'Alla cassa scrivi il codice sotto «Chiudi il conto»; quando la carta è piena premi «Premio consegnato».',
        },
        loyaltyCard: {
          see: 'La tua carta a timbri: i timbri che hai e il premio.',
          create: "Niente da aggiungere: quando paghi di' il codice alla cassa e ricevi un timbro.",
          edit: 'Conserva questa pagina o il codice; mostrali alla cassa quando la carta è piena.',
        },
        book: {
          see: 'Prenota un tavolo: una richiesta che il locale conferma.',
          create:
            'Scegli giorno, orario e numero di persone, poi il tuo nome e un numero di telefono.',
          edit: 'Dopo l’invio, conserva la pagina in cui arrivi: mostra la risposta del locale.',
        },
        takeaway: {
          see: 'Ogni ordine mostra l’ospite, il telefono, cosa è stato ordinato e lo stato; la ricerca ne trova uno per nome, telefono o piatto.',
          create:
            'Gli ospiti ordinano dalla pagina del locale quando attivi qui il ritiro o la consegna (solo il titolare).',
          edit: 'Accetta o rifiuta un ordine in attesa, poi segnalo come pronto e consegnato. Indicando come è stato pagato, va su un conto.',
        },
        takeawayStatus: {
          see: 'Questa pagina mostra lo stato del tuo ordine e si aggiorna da sola.',
          create: 'Ordina di nuovo dalla pagina del locale.',
          edit: 'Chiama il locale se qualcosa non va.',
        },
        bookingStatus: {
          see: 'La tua prenotazione e la risposta del locale.',
          create: 'Il locale conferma o rifiuta qui la tua richiesta.',
          edit: 'Puoi annullare finché la prenotazione è ancora da venire.',
        },
      },
    },
    es: {
      tips: {
        home: {
          see: 'Tu local de un vistazo: la carta, el personal, las tabletas y los ajustes.',
          create: 'La primera vez, configura aquí tu local.',
          edit: 'Abre una sección para cambiarla.',
        },
        settings: {
          see: 'Nombre, país, moneda y tipos de IVA del local.',
          create: 'Añade un tipo de IVA a la lista, separado por una coma.',
          edit: 'Cambia cualquier campo y guarda; activa o desactiva la carta pública; fija la propina.',
        },
        menu: {
          see: 'Tus categorías con productos, precios y alérgenos.',
          create: 'Añade una categoría abajo y luego un producto nuevo.',
          edit: 'Pulsa un producto para cambiarlo o marcarlo como agotado.',
        },
        staff: {
          see: 'Tu personal con sus funciones y si tiene PIN.',
          create: 'Añade a una persona con función y PIN.',
          edit: 'Dale a alguien un PIN nuevo o quítalo.',
        },
        tablets: {
          see: 'Los dispositivos activados como tabletas y su último uso.',
          create: 'Abre esta página en la propia tableta y actívala.',
          edit: 'Desactiva al momento una tableta perdida o sustituida.',
        },
        publicMenu: {
          see: 'La carta tal como la ven tus clientes.',
          create: 'Los productos los añade el propietario en el editor de la carta.',
          edit: 'Pregunta al personal por los alérgenos y las ofertas del día.',
        },
        help: {
          see: 'Cómo funciona la app, paso a paso.',
          create: 'Empieza configurando tu local en el resumen.',
          edit: 'Vuelve aquí cuando algo no esté claro.',
        },
        about: {
          see: 'Para qué sirve esta app.',
          create: 'Abre el resumen para empezar.',
          edit: 'Los datos de tu local se eliminan con tu cuenta.',
        },
        floor: {
          see: 'Cada mesa: libre o su cuenta con lo que falta por llevar.',
          create: 'Toca una mesa para abrir una cuenta o añadir al pedido.',
          edit: 'Busca una mesa con el buscador; cambia de persona en la tableta.',
        },
        tables: {
          see: 'Tus mesas con sus pegatinas QR.',
          create: 'Añade una mesa y luego imprime las pegatinas.',
          edit: 'Renombra una mesa, crea una pegatina nueva o quítala.',
        },
        closing: {
          see: 'Los ingresos del día por método de pago y tipo de IVA, y la caja frente a lo que debería contener.',
          create: 'Cuenta el efectivo, escríbelo y cierra el día.',
          edit: 'Elige otro día para mirar atrás o cierra de nuevo un día para corregirlo.',
        },
        hygiene: {
          see: 'Los controles de temperatura, la limpieza y las entregas del día y lo que falta por hacer.',
          create: 'Escribe la temperatura y regístrala; marca la limpieza; registra una entrega.',
          edit: 'Los propietarios y gerentes añaden o quitan puntos de control e imprimen el registro para un inspector.',
        },
        hygienePrint: {
          see: 'Todos los controles entre dos días, con el valor, el resultado, la acción correctiva y quién.',
          create: 'Aquí no hay nada que añadir: los registros se hacen en la página Higiene.',
          edit: 'Cambia los dos días y pulsa Mostrar, luego Imprimir.',
        },
        reservations: {
          see: 'Las reservas del día por hora, con el número de comensales y la mesa.',
          create: 'Escribe la hora, el número de comensales y un nombre, y reserva.',
          edit: 'Marca a los comensales como sentados, no presentados o cancelados, o cambia una reserva.',
        },
        reportsStaff: {
          see: 'Horas previstas y trabajadas de cada persona y las cuentas cerradas en el mes.',
          create: 'Exporta el mes a un archivo CSV o imprímelo con los botones de arriba.',
          edit: 'Corrige los turnos en Horas y planifícalos en el Cuadrante.',
        },
        reportsStock: {
          see: 'Qué hay en el almacén, si alcanza, cuánto vale y qué has comprado.',
          create: 'Escribe junto a un ingrediente el precio por kilo, litro o unidad y guarda.',
          edit: 'Cambia un precio cuando quieras; exporta o imprime el mes con los botones de arriba.',
        },
        reports: {
          see: 'Ventas, IVA, propinas y pagos de un mes, por día.',
          create: 'Las ventas se suman al cerrar las cuentas.',
          edit: 'Cambia de mes o busca en las cuentas.',
        },
        onlinePayments: {
          see: 'Cada pago online con tarjeta con su hora, mesa e importe.',
          create: 'Los pagos llegan solos cuando los clientes pagan con tarjeta.',
          edit: 'Busca por mesa, tipo o referencia de Stripe.',
        },
        feedback: {
          see: 'La valoración media y cada comentario que los clientes enviaron desde la página de la carta de su mesa.',
          create: 'Los clientes envían su opinión escaneando el código QR de su mesa.',
          edit: 'Busca en los comentarios o elige un número de estrellas.',
        },
        landing: {
          see: 'Activa la página del local y ábrela con el enlace bajo el interruptor.',
          create:
            'Elige claro u oscuro, un color de acento y escribe un lema y unas palabras sobre vosotros.',
          edit: 'Añade hasta 8 enlaces con etiqueta e icono y tus datos de contacto para el pie de página.',
        },
        venuePage: {
          see: 'La carta, el horario y la valoración de este local.',
          create: 'Reserva una mesa o llama al local con el botón grande.',
          edit: 'Los enlaces de abajo llevan a las demás páginas del local.',
        },
        vip: {
          see: 'Lo que enviaste aparece en los comentarios de tu cuenta DevQuake; te avisamos cuando esté resuelto.',
          create: 'Elige el tema, escribe un asunto y unas frases, y envía.',
          edit: 'Solo los locales VIP ven el formulario; los demás ven cómo serlo.',
        },
        table: {
          see: 'El pedido de la mesa: servido y por servir, con los totales.',
          create: 'Busca en la carta para añadir, con una nota para la cocina.',
          edit: 'Marca lo servido; cierra cuando los clientes paguen.',
        },
        guestBill: {
          see: 'Tu pedido, lo que falta, el IVA y el total.',
          create: 'Elige una propina si quieres.',
          edit: 'Se actualiza sola hasta el pago.',
        },
        menuDesign: {
          see: 'La página de la carta tal como se imprimirá, con tus imágenes y textos.',
          create: 'Añade hasta 5 imágenes, arrástralas a su sitio y ajusta su tamaño.',
          edit: 'Cambia la letra, los colores, el panel y las columnas, y guarda.',
        },
        menuPrint: {
          see: 'Tu carta con su diseño, lista para A4.',
          create: 'Imprímela desde aquí; el fondo se repite en cada página.',
          edit: 'Cambia el diseño o los productos e imprime de nuevo.',
        },
        station: {
          see: 'Lo que queda por preparar aquí, una comanda por mesa, la más antigua primero.',
          create: 'Los pedidos nuevos aparecen solos en segundos.',
          edit: 'Toca una línea o «Todo listo» cuando esté hecho.',
        },
        calls: {
          see: 'Las llamadas de los últimos 30 días, las más recientes primero.',
          create: 'Los clientes llaman desde la pegatina de su mesa.',
          edit: 'Busca una mesa o un camarero con el buscador.',
        },
        stock: {
          see: 'Cada ingrediente con lo que hay y sus niveles diario y semanal.',
          create:
            'Añade un ingrediente abajo; las recetas se dan a los productos en el editor de la carta.',
          edit: 'Anota entregas y mermas, haz recuento, envía lo que comprar a Compras.',
        },
        suppliers: {
          see: 'Los proveedores a los que compras, lo que entrega cada uno y los pedidos hechos, enviados y recibidos.',
          create:
            'Añade un proveedor y marca lo que entrega; «Nuevo pedido» hace un borrador con lo que está por debajo del nivel de existencias.',
          edit: 'Cambia las cantidades, «Copiar el mensaje» o escribe un correo, «Marcar como enviado»; cuando llegue, «Llegó la entrega» la pasa a las existencias.',
        },
        clock: {
          see: 'Tu turno, quién está en turno ahora y las horas del mes.',
          create: 'Toca “Fichar entrada” cuando empiece tu turno y “Fichar salida” cuando termine.',
          edit: 'Responsables: “Cambiar” corrige las horas de un turno, “Añadir un turno” añade uno olvidado y la exportación CSV sirve para la nómina.',
        },
        rota: {
          see: 'Los turnos planificados del equipo para la semana; los tuyos están resaltados.',
          create: 'Responsables: «Añadir un turno» en un día, elige la persona y las horas.',
          edit: 'Cambia o elimina un turno, o copia los turnos de la semana pasada a una semana vacía.',
        },
        gift: {
          see: 'Vende tarjetas regalo y, como encargado, ve cada tarjeta con lo que queda.',
          create:
            'Introduce el importe y cómo se pagó, luego «Vender»; el código aparece para el cliente.',
          edit: 'En caja escribe el código bajo «Cerrar la cuenta» y toca «Comprobar»; los encargados pueden anular una tarjeta en la lista.',
        },
        receipt: {
          see: 'La cuenta para imprimir al cliente: local, hora, artículos con y sin IVA, propina y total.',
          create: 'Aquí no hay nada que añadir: el número de serie se da al pagar la cuenta.',
          edit: 'Completa los datos de la empresa en Ajustes y toca el icono de la impresora.',
        },
        loyalty: {
          see: 'Crea una tarjeta para un cliente y busca una tarjeta por su código; los gerentes ven todas las tarjetas.',
          create: 'Toca «Crear una tarjeta nueva» y entrega el código al cliente.',
          edit: 'En la caja escribe el código bajo «Cerrar la cuenta»; cuando la tarjeta esté llena, pulsa «Premio entregado».',
        },
        loyaltyCard: {
          see: 'Tu tarjeta de sellos: los sellos que tienes y el premio.',
          create: 'Nada que añadir: al pagar di el código en la caja y recibes un sello.',
          edit: 'Guarda esta página o el código; muéstralos en la caja cuando la tarjeta esté llena.',
        },
        book: {
          see: 'Reserva una mesa: una solicitud que el local confirma.',
          create: 'Elige el día, la hora y el número de personas, y luego tu nombre y un teléfono.',
          edit: 'Tras enviar, guarda la página a la que llegas: muestra la respuesta del local.',
        },
        takeaway: {
          see: 'Cada pedido muestra al cliente, el teléfono, lo pedido y su estado; la búsqueda encuentra uno por nombre, teléfono o plato.',
          create:
            'Los clientes piden desde la página del local cuando activas aquí recoger o a domicilio (solo el propietario).',
          edit: 'Acepta o rechaza un pedido en espera y luego márcalo como listo y entregado. Al indicar cómo se pagó, pasa a una cuenta.',
        },
        takeawayStatus: {
          see: 'Esta página muestra el estado de tu pedido y se actualiza sola.',
          create: 'Pide de nuevo desde la página del local.',
          edit: 'Llama al local si algo no va bien.',
        },
        bookingStatus: {
          see: 'Tu reserva y la respuesta del local.',
          create: 'El local confirma o rechaza aquí tu solicitud.',
          edit: 'Puedes cancelar mientras la reserva aún esté por venir.',
        },
      },
    },
  },
);
