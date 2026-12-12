import { defineMessages } from './define';

// The optional, voluntary support share (support.*) and its error text (errors.*, merged into the app's errors) (ADR 0011, 0119).

const en = {
  support: {
    title: 'Support DevQuake (optional)',
    hint: 'DevQuake builds and maintains Venue. If you like it, you can give a small share of your sales to help us improve it and keep supporting it for a long time. It is entirely voluntary, off by default, and you can change or stop it at any time. Nothing is taken automatically: this page only works out the amount and links to PayPal.',
    on: 'I want to support DevQuake with a share of my sales',
    percent: 'Share of net sales (%)',
    percentHint: 'For example 1 or 2. At most 10.',
    period: 'How often',
    day: 'Every day',
    month: 'Every month',
    agree:
      'I understand that this is voluntary, that nothing is taken automatically and that I can stop at any time.',
    save: 'Save',
    saved: 'Saved. Thank you!',
    failed: 'That did not work. Please check the share and tick the box.',
    basis: 'Worked out from your net sales (without VAT and tips).',
    currentDay: 'Today: {amount}',
    lastDay: 'Yesterday: {amount}',
    currentMonth: 'This month so far: {amount}',
    lastMonth: 'Last month: {amount}',
    pay: 'Pay with PayPal',
    payNote: 'Please write the name of your venue in the PayPal note, so that we can thank you.',
    reportTitle: 'Support for DevQuake',
    reportLine: '{percent} % of your net sales ({net}): {amount}',
  },
  errors: {
    supportSettings:
      'Check the support share: from 0 to 10 %, daily or monthly, and tick the box that it is voluntary.',
  },
};

export const supportTexts = defineMessages(en, {
  de: {
    support: {
      title: 'DevQuake unterstützen (freiwillig)',
      hint: 'DevQuake entwickelt und pflegt Venue. Wenn es Ihnen gefällt, können Sie einen kleinen Anteil Ihres Umsatzes geben, damit wir es verbessern und langfristig weiter betreuen können. Das ist völlig freiwillig, standardmäßig aus, und Sie können es jederzeit ändern oder beenden. Es wird nichts automatisch abgebucht: Diese Seite rechnet nur den Betrag aus und verlinkt auf PayPal.',
      on: 'Ich möchte DevQuake mit einem Anteil meines Umsatzes unterstützen',
      percent: 'Anteil am Nettoumsatz (%)',
      percentHint: 'Zum Beispiel 1 oder 2. Höchstens 10.',
      period: 'Wie oft',
      day: 'Jeden Tag',
      month: 'Jeden Monat',
      agree:
        'Ich verstehe, dass dies freiwillig ist, dass nichts automatisch abgebucht wird und dass ich jederzeit aufhören kann.',
      save: 'Speichern',
      saved: 'Gespeichert. Vielen Dank!',
      failed: 'Das hat nicht geklappt. Bitte prüfen Sie den Anteil und setzen Sie das Häkchen.',
      basis: 'Berechnet aus Ihrem Nettoumsatz (ohne MwSt. und Trinkgeld).',
      currentDay: 'Heute: {amount}',
      lastDay: 'Gestern: {amount}',
      currentMonth: 'Dieser Monat bisher: {amount}',
      lastMonth: 'Letzter Monat: {amount}',
      pay: 'Mit PayPal bezahlen',
      payNote:
        'Bitte schreiben Sie den Namen Ihres Lokals in die PayPal-Notiz, damit wir uns bedanken können.',
      reportTitle: 'Unterstützung für DevQuake',
      reportLine: '{percent} % Ihres Nettoumsatzes ({net}): {amount}',
    },
    errors: {
      supportSettings:
        'Prüfen Sie den Unterstützungsanteil: 0 bis 10 %, täglich oder monatlich, und setzen Sie das Häkchen für „freiwillig“.',
    },
  },
  ro: {
    support: {
      title: 'Susține DevQuake (opțional)',
      hint: 'DevQuake construiește și întreține Venue. Dacă vă place, puteți oferi o mică parte din vânzări ca să îl îmbunătățim și să îl susținem pe termen lung. Este complet voluntar, dezactivat implicit, și puteți schimba sau opri oricând. Nu se retrage nimic automat: această pagină doar calculează suma și trimite la PayPal.',
      on: 'Vreau să susțin DevQuake cu o parte din vânzările mele',
      percent: 'Parte din vânzările nete (%)',
      percentHint: 'De exemplu 1 sau 2. Cel mult 10.',
      period: 'Cât de des',
      day: 'În fiecare zi',
      month: 'În fiecare lună',
      agree: 'Înțeleg că este voluntar, că nu se retrage nimic automat și că pot înceta oricând.',
      save: 'Salvează',
      saved: 'Salvat. Mulțumim!',
      failed: 'Nu a mers. Verificați partea și bifați căsuța.',
      basis: 'Calculat din vânzările nete (fără TVA și bacșiș).',
      currentDay: 'Azi: {amount}',
      lastDay: 'Ieri: {amount}',
      currentMonth: 'Luna aceasta până acum: {amount}',
      lastMonth: 'Luna trecută: {amount}',
      pay: 'Plătește cu PayPal',
      payNote: 'Vă rugăm să scrieți numele localului în nota PayPal, ca să vă putem mulțumi.',
      reportTitle: 'Susținere pentru DevQuake',
      reportLine: '{percent} % din vânzările nete ({net}): {amount}',
    },
    errors: {
      supportSettings:
        'Verificați partea de susținere: de la 0 la 10 %, zilnic sau lunar, și bifați căsuța că este voluntar.',
    },
  },
  hu: {
    support: {
      title: 'A DevQuake támogatása (nem kötelező)',
      hint: 'A DevQuake fejleszti és karbantartja a Venue-t. Ha tetszik, adhatja forgalma egy kis részét, hogy tovább fejleszthessük és hosszú távon támogathassuk. Teljesen önkéntes, alapból ki van kapcsolva, és bármikor módosíthatja vagy leállíthatja. Semmi sem vonódik le automatikusan: ez az oldal csak kiszámítja az összeget, és a PayPalra mutat.',
      on: 'Szeretném a DevQuake-et a forgalmam egy részével támogatni',
      percent: 'A nettó forgalom aránya (%)',
      percentHint: 'Például 1 vagy 2. Legfeljebb 10.',
      period: 'Milyen gyakran',
      day: 'Minden nap',
      month: 'Minden hónap',
      agree:
        'Tudomásul veszem, hogy ez önkéntes, semmi sem vonódik le automatikusan, és bármikor abbahagyhatom.',
      save: 'Mentés',
      saved: 'Mentve. Köszönjük!',
      failed: 'Nem sikerült. Ellenőrizze az arányt, és jelölje be a négyzetet.',
      basis: 'A nettó forgalomból számolva (áfa és borravaló nélkül).',
      currentDay: 'Ma: {amount}',
      lastDay: 'Tegnap: {amount}',
      currentMonth: 'Ez a hónap eddig: {amount}',
      lastMonth: 'Előző hónap: {amount}',
      pay: 'Fizetés PayPallal',
      payNote: 'Kérjük, írja a vendéglátóhelye nevét a PayPal megjegyzésbe, hogy megköszönhessük.',
      reportTitle: 'Támogatás a DevQuake-nek',
      reportLine: 'A nettó forgalom {percent} %-a ({net}): {amount}',
    },
    errors: {
      supportSettings:
        'Ellenőrizze a támogatási arányt: 0–10 %, naponta vagy havonta, és jelölje be, hogy önkéntes.',
    },
  },
  it: {
    support: {
      title: 'Sostieni DevQuake (facoltativo)',
      hint: 'DevQuake sviluppa e mantiene Venue. Se ti piace, puoi dare una piccola quota dei tuoi incassi per aiutarci a migliorarlo e a sostenerlo a lungo. È del tutto volontario, disattivato in partenza, e puoi cambiarlo o fermarlo quando vuoi. Non viene prelevato nulla in automatico: questa pagina calcola solo l’importo e rimanda a PayPal.',
      on: 'Voglio sostenere DevQuake con una quota dei miei incassi',
      percent: 'Quota dell’incasso netto (%)',
      percentHint: 'Per esempio 1 o 2. Al massimo 10.',
      period: 'Con quale frequenza',
      day: 'Ogni giorno',
      month: 'Ogni mese',
      agree:
        'Capisco che è volontario, che non viene prelevato nulla in automatico e che posso smettere quando voglio.',
      save: 'Salva',
      saved: 'Salvato. Grazie!',
      failed: 'Non ha funzionato. Controlla la quota e spunta la casella.',
      basis: 'Calcolato sull’incasso netto (senza IVA e mance).',
      currentDay: 'Oggi: {amount}',
      lastDay: 'Ieri: {amount}',
      currentMonth: 'Questo mese finora: {amount}',
      lastMonth: 'Mese scorso: {amount}',
      pay: 'Paga con PayPal',
      payNote: 'Scrivi il nome del tuo locale nella nota di PayPal, così possiamo ringraziarti.',
      reportTitle: 'Sostegno a DevQuake',
      reportLine: '{percent} % dell’incasso netto ({net}): {amount}',
    },
    errors: {
      supportSettings:
        'Controlla la quota di sostegno: da 0 a 10 %, giornaliera o mensile, e spunta la casella che è volontario.',
    },
  },
  es: {
    support: {
      title: 'Apoya a DevQuake (opcional)',
      hint: 'DevQuake crea y mantiene Venue. Si te gusta, puedes dar una pequeña parte de tus ventas para ayudarnos a mejorarlo y a mantenerlo durante mucho tiempo. Es totalmente voluntario, está desactivado por defecto y puedes cambiarlo o detenerlo cuando quieras. No se cobra nada automáticamente: esta página solo calcula el importe y enlaza a PayPal.',
      on: 'Quiero apoyar a DevQuake con una parte de mis ventas',
      percent: 'Parte de las ventas netas (%)',
      percentHint: 'Por ejemplo 1 o 2. Como máximo 10.',
      period: 'Con qué frecuencia',
      day: 'Cada día',
      month: 'Cada mes',
      agree:
        'Entiendo que es voluntario, que no se cobra nada automáticamente y que puedo parar cuando quiera.',
      save: 'Guardar',
      saved: 'Guardado. ¡Gracias!',
      failed: 'No ha funcionado. Revisa la parte y marca la casilla.',
      basis: 'Calculado sobre tus ventas netas (sin IVA ni propinas).',
      currentDay: 'Hoy: {amount}',
      lastDay: 'Ayer: {amount}',
      currentMonth: 'Este mes hasta ahora: {amount}',
      lastMonth: 'Mes pasado: {amount}',
      pay: 'Pagar con PayPal',
      payNote:
        'Escribe el nombre de tu local en la nota de PayPal para que podamos darte las gracias.',
      reportTitle: 'Apoyo a DevQuake',
      reportLine: '{percent} % de tus ventas netas ({net}): {amount}',
    },
    errors: {
      supportSettings:
        'Revisa la parte de apoyo: de 0 a 10 %, diaria o mensual, y marca la casilla de que es voluntario.',
    },
  },
});
