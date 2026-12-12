import { defineMessages } from './define';

// The illustrated user manual (manual.*): one section per screen, each with a screenshot
// (src/lib/help-shots.ts). Every Venue change that adds or changes a screen also updates its section here
// and its picture (plugins/venue/CLAUDE.md, "Keep the user manual up to date"); manual.test.ts checks
// that every page of the app has a section.

const en = {
  manual: {
    screens: 'Screen by screen',
    screensIntro:
      'Every screen of Venue, in the order you will need it. The pictures were taken in the English version with sample data; the screens look the same in your language.',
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
      },
      settings: {
        title: 'Settings',
        body: 'Work down the page: the details printed on the payment note (legal name, address, tax number; it is not a fiscal receipt), your logo, loyalty cards, card payments at the table through your own Stripe account, optional support for DevQuake, guests ordering from the table, opening hours, emails to guests, happy hours, tips and connected apps. Switches save by themselves.',
      },
      menu: {
        title: 'The menu',
        body: 'Build the menu in categories. Add an item with its price (VAT included), the VAT rate, where it is prepared (kitchen, bar or coffee) and its allergens. Search for an item, rename or remove a category, and open “Design and print the menu” for the printable version.',
      },
      design: {
        title: 'Design and print the menu',
        body: 'Choose the format (A4 or a ratio), the font (twelve bundled fonts, or up to three of your own), up to five pictures and your texts. Items that do not fit move to another page by themselves. Print it, or keep it online for your guests.',
      },
      tables: {
        title: 'Tables and stickers',
        body: 'Add your tables with their seats and give each a waiter’s section. Print every table’s QR sticker and stick it on the table: staff scan it to open the table, guests scan it to see the menu, call the waiter and follow their bill.',
      },
      staff: {
        title: 'Staff',
        body: 'Add each person with a name, a role (manager, waiter, bar or kitchen) and a PIN of 4 to 6 digits. They need no DevQuake account. A PIN opens the floor pages of their role and never the settings.',
      },
      tablets: {
        title: 'Tablets and phones',
        body: 'Open this page on the shared tablet and choose “Enable this device as a tablet”; staff then sign in on it with their PIN. To use a waiter’s phone, give it a name, show the pairing code and scan it once in the Venue app. A lost tablet or phone can be disabled here at once.',
      },
      stock: {
        title: 'Stock and recipes',
        body: 'List your ingredients and drinks with a daily and a weekly level and give menu items their recipes. Every order takes its recipe off the stock and an item that ran short becomes unavailable by itself. Count the stock and send “What to buy” to your purchasing list.',
      },
      suppliers: {
        title: 'Suppliers and orders',
        body: 'Add suppliers with the ingredients each one delivers. Make a purchase order (a draft you can edit), mark it as sent (copy the message or email it from your browser) and receive it: receiving adds the quantities to your stock, once.',
      },
      floor: {
        title: 'The floor',
        body: 'Every table at a glance: free, with an open bill or booked. Search for a table and tap it to open or continue its bill. Notifications tell the waiter when guests call or when an online card payment needs attention. The side menu goes to every staff page; booking requests show as a number.',
      },
      bill: {
        title: 'A table’s bill',
        body: 'Open a bill, add what was ordered with the search bar (with a note for the kitchen) and tick what was brought. Finalise with cash, card, other or a mix of them. “Split the bill” lets guests pay separately, “Move to another table” takes the bill along, and the owner or a manager can give a discount or void an item. The QR shows the guests their bill.',
      },
      kitchen: {
        title: 'Kitchen, bar and coffee screens',
        body: 'Each station sees the orders for it, oldest first. Tap what is made and the waiter sees it ready to bring. With courses on, later courses wait until the waiter sends them.',
      },
      calls: {
        title: 'Calls',
        body: 'A guest who scans the table’s sticker can tap “Call the waiter”. The call shows here, in the waiter’s browser and, with the app, on their phone. Nothing is sent to the kitchen or the bar.',
      },
      reservations: {
        title: 'Reservations',
        body: 'Add a booking with the time, number of guests, a name and optionally a phone, a note and a table; mark guests as seated, not come or cancelled. With online booking on, guests’ requests wait here: accept or decline, and the guest is emailed if they gave an address. A table is never booked twice within 90 minutes.',
      },
      closing: {
        title: 'Daily closing',
        body: 'At the end of the day see the takings by payment method and VAT rate (online card payments and tips included), count the cash in the drawer against what it should hold and close the day. Closing again corrects it.',
      },
      guestMenu: {
        title: 'The online menu',
        body: 'Anyone with the address or the QR code can read your menu with its allergens, while you keep it public. During a happy hour the lower price shows with the list price crossed out.',
      },
      sticker: {
        title: 'What guests see at the table',
        body: 'Scanning a table’s sticker shows the menu and a “Call the waiter” button. When guests ordering is on in Settings, guests can order from here: the order waits for the waiter to confirm it.',
      },
      guestBill: {
        title: 'The guests’ bill',
        body: 'The bill’s QR shows the order, what is still coming, the VAT and the tip choices, and the total. With card payments on, guests can pay the whole bill or only their share (one of several, or an amount) and leave a tip after paying. It is an overview, not a fiscal receipt.',
      },
      booking: {
        title: 'Online booking',
        body: 'With online booking on in Settings, guests choose a day, the group size and a free time on your booking page and send a request that you answer under Reservations. Set the largest group, how many days ahead and the notice in Settings.',
      },
      hygiene: {
        title: 'Hygiene logs',
        body: 'The owner or a manager adds the points to check: fridges, freezers and hot-holding units with their temperature limits, and cleaning tasks. Staff record temperatures twice a day and tick cleaning; a value out of range needs a note of what was done. Record deliveries (accept, or refuse with a reason) and print the log for an inspector. Records are kept for 2 years.',
      },
      clock: {
        title: 'Hours',
        body: 'Staff clock in and out with their PIN. Everyone sees their own month; the owner and managers see everyone’s, correct entries and export a CSV file.',
      },
      rota: {
        title: 'Rota',
        body: 'Plan the week’s shifts. Everyone sees the team’s week; the owner and managers add and change shifts and copy last week onto an empty one. Planned hours appear next to the worked hours.',
      },
      giftCards: {
        title: 'Gift cards',
        body: 'Sell a gift card with an amount and a code. At the till, enter the code and its balance is used first; only the rest is paid. The money sold shows in the daily closing.',
      },
      loyalty: {
        title: 'Loyalty cards',
        body: 'Set the stamps needed, the smallest bill that earns one and the reward in Settings. Make a card (a code and a link for the guest), enter its code when paying to give a stamp, and give the reward when it is full, optionally as a percentage off the bill.',
      },
      reports: {
        title: 'Reports',
        body: 'Each month: takings by day, best sellers, bills, what you bought next to what you took, loyalty numbers, online card payments and the support share. The same figures are in the owner apps.',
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
      'Alle Bildschirme von Venue in der Reihenfolge, in der du sie brauchst. Die Bilder wurden in der englischen Version mit Beispieldaten aufgenommen; in deiner Sprache sehen die Bildschirme gleich aus.',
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
      },
      settings: {
        title: 'Einstellungen',
        body: 'Gehe die Seite von oben nach unten durch: die Angaben auf dem Zahlungsbeleg (Firmenname, Adresse, Steuernummer; er ist kein Fiskalbeleg), dein Logo, Treuekarten, Kartenzahlung am Tisch über dein eigenes Stripe-Konto, die freiwillige Unterstützung von DevQuake, Bestellen vom Tisch aus, Öffnungszeiten, E-Mails an Gäste, Happy Hours, Trinkgeld und verbundene Apps. Schalter speichern von selbst.',
      },
      menu: {
        title: 'Die Speisekarte',
        body: 'Baue die Speisekarte in Kategorien auf. Füge ein Gericht mit Preis (inklusive MwSt.), MwSt.-Satz, Zubereitungsort (Küche, Bar oder Kaffee) und Allergenen hinzu. Suche nach einem Gericht, benenne Kategorien um oder entferne sie und öffne „Speisekarte gestalten und drucken“ für die Druckversion.',
      },
      design: {
        title: 'Speisekarte gestalten und drucken',
        body: 'Wähle das Format (A4 oder ein Seitenverhältnis), die Schrift (zwölf mitgelieferte oder bis zu drei eigene), bis zu fünf Bilder und deine Texte. Was nicht passt, wandert von selbst auf eine weitere Seite. Drucke sie aus oder halte sie für deine Gäste online bereit.',
      },
      tables: {
        title: 'Tische und Aufkleber',
        body: 'Lege deine Tische mit ihren Plätzen an und gib jedem einen Bereich eines Kellners. Drucke den QR-Aufkleber jedes Tisches und klebe ihn auf: Das Personal scannt ihn, um den Tisch zu öffnen; Gäste scannen ihn, um die Speisekarte zu sehen, den Kellner zu rufen und ihre Rechnung zu verfolgen.',
      },
      staff: {
        title: 'Personal',
        body: 'Füge jede Person mit Namen, Rolle (Manager, Kellner, Bar oder Küche) und einer PIN mit 4 bis 6 Ziffern hinzu. Ein DevQuake-Konto brauchen sie nicht. Eine PIN öffnet die Service-Seiten ihrer Rolle, nie die Einstellungen.',
      },
      tablets: {
        title: 'Tablets und Telefone',
        body: 'Öffne diese Seite auf dem gemeinsamen Tablet und wähle „Dieses Gerät als Tablet aktivieren“; das Personal meldet sich dort mit der PIN an. Für das Telefon eines Kellners gib ihm einen Namen, zeige den Kopplungscode und scanne ihn einmal in der Venue-App. Ein verlorenes Tablet oder Telefon kannst du hier sofort sperren.',
      },
      stock: {
        title: 'Lager und Rezepte',
        body: 'Lege Zutaten und Getränke mit einem Tages- und einem Wochenbestand an und gib den Gerichten ihre Rezepte. Jede Bestellung zieht ihr Rezept vom Lager ab, und ein knapp gewordenes Gericht wird von selbst nicht mehr angeboten. Zähle den Bestand und sende „Einzukaufen“ an deine Einkaufsliste.',
      },
      suppliers: {
        title: 'Lieferanten und Bestellungen',
        body: 'Lege Lieferanten mit den Zutaten an, die sie liefern. Erstelle eine Bestellung (ein Entwurf, den du bearbeiten kannst), markiere sie als gesendet (Nachricht kopieren oder im Browser per E-Mail senden) und nimm sie entgegen: Der Wareneingang erhöht dein Lager, einmalig.',
      },
      floor: {
        title: 'Der Service',
        body: 'Jeder Tisch auf einen Blick: frei, mit offener Rechnung oder reserviert. Suche einen Tisch und tippe ihn an, um seine Rechnung zu öffnen oder fortzusetzen. Benachrichtigungen melden dem Kellner, wenn Gäste rufen oder eine Online-Kartenzahlung Aufmerksamkeit braucht. Das Seitenmenü führt zu allen Personalseiten; Buchungsanfragen erscheinen als Zahl.',
      },
      bill: {
        title: 'Die Rechnung eines Tisches',
        body: 'Öffne eine Rechnung, füge das Bestellte mit der Suchleiste hinzu (mit einer Notiz für die Küche) und hake ab, was gebracht wurde. Schließe sie mit Bar, Karte, Sonstigem oder einer Mischung ab. „Rechnung teilen“ lässt Gäste getrennt zahlen, „An einen anderen Tisch verschieben“ nimmt die Rechnung mit, und der Inhaber oder ein Manager kann Rabatt geben oder eine Position stornieren. Der QR zeigt den Gästen ihre Rechnung.',
      },
      kitchen: {
        title: 'Küchen-, Bar- und Kaffeebildschirm',
        body: 'Jede Station sieht ihre Bestellungen, die älteste zuerst. Tippe an, was fertig ist, und der Kellner sieht es zum Servieren bereit. Sind Gänge aktiviert, warten spätere Gänge, bis der Kellner sie freigibt.',
      },
      calls: {
        title: 'Rufe',
        body: 'Ein Gast, der den Aufkleber des Tisches scannt, kann „Kellner rufen“ antippen. Der Ruf erscheint hier, im Browser des Kellners und mit der App auf seinem Telefon. Küche und Bar erhalten nichts.',
      },
      reservations: {
        title: 'Reservierungen',
        body: 'Füge eine Buchung mit Uhrzeit, Personenzahl, Namen und optional Telefon, Notiz und Tisch hinzu; markiere Gäste als platziert, nicht erschienen oder storniert. Ist die Online-Buchung aktiv, warten die Anfragen der Gäste hier: annehmen oder ablehnen, und der Gast erhält eine E-Mail, wenn er eine Adresse angegeben hat. Ein Tisch wird nie doppelt innerhalb von 90 Minuten vergeben.',
      },
      closing: {
        title: 'Tagesabschluss',
        body: 'Sieh am Ende des Tages die Einnahmen nach Zahlungsart und MwSt.-Satz (Online-Kartenzahlungen und Trinkgeld eingeschlossen), zähle das Bargeld in der Kasse gegen den Sollbestand und schließe den Tag ab. Ein erneuter Abschluss korrigiert ihn.',
      },
      guestMenu: {
        title: 'Die Online-Speisekarte',
        body: 'Jeder mit der Adresse oder dem QR-Code kann deine Speisekarte mit Allergenen lesen, solange du sie öffentlich lässt. Während einer Happy Hour erscheint der niedrigere Preis, der Listenpreis ist durchgestrichen.',
      },
      sticker: {
        title: 'Was Gäste am Tisch sehen',
        body: 'Das Scannen des Tischaufklebers zeigt die Speisekarte und einen Knopf „Kellner rufen“. Ist Bestellen vom Tisch aus in den Einstellungen aktiviert, können Gäste hier bestellen: Die Bestellung wartet auf die Bestätigung des Kellners.',
      },
      guestBill: {
        title: 'Die Rechnung der Gäste',
        body: 'Der QR der Rechnung zeigt die Bestellung, was noch kommt, die MwSt., die Trinkgeldoptionen und die Summe. Ist Kartenzahlung aktiv, können Gäste die ganze Rechnung oder nur ihren Anteil (einen von mehreren oder einen Betrag) zahlen und nach dem Bezahlen Trinkgeld geben. Es ist eine Übersicht, kein Fiskalbeleg.',
      },
      booking: {
        title: 'Online-Buchung',
        body: 'Ist die Online-Buchung in den Einstellungen aktiv, wählen Gäste auf deiner Buchungsseite einen Tag, die Gruppengröße und eine freie Zeit und senden eine Anfrage, die du unter Reservierungen beantwortest. Größte Gruppe, Tage im Voraus und Vorlaufzeit stellst du in den Einstellungen ein.',
      },
      hygiene: {
        title: 'Hygieneprotokolle',
        body: 'Der Inhaber oder ein Manager legt die Kontrollpunkte an: Kühlschränke, Tiefkühler und Warmhalter mit ihren Temperaturgrenzen sowie Reinigungsaufgaben. Das Personal erfasst Temperaturen zweimal täglich und hakt Reinigung ab; ein Wert außerhalb des Bereichs braucht eine Notiz, was getan wurde. Erfasse Lieferungen (annehmen oder mit Grund ablehnen) und drucke das Protokoll für eine Kontrolle. Die Einträge werden 2 Jahre aufbewahrt.',
      },
      clock: {
        title: 'Arbeitszeiten',
        body: 'Das Personal stempelt sich mit der PIN ein und aus. Jede Person sieht ihren eigenen Monat; Inhaber und Manager sehen alle, korrigieren Einträge und exportieren eine CSV-Datei.',
      },
      rota: {
        title: 'Dienstplan',
        body: 'Plane die Schichten der Woche. Alle sehen die Woche des Teams; Inhaber und Manager fügen Schichten hinzu, ändern sie und kopieren die letzte Woche in eine leere. Geplante Stunden erscheinen neben den gearbeiteten.',
      },
      giftCards: {
        title: 'Geschenkkarten',
        body: 'Verkaufe eine Geschenkkarte mit Betrag und Code. An der Kasse gibst du den Code ein, und sein Guthaben wird zuerst verbraucht; nur der Rest wird bezahlt. Das verkaufte Geld erscheint im Tagesabschluss.',
      },
      loyalty: {
        title: 'Treuekarten',
        body: 'Lege in den Einstellungen die nötigen Stempel, die kleinste Rechnung für einen Stempel und die Belohnung fest. Erstelle eine Karte (ein Code und ein Link für den Gast), gib beim Bezahlen den Code ein, um einen Stempel zu geben, und gib die Belohnung, wenn die Karte voll ist, auf Wunsch als Prozentrabatt auf die Rechnung.',
      },
      reports: {
        title: 'Berichte',
        body: 'Pro Monat: Einnahmen pro Tag, Bestseller, Rechnungen, was du eingekauft hast neben dem, was du eingenommen hast, Treuekarten-Zahlen, Online-Kartenzahlungen und der Unterstützungsanteil. Dieselben Zahlen stehen in den Besitzer-Apps.',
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
      'Toate ecranele Venue, în ordinea în care ai nevoie de ele. Imaginile au fost făcute în versiunea în engleză, cu date de exemplu; ecranele arată la fel în limba ta.',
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
      },
      settings: {
        title: 'Setări',
        body: 'Parcurge pagina de sus în jos: datele de pe nota de plată (denumire legală, adresă, cod fiscal; nu este bon fiscal), sigla, cardurile de fidelitate, plata cu cardul la masă prin propriul tău cont Stripe, susținerea opțională a DevQuake, comanda de la masă, programul, e-mailurile către oaspeți, happy hour, bacșișul și aplicațiile conectate. Comutatoarele se salvează singure.',
      },
      menu: {
        title: 'Meniul',
        body: 'Construiește meniul pe categorii. Adaugă un produs cu prețul (TVA inclus), cota de TVA, locul de preparare (bucătărie, bar sau cafea) și alergenii. Caută un produs, redenumește sau șterge o categorie și deschide „Proiectează și tipărește meniul” pentru versiunea tipărită.',
      },
      design: {
        title: 'Proiectează și tipărește meniul',
        body: 'Alege formatul (A4 sau un raport), fontul (douăsprezece incluse sau până la trei ale tale), până la cinci imagini și textele. Ce nu încape trece singur pe altă pagină. Tipărește-l sau ține-l online pentru oaspeți.',
      },
      tables: {
        title: 'Mese și autocolante',
        body: 'Adaugă mesele cu locurile lor și dă fiecăreia secțiunea unui ospătar. Tipărește autocolantul QR al fiecărei mese și lipește-l: personalul îl scanează ca să deschidă masa, oaspeții ca să vadă meniul, să cheme ospătarul și să-și urmărească nota.',
      },
      staff: {
        title: 'Personal',
        body: 'Adaugă fiecare persoană cu nume, rol (manager, ospătar, bar sau bucătărie) și un PIN de 4 până la 6 cifre. Nu au nevoie de cont DevQuake. Un PIN deschide paginile sălii pentru rolul lor, niciodată setările.',
      },
      tablets: {
        title: 'Tablete și telefoane',
        body: 'Deschide această pagină pe tableta comună și alege „Activează acest dispozitiv ca tabletă”; personalul se autentifică pe ea cu PIN-ul. Pentru telefonul unui ospătar, dă-i un nume, arată codul de asociere și scanează-l o dată în aplicația Venue. O tabletă sau un telefon pierdut poate fi dezactivat aici imediat.',
      },
      stock: {
        title: 'Stoc și rețete',
        body: 'Adaugă ingredientele și băuturile cu un nivel zilnic și unul săptămânal și dă produselor rețetele lor. Fiecare comandă scade rețeta din stoc, iar un produs rămas fără ingrediente devine singur indisponibil. Numără stocul și trimite „De cumpărat” în lista ta de cumpărături.',
      },
      suppliers: {
        title: 'Furnizori și comenzi',
        body: 'Adaugă furnizori cu ingredientele pe care le livrează. Fă o comandă (o schiță pe care o poți edita), marc-o drept trimisă (copiază mesajul sau trimite-l prin e-mail din browser) și recepționeaz-o: recepția adaugă cantitățile în stoc, o singură dată.',
      },
      floor: {
        title: 'Sala',
        body: 'Fiecare masă dintr-o privire: liberă, cu notă deschisă sau rezervată. Caută o masă și atinge-o pentru a deschide sau continua nota. Notificările anunță ospătarul când oaspeții cheamă sau când o plată online cu cardul cere atenție. Meniul lateral duce la toate paginile personalului; cererile de rezervare apar ca un număr.',
      },
      bill: {
        title: 'Nota unei mese',
        body: 'Deschide o notă, adaugă ce s-a comandat cu bara de căutare (cu o observație pentru bucătărie) și bifează ce s-a adus. Încheie cu numerar, card, altceva sau un amestec. „Împarte nota” lasă oaspeții să plătească separat, „Mută la altă masă” duce nota cu tine, iar proprietarul sau un manager poate da o reducere sau anula un produs. Codul QR le arată oaspeților nota.',
      },
      kitchen: {
        title: 'Ecranele de bucătărie, bar și cafea',
        body: 'Fiecare post vede comenzile sale, cele mai vechi primele. Atinge ce este gata și ospătarul îl vede pregătit de adus. Cu felurile activate, felurile următoare așteaptă până când ospătarul le trimite.',
      },
      calls: {
        title: 'Apeluri',
        body: 'Un oaspete care scanează autocolantul mesei poate atinge „Cheamă ospătarul”. Apelul apare aici, în browserul ospătarului și, cu aplicația, pe telefonul lui. Nimic nu se trimite la bucătărie sau bar.',
      },
      reservations: {
        title: 'Rezervări',
        body: 'Adaugă o rezervare cu ora, numărul de oaspeți, un nume și, opțional, telefon, observație și masă; marchează oaspeții ca așezați, neprezentați sau anulați. Cu rezervarea online activă, cererile oaspeților așteaptă aici: acceptă sau refuză, iar oaspetele primește un e-mail dacă a dat o adresă. O masă nu se rezervă de două ori în 90 de minute.',
      },
      closing: {
        title: 'Închiderea zilei',
        body: 'La sfârșitul zilei vezi încasările pe metodă de plată și cotă de TVA (plățile online cu cardul și bacșișurile incluse), numără numerarul din sertar față de cât ar trebui să fie și închide ziua. O nouă închidere o corectează.',
      },
      guestMenu: {
        title: 'Meniul online',
        body: 'Oricine are adresa sau codul QR poate citi meniul tău cu alergeni, cât timp îl ții public. În timpul unui happy hour apare prețul mai mic, cu prețul de listă tăiat.',
      },
      sticker: {
        title: 'Ce văd oaspeții la masă',
        body: 'Scanarea autocolantului mesei arată meniul și un buton „Cheamă ospătarul”. Cu comanda de la masă activă în Setări, oaspeții pot comanda de aici: comanda așteaptă confirmarea ospătarului.',
      },
      guestBill: {
        title: 'Nota oaspeților',
        body: 'Codul QR al notei arată comanda, ce mai vine, TVA-ul, opțiunile de bacșiș și totalul. Cu plata cu cardul activă, oaspeții pot plăti toată nota sau doar partea lor (una din mai multe sau o sumă) și pot lăsa bacșiș după plată. Este o prezentare, nu un bon fiscal.',
      },
      booking: {
        title: 'Rezervare online',
        body: 'Cu rezervarea online activă în Setări, oaspeții aleg o zi, mărimea grupului și o oră liberă pe pagina ta de rezervări și trimit o cerere la care răspunzi în Rezervări. Grupul maxim, zilele în avans și preavizul se setează în Setări.',
      },
      hygiene: {
        title: 'Registre de igienă',
        body: 'Proprietarul sau un manager adaugă punctele de verificat: frigidere, congelatoare și vitrine calde cu limitele lor de temperatură, plus sarcini de curățenie. Personalul înregistrează temperaturile de două ori pe zi și bifează curățenia; o valoare în afara limitelor cere o notă despre ce s-a făcut. Înregistrează livrările (acceptă sau refuză cu motiv) și tipărește registrul pentru un control. Înregistrările se păstrează 2 ani.',
      },
      clock: {
        title: 'Ore lucrate',
        body: 'Personalul pontează intrarea și ieșirea cu PIN-ul. Fiecare își vede luna proprie; proprietarul și managerii le văd pe toate, corectează înregistrări și exportă un fișier CSV.',
      },
      rota: {
        title: 'Planificarea turelor',
        body: 'Planifică turele săptămânii. Toți văd săptămâna echipei; proprietarul și managerii adaugă și schimbă ture și copiază săptămâna trecută peste una goală. Orele planificate apar lângă cele lucrate.',
      },
      giftCards: {
        title: 'Carduri cadou',
        body: 'Vinde un card cadou cu o sumă și un cod. La casă introdu codul, iar soldul lui se folosește primul; se plătește doar restul. Banii vânduți apar în închiderea zilei.',
      },
      loyalty: {
        title: 'Carduri de fidelitate',
        body: 'Stabilește în Setări ștampilele necesare, cea mai mică notă care dă o ștampilă și recompensa. Fă un card (un cod și un link pentru oaspete), introdu codul la plată pentru a da o ștampilă și dă recompensa când cardul e plin, opțional ca reducere procentuală la notă.',
      },
      reports: {
        title: 'Rapoarte',
        body: 'Pe lună: încasări pe zi, cele mai vândute, note, ce ai cumpărat lângă ce ai încasat, cifrele cardurilor de fidelitate, plățile online cu cardul și partea de susținere. Aceleași cifre sunt în aplicațiile proprietarului.',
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
      'A Venue összes képernyője abban a sorrendben, ahogy szükséged lesz rájuk. A képek az angol változatban, mintaadatokkal készültek; a képernyők a te nyelveden is ugyanígy néznek ki.',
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
      },
      settings: {
        title: 'Beállítások',
        body: 'Haladj végig az oldalon fentről lefelé: a fizetési bizonylaton szereplő adatok (cégnév, cím, adószám; nem adóügyi nyugta), a logód, a hűségkártyák, a kártyás fizetés az asztalnál a saját Stripe-fiókodon át, a DevQuake önkéntes támogatása, az asztalról rendelés, a nyitvatartás, a vendégeknek küldött e-mailek, a happy hour, a borravaló és a kapcsolt appok. A kapcsolók maguktól mentenek.',
      },
      menu: {
        title: 'Az étlap',
        body: 'Építsd fel az étlapot kategóriákban. Vegyél fel egy tételt az árával (ÁFÁ-val), az ÁFA-kulccsal, az elkészítés helyével (konyha, bár vagy kávé) és az allergénekkel. Keress egy tételt, nevezz át vagy törölj egy kategóriát, és nyisd meg az „Étlap tervezése és nyomtatása” oldalt a nyomtatható változathoz.',
      },
      design: {
        title: 'Az étlap tervezése és nyomtatása',
        body: 'Válaszd ki a formátumot (A4 vagy egy képarány), a betűtípust (tizenkét beépített vagy legfeljebb három saját), legfeljebb öt képet és a szövegeket. Ami nem fér el, magától átkerül egy újabb oldalra. Nyomtasd ki, vagy tartsd online a vendégeidnek.',
      },
      tables: {
        title: 'Asztalok és matricák',
        body: 'Vedd fel az asztalaidat a helyeikkel, és adj mindegyiknek egy pincér-körzetet. Nyomtasd ki minden asztal QR-matricáját és ragaszd fel: a személyzet beolvassa az asztal megnyitásához, a vendégek az étlap megnézéséhez, a pincér hívásához és a számlájuk követéséhez.',
      },
      staff: {
        title: 'Személyzet',
        body: 'Vegyél fel mindenkit névvel, szerepkörrel (menedzser, pincér, bár vagy konyha) és 4–6 számjegyű PIN-nel. DevQuake-fiókra nincs szükségük. A PIN a szerepkörük terem-oldalait nyitja meg, soha a beállításokat.',
      },
      tablets: {
        title: 'Tabletek és telefonok',
        body: 'Nyisd meg ezt az oldalt a közös tableten, és válaszd a „Az eszköz engedélyezése tabletként” gombot; a személyzet ezután a PIN-jével jelentkezik be rajta. Egy pincér telefonjához adj neki nevet, mutasd a párosítási kódot, és olvasd be egyszer a Venue appban. Az elveszett tabletet vagy telefont itt azonnal letilthatod.',
      },
      stock: {
        title: 'Készlet és receptek',
        body: 'Vedd fel az alapanyagokat és italokat napi és heti szinttel, és add meg a tételek receptjét. Minden rendelés levonja a receptet a készletből, a kifogyott tétel pedig magától elérhetetlenné válik. Számold meg a készletet, és küldd a „Mit vegyél” listát a bevásárlólistádra.',
      },
      suppliers: {
        title: 'Beszállítók és rendelések',
        body: 'Vegyél fel beszállítókat az általuk szállított alapanyagokkal. Készíts megrendelést (szerkeszthető piszkozat), jelöld elküldöttnek (másold ki az üzenetet, vagy küldd e-mailben a böngészőből), majd vedd át: az átvétel a mennyiségeket egyszer hozzáadja a készletedhez.',
      },
      floor: {
        title: 'A terem',
        body: 'Minden asztal egy pillantásra: szabad, nyitott számlával vagy foglalt. Keress egy asztalt, és koppints rá a számlája megnyitásához vagy folytatásához. Az értesítések szólnak a pincérnek, ha a vendégek hívnak, vagy ha egy online kártyás fizetés figyelmet kér. Az oldalsó menü a személyzet minden oldalára vezet; a foglalási kérések számként jelennek meg.',
      },
      bill: {
        title: 'Egy asztal számlája',
        body: 'Nyiss számlát, add hozzá a rendelteket a keresősávval (megjegyzéssel a konyhának), és pipáld ki, ami ki lett víve. Zárd le készpénzzel, kártyával, mással vagy ezek keverékével. A „Számla szétosztása” lehetővé teszi, hogy a vendégek külön fizessenek, az „Áthelyezés másik asztalhoz” viszi a számlát, a tulajdonos vagy egy menedzser pedig kedvezményt adhat vagy tételt sztornózhat. A QR megmutatja a vendégeknek a számlájukat.',
      },
      kitchen: {
        title: 'Konyhai, bár és kávé képernyők',
        body: 'Minden állomás a saját rendeléseit látja, a legrégebbit elöl. Koppints arra, ami elkészült, és a pincér látja, hogy kivihető. Bekapcsolt fogásoknál a későbbi fogások várnak, amíg a pincér el nem küldi őket.',
      },
      calls: {
        title: 'Hívások',
        body: 'Az a vendég, aki beolvassa az asztal matricáját, megérintheti a „Pincér hívása” gombot. A hívás itt, a pincér böngészőjében és az appal a telefonján jelenik meg. A konyhának és a bárnak nem megy semmi.',
      },
      reservations: {
        title: 'Foglalások',
        body: 'Vegyél fel foglalást időponttal, létszámmal, névvel és igény szerint telefonszámmal, megjegyzéssel és asztallal; jelöld a vendégeket leültetettnek, meg nem érkezettnek vagy lemondottnak. Bekapcsolt online foglalásnál a vendégek kérései itt várnak: fogadd el vagy utasítsd el, és a vendég e-mailt kap, ha megadott címet. Egy asztal 90 percen belül sosem foglalható kétszer.',
      },
      closing: {
        title: 'Napi zárás',
        body: 'A nap végén nézd meg a bevételt fizetési mód és ÁFA-kulcs szerint (az online kártyás fizetésekkel és borravalókkal együtt), számold meg a fiókban lévő készpénzt ahhoz képest, amennyi lennie kell, és zárd le a napot. Az újabb zárás kijavítja.',
      },
      guestMenu: {
        title: 'Az online étlap',
        body: 'Bárki elolvashatja az étlapodat allergénekkel, akinél a cím vagy a QR-kód van, amíg nyilvánosan tartod. Happy hour alatt az alacsonyabb ár látszik, az eredeti ár áthúzva.',
      },
      sticker: {
        title: 'Amit a vendégek az asztalnál látnak',
        body: 'Az asztal matricájának beolvasása megmutatja az étlapot és a „Pincér hívása” gombot. Ha a Beállításokban be van kapcsolva az asztalról rendelés, a vendégek innen rendelhetnek: a rendelés a pincér jóváhagyására vár.',
      },
      guestBill: {
        title: 'A vendégek számlája',
        body: 'A számla QR-kódja megmutatja a rendelést, mi van még úton, az ÁFÁ-t, a borravaló-lehetőségeket és a végösszeget. Bekapcsolt kártyás fizetésnél a vendégek kifizethetik az egész számlát vagy csak a saját részüket (több közül egyet, vagy egy összeget), és fizetés után borravalót is adhatnak. Ez áttekintés, nem adóügyi nyugta.',
      },
      booking: {
        title: 'Online foglalás',
        body: 'Ha a Beállításokban be van kapcsolva az online foglalás, a vendégek a foglalási oldaladon napot, létszámot és szabad időpontot választanak, és kérést küldenek, amire a Foglalások alatt válaszolsz. A legnagyobb csoportot, az előrefoglalás napjait és az előzetes értesítést a Beállításokban adhatod meg.',
      },
      hygiene: {
        title: 'Higiéniai naplók',
        body: 'A tulajdonos vagy egy menedzser felveszi az ellenőrzési pontokat: hűtőket, fagyasztókat és melegentartókat hőmérséklet-határokkal, valamint takarítási feladatokat. A személyzet naponta kétszer rögzíti a hőmérsékleteket és kipipálja a takarítást; a tartományon kívüli értékhez jegyzet kell arról, mi történt. Rögzítsd a szállításokat (elfogadás, vagy indoklással elutasítás), és nyomtasd ki a naplót ellenőrzéshez. A bejegyzéseket 2 évig őrizzük.',
      },
      clock: {
        title: 'Munkaórák',
        body: 'A személyzet PIN-nel ki- és beléptet. Mindenki a saját hónapját látja; a tulajdonos és a menedzserek mindenkiét, javíthatják a bejegyzéseket és CSV-fájlt exportálhatnak.',
      },
      rota: {
        title: 'Beosztás',
        body: 'Tervezd meg a hét műszakjait. Mindenki látja a csapat hetét; a tulajdonos és a menedzserek műszakokat vesznek fel és módosítanak, és az előző hetet átmásolják egy üresre. A tervezett órák a ledolgozottak mellett jelennek meg.',
      },
      giftCards: {
        title: 'Ajándékkártyák',
        body: 'Adj el ajándékkártyát összeggel és kóddal. A kasszánál add meg a kódot, és az egyenlege használódik fel először; csak a maradékot kell fizetni. Az eladott pénz megjelenik a napi zárásban.',
      },
      loyalty: {
        title: 'Hűségkártyák',
        body: 'A Beállításokban add meg a szükséges bélyegeket, a bélyeget érő legkisebb számlát és a jutalmat. Készíts kártyát (kód és link a vendégnek), fizetéskor add meg a kódját egy bélyegért, és ha betelt, add oda a jutalmat, igény szerint százalékos kedvezményként a számlából.',
      },
      reports: {
        title: 'Kimutatások',
        body: 'Havonta: napi bevétel, a legtöbbet eladott tételek, számlák, amit vásároltál a bevétel mellett, hűségkártya-számok, online kártyás fizetések és a támogatási rész. Ugyanezek a számok a tulajdonosi appokban is megvannak.',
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
      'Tutte le schermate di Venue, nell’ordine in cui ti serviranno. Le immagini sono state fatte nella versione inglese con dati di esempio; le schermate sono uguali nella tua lingua.',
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
      },
      settings: {
        title: 'Impostazioni',
        body: 'Scorri la pagina dall’alto in basso: i dati stampati sulla nota di pagamento (ragione sociale, indirizzo, partita IVA; non è uno scontrino fiscale), il logo, le carte fedeltà, il pagamento con carta al tavolo tramite il tuo conto Stripe, il sostegno facoltativo a DevQuake, l’ordine dal tavolo, gli orari, le e-mail agli ospiti, l’happy hour, la mancia e le app collegate. Gli interruttori si salvano da soli.',
      },
      menu: {
        title: 'Il menu',
        body: 'Costruisci il menu per categorie. Aggiungi un piatto con il prezzo (IVA inclusa), l’aliquota IVA, il luogo di preparazione (cucina, bar o caffè) e gli allergeni. Cerca un piatto, rinomina o rimuovi una categoria e apri «Progetta e stampa il menu» per la versione stampabile.',
      },
      design: {
        title: 'Progetta e stampa il menu',
        body: 'Scegli il formato (A4 o una proporzione), il carattere (dodici inclusi o fino a tre tuoi), fino a cinque immagini e i testi. Ciò che non entra passa da solo a un’altra pagina. Stampalo oppure tienilo online per i tuoi ospiti.',
      },
      tables: {
        title: 'Tavoli e adesivi',
        body: 'Aggiungi i tuoi tavoli con i loro posti e assegna a ciascuno la zona di un cameriere. Stampa l’adesivo QR di ogni tavolo e attaccalo: il personale lo scansiona per aprire il tavolo, gli ospiti per vedere il menu, chiamare il cameriere e seguire il conto.',
      },
      staff: {
        title: 'Personale',
        body: 'Aggiungi ogni persona con un nome, un ruolo (responsabile, cameriere, bar o cucina) e un PIN da 4 a 6 cifre. Non serve un account DevQuake. Un PIN apre le pagine della sala del loro ruolo, mai le impostazioni.',
      },
      tablets: {
        title: 'Tablet e telefoni',
        body: 'Apri questa pagina sul tablet condiviso e scegli «Abilita questo dispositivo come tablet»; il personale accede poi con il proprio PIN. Per il telefono di un cameriere, dagli un nome, mostra il codice di abbinamento e scansionalo una volta nell’app Venue. Un tablet o un telefono perso può essere disattivato qui subito.',
      },
      stock: {
        title: 'Magazzino e ricette',
        body: 'Elenca ingredienti e bevande con un livello giornaliero e uno settimanale e dai ai piatti le loro ricette. Ogni ordine scala la ricetta dal magazzino e un piatto esaurito diventa da solo non disponibile. Conta le scorte e invia «Da comprare» alla tua lista della spesa.',
      },
      suppliers: {
        title: 'Fornitori e ordini',
        body: 'Aggiungi fornitori con gli ingredienti che consegnano. Crea un ordine (una bozza modificabile), segnalo come inviato (copia il messaggio o invialo per e-mail dal browser) e ricevilo: la ricezione aggiunge le quantità al magazzino, una sola volta.',
      },
      floor: {
        title: 'La sala',
        body: 'Ogni tavolo a colpo d’occhio: libero, con un conto aperto o prenotato. Cerca un tavolo e toccalo per aprire o proseguire il suo conto. Le notifiche avvisano il cameriere quando gli ospiti chiamano o quando un pagamento online con carta richiede attenzione. Il menu laterale porta a tutte le pagine del personale; le richieste di prenotazione compaiono come numero.',
      },
      bill: {
        title: 'Il conto di un tavolo',
        body: 'Apri un conto, aggiungi ciò che è stato ordinato con la barra di ricerca (con una nota per la cucina) e spunta ciò che è stato portato. Chiudi con contanti, carta, altro o un misto. «Dividi il conto» permette agli ospiti di pagare separatamente, «Sposta a un altro tavolo» porta con sé il conto e il titolare o un responsabile può fare uno sconto o annullare una voce. Il QR mostra agli ospiti il loro conto.',
      },
      kitchen: {
        title: 'Schermate di cucina, bar e caffè',
        body: 'Ogni postazione vede i propri ordini, i più vecchi per primi. Tocca ciò che è pronto e il cameriere lo vede pronto da portare. Con le portate attive, quelle successive aspettano finché il cameriere non le manda.',
      },
      calls: {
        title: 'Chiamate',
        body: 'Un ospite che scansiona l’adesivo del tavolo può toccare «Chiama il cameriere». La chiamata compare qui, nel browser del cameriere e, con l’app, sul suo telefono. Niente viene inviato a cucina o bar.',
      },
      reservations: {
        title: 'Prenotazioni',
        body: 'Aggiungi una prenotazione con orario, numero di ospiti, un nome e, facoltativamente, telefono, nota e tavolo; segna gli ospiti come seduti, non venuti o annullati. Con la prenotazione online attiva, le richieste degli ospiti aspettano qui: accetta o rifiuta, e l’ospite riceve un’e-mail se ha dato un indirizzo. Un tavolo non viene mai prenotato due volte entro 90 minuti.',
      },
      closing: {
        title: 'Chiusura giornaliera',
        body: 'A fine giornata vedi gli incassi per metodo di pagamento e aliquota IVA (pagamenti online con carta e mance inclusi), conta i contanti nel cassetto rispetto a quanto dovrebbero essere e chiudi la giornata. Chiudere di nuovo la corregge.',
      },
      guestMenu: {
        title: 'Il menu online',
        body: 'Chiunque abbia l’indirizzo o il codice QR può leggere il tuo menu con gli allergeni, finché lo tieni pubblico. Durante un happy hour compare il prezzo più basso con il prezzo di listino barrato.',
      },
      sticker: {
        title: 'Cosa vedono gli ospiti al tavolo',
        body: 'Scansionando l’adesivo del tavolo compaiono il menu e un pulsante «Chiama il cameriere». Con l’ordine dal tavolo attivo nelle Impostazioni, gli ospiti possono ordinare da qui: l’ordine aspetta la conferma del cameriere.',
      },
      guestBill: {
        title: 'Il conto degli ospiti',
        body: 'Il QR del conto mostra l’ordine, cosa deve ancora arrivare, l’IVA, le opzioni di mancia e il totale. Con il pagamento con carta attivo, gli ospiti possono pagare tutto il conto o solo la propria parte (una su più, o un importo) e lasciare una mancia dopo aver pagato. È una panoramica, non uno scontrino fiscale.',
      },
      booking: {
        title: 'Prenotazione online',
        body: 'Con la prenotazione online attiva nelle Impostazioni, gli ospiti scelgono un giorno, la dimensione del gruppo e un orario libero sulla tua pagina di prenotazione e inviano una richiesta a cui rispondi in Prenotazioni. Gruppo massimo, giorni di anticipo e preavviso si impostano nelle Impostazioni.',
      },
      hygiene: {
        title: 'Registri di igiene',
        body: 'Il titolare o un responsabile aggiunge i punti da controllare: frigoriferi, congelatori e banchi caldi con i loro limiti di temperatura, più compiti di pulizia. Il personale registra le temperature due volte al giorno e spunta le pulizie; un valore fuori limite richiede una nota su cosa è stato fatto. Registra le consegne (accetta, o rifiuta con un motivo) e stampa il registro per un’ispezione. Le registrazioni si conservano 2 anni.',
      },
      clock: {
        title: 'Ore di lavoro',
        body: 'Il personale timbra entrata e uscita con il PIN. Ognuno vede il proprio mese; il titolare e i responsabili vedono quelli di tutti, correggono le voci ed esportano un file CSV.',
      },
      rota: {
        title: 'Turni',
        body: 'Pianifica i turni della settimana. Tutti vedono la settimana del team; il titolare e i responsabili aggiungono e cambiano turni e copiano la settimana scorsa su una vuota. Le ore pianificate compaiono accanto a quelle lavorate.',
      },
      giftCards: {
        title: 'Carte regalo',
        body: 'Vendi una carta regalo con un importo e un codice. In cassa inserisci il codice e il suo saldo viene usato per primo; si paga solo il resto. Il denaro venduto compare nella chiusura giornaliera.',
      },
      loyalty: {
        title: 'Carte fedeltà',
        body: 'Nelle Impostazioni imposta i timbri necessari, il conto minimo che ne dà uno e il premio. Crea una carta (un codice e un link per l’ospite), inserisci il codice al pagamento per dare un timbro e consegna il premio quando è piena, a scelta come sconto percentuale sul conto.',
      },
      reports: {
        title: 'Rapporti',
        body: 'Ogni mese: incassi per giorno, più venduti, conti, ciò che hai acquistato accanto a ciò che hai incassato, numeri delle carte fedeltà, pagamenti online con carta e la quota di sostegno. Gli stessi dati sono nelle app del titolare.',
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
      'Todas las pantallas de Venue, en el orden en que las necesitarás. Las imágenes se hicieron en la versión en inglés con datos de ejemplo; las pantallas se ven igual en tu idioma.',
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
      },
      settings: {
        title: 'Ajustes',
        body: 'Recorre la página de arriba abajo: los datos impresos en el justificante de pago (razón social, dirección, número fiscal; no es un ticket fiscal), tu logotipo, las tarjetas de fidelidad, el pago con tarjeta en la mesa con tu propia cuenta de Stripe, el apoyo opcional a DevQuake, pedir desde la mesa, el horario, los correos a los clientes, la happy hour, la propina y las apps conectadas. Los interruptores se guardan solos.',
      },
      menu: {
        title: 'La carta',
        body: 'Construye la carta por categorías. Añade un plato con su precio (IVA incluido), el tipo de IVA, dónde se prepara (cocina, barra o café) y sus alérgenos. Busca un plato, renombra o elimina una categoría y abre «Diseñar e imprimir la carta» para la versión imprimible.',
      },
      design: {
        title: 'Diseñar e imprimir la carta',
        body: 'Elige el formato (A4 o una proporción), la tipografía (doce incluidas o hasta tres propias), hasta cinco imágenes y tus textos. Lo que no cabe pasa solo a otra página. Imprímela o mantenla en línea para tus clientes.',
      },
      tables: {
        title: 'Mesas y pegatinas',
        body: 'Añade tus mesas con sus plazas y da a cada una la zona de un camarero. Imprime la pegatina QR de cada mesa y pégala: el personal la escanea para abrir la mesa, los clientes para ver la carta, llamar al camarero y seguir su cuenta.',
      },
      staff: {
        title: 'Personal',
        body: 'Añade a cada persona con un nombre, un rol (encargado, camarero, barra o cocina) y un PIN de 4 a 6 dígitos. No necesitan cuenta de DevQuake. Un PIN abre las páginas de la sala de su rol, nunca los ajustes.',
      },
      tablets: {
        title: 'Tabletas y teléfonos',
        body: 'Abre esta página en la tableta compartida y elige «Activar este dispositivo como tableta»; el personal entra después con su PIN. Para el teléfono de un camarero, dale un nombre, muestra el código de emparejamiento y escanéalo una vez en la app Venue. Una tableta o un teléfono perdido se puede desactivar aquí al instante.',
      },
      stock: {
        title: 'Existencias y recetas',
        body: 'Anota ingredientes y bebidas con un nivel diario y uno semanal y da a los platos sus recetas. Cada pedido descuenta su receta de las existencias y un plato que se agotó queda no disponible por sí solo. Cuenta las existencias y envía «Qué comprar» a tu lista de la compra.',
      },
      suppliers: {
        title: 'Proveedores y pedidos',
        body: 'Añade proveedores con los ingredientes que entrega cada uno. Haz un pedido (un borrador editable), márcalo como enviado (copia el mensaje o envíalo por correo desde el navegador) y recíbelo: la recepción suma las cantidades a tus existencias, una sola vez.',
      },
      floor: {
        title: 'La sala',
        body: 'Cada mesa de un vistazo: libre, con cuenta abierta o reservada. Busca una mesa y tócala para abrir o continuar su cuenta. Las notificaciones avisan al camarero cuando los clientes llaman o cuando un pago online con tarjeta necesita atención. El menú lateral lleva a todas las páginas del personal; las solicitudes de reserva aparecen como un número.',
      },
      bill: {
        title: 'La cuenta de una mesa',
        body: 'Abre una cuenta, añade lo pedido con la barra de búsqueda (con una nota para la cocina) y marca lo que se ha servido. Cierra con efectivo, tarjeta, otro o una mezcla. «Dividir la cuenta» deja que los clientes paguen por separado, «Mover a otra mesa» lleva la cuenta consigo y el propietario o un encargado puede dar un descuento o anular una línea. El QR muestra a los clientes su cuenta.',
      },
      kitchen: {
        title: 'Pantallas de cocina, barra y café',
        body: 'Cada puesto ve sus pedidos, los más antiguos primero. Toca lo que está hecho y el camarero lo ve listo para servir. Con los pases activados, los siguientes esperan hasta que el camarero los envía.',
      },
      calls: {
        title: 'Llamadas',
        body: 'Un cliente que escanea la pegatina de la mesa puede tocar «Llamar al camarero». La llamada aparece aquí, en el navegador del camarero y, con la app, en su teléfono. No se envía nada a la cocina ni a la barra.',
      },
      reservations: {
        title: 'Reservas',
        body: 'Añade una reserva con la hora, el número de personas, un nombre y, si quieres, teléfono, nota y mesa; marca a los clientes como sentados, no vino o cancelado. Con la reserva online activada, las solicitudes de los clientes esperan aquí: acepta o rechaza, y el cliente recibe un correo si dio una dirección. Una mesa nunca se reserva dos veces en 90 minutos.',
      },
      closing: {
        title: 'Cierre diario',
        body: 'Al final del día ves lo ingresado por método de pago y tipo de IVA (pagos online con tarjeta y propinas incluidos), cuentas el efectivo del cajón frente a lo que debería haber y cierras el día. Cerrar de nuevo lo corrige.',
      },
      guestMenu: {
        title: 'La carta online',
        body: 'Cualquiera con la dirección o el código QR puede leer tu carta con sus alérgenos, mientras la mantengas pública. Durante una happy hour aparece el precio más bajo con el precio de lista tachado.',
      },
      sticker: {
        title: 'Lo que ven los clientes en la mesa',
        body: 'Al escanear la pegatina de la mesa aparecen la carta y un botón «Llamar al camarero». Con pedir desde la mesa activado en Ajustes, los clientes pueden pedir desde aquí: el pedido espera la confirmación del camarero.',
      },
      guestBill: {
        title: 'La cuenta de los clientes',
        body: 'El QR de la cuenta muestra el pedido, lo que aún viene, el IVA, las opciones de propina y el total. Con el pago con tarjeta activado, los clientes pueden pagar toda la cuenta o solo su parte (una de varias, o un importe) y dejar propina después de pagar. Es un resumen, no un ticket fiscal.',
      },
      booking: {
        title: 'Reserva online',
        body: 'Con la reserva online activada en Ajustes, los clientes eligen un día, el tamaño del grupo y una hora libre en tu página de reservas y envían una solicitud que respondes en Reservas. El grupo máximo, los días de antelación y el aviso previo se fijan en Ajustes.',
      },
      hygiene: {
        title: 'Registros de higiene',
        body: 'El propietario o un encargado añade los puntos a controlar: neveras, congeladores y mantenedores calientes con sus límites de temperatura, y tareas de limpieza. El personal registra las temperaturas dos veces al día y marca la limpieza; un valor fuera de rango requiere una nota de lo que se hizo. Registra las entregas (acepta, o rechaza con un motivo) e imprime el registro para una inspección. Los registros se guardan 2 años.',
      },
      clock: {
        title: 'Horas de trabajo',
        body: 'El personal ficha entrada y salida con su PIN. Cada persona ve su propio mes; el propietario y los encargados ven el de todos, corrigen entradas y exportan un archivo CSV.',
      },
      rota: {
        title: 'Turnos',
        body: 'Planifica los turnos de la semana. Todos ven la semana del equipo; el propietario y los encargados añaden y cambian turnos y copian la semana pasada a una vacía. Las horas planificadas aparecen junto a las trabajadas.',
      },
      giftCards: {
        title: 'Tarjetas regalo',
        body: 'Vende una tarjeta regalo con un importe y un código. En caja introduce el código y su saldo se usa primero; solo se paga el resto. El dinero vendido aparece en el cierre diario.',
      },
      loyalty: {
        title: 'Tarjetas de fidelidad',
        body: 'En Ajustes fija los sellos necesarios, la cuenta mínima que da uno y la recompensa. Crea una tarjeta (un código y un enlace para el cliente), introduce su código al pagar para dar un sello y entrega la recompensa cuando esté llena, si quieres como descuento porcentual en la cuenta.',
      },
      reports: {
        title: 'Informes',
        body: 'Cada mes: ingresos por día, lo más vendido, cuentas, lo que compraste junto a lo que ingresaste, cifras de las tarjetas de fidelidad, pagos online con tarjeta y la parte de apoyo. Las mismas cifras están en las apps del propietario.',
      },
      support: {
        title: 'Apoya a DevQuake (opcional)',
        body: 'Puedes elegir una parte de tus ventas netas para apoyar a DevQuake y pagarla con PayPal; es voluntario y Venue funciona igual sin ella. Los locales que apoyan reciben esta página para enviar solicitudes y problemas, con respuesta por correo. Solo está en el sitio web, no en la app de Microsoft Store.',
      },
    },
  },
};

export const manualTexts = defineMessages(en, { de, ro, hu, it, es });
