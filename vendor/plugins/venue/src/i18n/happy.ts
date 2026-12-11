import { defineMessages } from './define';

// Happy hours (happy.*) and their error texts (errors.*, merged into the app's errors) (ADR 0011).

const en = {
  happy: {
    title: 'Happy hours',
    hint: "A percentage off the whole menu or one category at set times. The price is fixed when a dish is added to a bill, in the venue's own clock.",
    zone: 'Time zone of the venue',
    zoneHint:
      'Your own time zone is suggested. The rules follow this clock, on every tablet and phone.',
    name: 'Name',
    days: 'Days',
    from: 'From',
    to: 'Until',
    percent: 'Discount (%)',
    scope: 'Applies to',
    all: 'The whole menu',
    add: 'Add a rule',
    remove: 'Remove',
    none: 'No happy hours yet.',
    save: 'Save happy hours',
    saved: 'Happy hours saved.',
    failed: 'That did not work. Please try again.',
    defaultName: 'Happy hour',
    was: 'was {price}',
    now: 'Happy hour',
  },
  errors: {
    happyBad:
      'Check the happy hours: every rule needs a name, a day, a start before its end and a discount between 1 and 90 %.',
    happyTooMany: 'At most 10 happy-hour rules.',
    happyZone: 'That time zone is not known.',
  },
};

export const happyTexts = defineMessages(en, {
  de: {
    happy: {
      title: 'Happy Hour',
      hint: 'Ein Prozentsatz Rabatt auf die ganze Karte oder eine Kategorie zu festen Zeiten. Der Preis steht fest, wenn ein Gericht zur Rechnung hinzugefügt wird, nach der Uhr des Lokals.',
      zone: 'Zeitzone des Lokals',
      zoneHint:
        'Deine eigene Zeitzone wird vorgeschlagen. Die Regeln folgen dieser Uhr, auf jedem Tablet und Handy.',
      name: 'Name',
      days: 'Tage',
      from: 'Von',
      to: 'Bis',
      percent: 'Rabatt (%)',
      scope: 'Gilt für',
      all: 'Die ganze Karte',
      add: 'Regel hinzufügen',
      remove: 'Entfernen',
      none: 'Noch keine Happy Hour.',
      save: 'Happy Hour speichern',
      saved: 'Happy Hour gespeichert.',
      failed: 'Das hat nicht geklappt. Bitte versuche es noch einmal.',
      defaultName: 'Happy Hour',
      was: 'statt {price}',
      now: 'Happy Hour',
    },
    errors: {
      happyBad:
        'Prüfe die Happy Hour: Jede Regel braucht einen Namen, einen Tag, einen Beginn vor dem Ende und einen Rabatt zwischen 1 und 90 %.',
      happyTooMany: 'Höchstens 10 Happy-Hour-Regeln.',
      happyZone: 'Diese Zeitzone ist nicht bekannt.',
    },
  },
  ro: {
    happy: {
      title: 'Happy hour',
      hint: 'Un procent de reducere la tot meniul sau la o categorie, la anumite ore. Prețul se fixează când un preparat este adăugat pe notă, după ceasul localului.',
      zone: 'Fusul orar al localului',
      zoneHint:
        'Îți sugerăm propriul fus orar. Regulile urmează acest ceas, pe fiecare tabletă și telefon.',
      name: 'Nume',
      days: 'Zile',
      from: 'De la',
      to: 'Până la',
      percent: 'Reducere (%)',
      scope: 'Se aplică la',
      all: 'Tot meniul',
      add: 'Adaugă o regulă',
      remove: 'Elimină',
      none: 'Încă nu există happy hour.',
      save: 'Salvează happy hour',
      saved: 'Happy hour salvat.',
      failed: 'Nu a mers. Încearcă din nou.',
      defaultName: 'Happy hour',
      was: 'era {price}',
      now: 'Happy hour',
    },
    errors: {
      happyBad:
        'Verifică happy hour: fiecare regulă are nevoie de un nume, o zi, un început înainte de sfârșit și o reducere între 1 și 90 %.',
      happyTooMany: 'Cel mult 10 reguli de happy hour.',
      happyZone: 'Fusul orar nu este cunoscut.',
    },
  },
  hu: {
    happy: {
      title: 'Happy hour',
      hint: 'Százalékos kedvezmény az egész étlapra vagy egy kategóriára megadott időszakokban. Az ár akkor rögzül, amikor egy tétel a számlára kerül, a hely saját órája szerint.',
      zone: 'A hely időzónája',
      zoneHint:
        'A saját időzónádat javasoljuk. A szabályok ezt az órát követik, minden táblagépen és telefonon.',
      name: 'Név',
      days: 'Napok',
      from: 'Ettől',
      to: 'Eddig',
      percent: 'Kedvezmény (%)',
      scope: 'Érvényes',
      all: 'Az egész étlap',
      add: 'Szabály hozzáadása',
      remove: 'Eltávolítás',
      none: 'Még nincs happy hour.',
      save: 'Happy hour mentése',
      saved: 'A happy hour mentve.',
      failed: 'Nem sikerült. Kérjük, próbáld újra.',
      defaultName: 'Happy hour',
      was: 'eredetileg {price}',
      now: 'Happy hour',
    },
    errors: {
      happyBad:
        'Ellenőrizd a happy hourt: minden szabályhoz név, nap, a végénél korábbi kezdés és 1 és 90 % közötti kedvezmény kell.',
      happyTooMany: 'Legfeljebb 10 happy hour szabály.',
      happyZone: 'Ez az időzóna nem ismert.',
    },
  },
  it: {
    happy: {
      title: 'Happy hour',
      hint: "Una percentuale di sconto su tutto il menu o su una categoria in orari stabiliti. Il prezzo si fissa quando un piatto viene aggiunto al conto, secondo l'orologio del locale.",
      zone: 'Fuso orario del locale',
      zoneHint:
        'Ti suggeriamo il tuo fuso orario. Le regole seguono questo orologio, su ogni tablet e telefono.',
      name: 'Nome',
      days: 'Giorni',
      from: 'Dalle',
      to: 'Alle',
      percent: 'Sconto (%)',
      scope: 'Vale per',
      all: 'Tutto il menu',
      add: 'Aggiungi una regola',
      remove: 'Rimuovi',
      none: 'Nessuna happy hour per ora.',
      save: 'Salva happy hour',
      saved: 'Happy hour salvata.',
      failed: 'Non ha funzionato. Riprova.',
      defaultName: 'Happy hour',
      was: 'prima {price}',
      now: 'Happy hour',
    },
    errors: {
      happyBad:
        'Controlla la happy hour: ogni regola richiede un nome, un giorno, un inizio prima della fine e uno sconto tra 1 e 90 %.',
      happyTooMany: 'Al massimo 10 regole di happy hour.',
      happyZone: 'Questo fuso orario non è noto.',
    },
  },
  es: {
    happy: {
      title: 'Happy hour',
      hint: 'Un porcentaje de descuento en toda la carta o en una categoría a ciertas horas. El precio se fija cuando se añade un plato a la cuenta, según el reloj del local.',
      zone: 'Zona horaria del local',
      zoneHint:
        'Te sugerimos tu propia zona horaria. Las reglas siguen este reloj, en cada tableta y teléfono.',
      name: 'Nombre',
      days: 'Días',
      from: 'Desde',
      to: 'Hasta',
      percent: 'Descuento (%)',
      scope: 'Se aplica a',
      all: 'Toda la carta',
      add: 'Añadir una regla',
      remove: 'Quitar',
      none: 'Aún no hay happy hour.',
      save: 'Guardar happy hour',
      saved: 'Happy hour guardada.',
      failed: 'No ha funcionado. Inténtalo de nuevo.',
      defaultName: 'Happy hour',
      was: 'antes {price}',
      now: 'Happy hour',
    },
    errors: {
      happyBad:
        'Revisa la happy hour: cada regla necesita un nombre, un día, un inicio anterior al final y un descuento entre 1 y 90 %.',
      happyTooMany: 'Como máximo 10 reglas de happy hour.',
      happyZone: 'Esa zona horaria no se conoce.',
    },
  },
});
