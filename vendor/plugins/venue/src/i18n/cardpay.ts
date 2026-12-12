import { defineMessages } from './define';

// Card payments at the table through the venue's own Stripe account (cardpay.*) and their error texts (errors.*, merged into the app's errors) (ADR 0011, 0119).

const en = {
  cardpay: {
    title: 'Card payments at the table (Stripe)',
    hint: 'Guests will be able to pay their bill by card on their phone, through your own Stripe account: the money goes straight to you and DevQuake never holds it. Paste a restricted Stripe API key (Checkout Sessions: write) and the webhook signing secret. They are stored encrypted and never shown again. Paying by card is not switched on yet; for now this only saves your keys.',
    apiKey: 'Restricted API key (rk_…)',
    webhook: 'Webhook signing secret (whsec_…)',
    saved: 'Saved: {hint}',
    notSaved: 'Not saved yet',
    keepHint: 'Leave empty to keep the saved one.',
    modeTest: 'Test mode',
    modeLive: 'Live mode',
    enable: 'Card payments switched on',
    save: 'Save',
    done: 'Saved.',
    remove: 'Remove my keys',
    removeConfirm: 'Remove both keys and switch card payments off?',
    removed: 'Keys removed.',
    failed: 'That did not work. Please check the keys and try again.',
  },
  errors: {
    cardPaySettings:
      'Check the Stripe keys (a restricted key starting rk_ and a webhook secret starting whsec_), and add both before switching card payments on.',
    cardPayNoKey: 'Card payments are not available on this server yet.',
  },
};

export const cardpayTexts = defineMessages(en, {
  de: {
    cardpay: {
      title: 'Kartenzahlung am Tisch (Stripe)',
      hint: 'Gäste können künftig ihre Rechnung mit der Karte auf dem Handy bezahlen, über Ihr eigenes Stripe-Konto: Das Geld geht direkt an Sie, DevQuake hält es nie. Fügen Sie einen eingeschränkten Stripe-API-Schlüssel (Checkout Sessions: Schreiben) und das Webhook-Signaturgeheimnis ein. Sie werden verschlüsselt gespeichert und nie wieder angezeigt. Die Kartenzahlung ist noch nicht eingeschaltet; vorerst speichert dies nur Ihre Schlüssel.',
      apiKey: 'Eingeschränkter API-Schlüssel (rk_…)',
      webhook: 'Webhook-Signaturgeheimnis (whsec_…)',
      saved: 'Gespeichert: {hint}',
      notSaved: 'Noch nicht gespeichert',
      keepHint: 'Leer lassen, um den gespeicherten zu behalten.',
      modeTest: 'Testmodus',
      modeLive: 'Live-Modus',
      enable: 'Kartenzahlung eingeschaltet',
      save: 'Speichern',
      done: 'Gespeichert.',
      remove: 'Meine Schlüssel entfernen',
      removeConfirm: 'Beide Schlüssel entfernen und die Kartenzahlung ausschalten?',
      removed: 'Schlüssel entfernt.',
      failed: 'Das hat nicht geklappt. Bitte prüfen Sie die Schlüssel und versuchen Sie es erneut.',
    },
    errors: {
      cardPaySettings:
        'Prüfen Sie die Stripe-Schlüssel (ein eingeschränkter Schlüssel mit rk_ und ein Webhook-Geheimnis mit whsec_) und tragen Sie beide ein, bevor Sie die Kartenzahlung einschalten.',
      cardPayNoKey: 'Kartenzahlung ist auf diesem Server noch nicht verfügbar.',
    },
  },
  ro: {
    cardpay: {
      title: 'Plata cu cardul la masă (Stripe)',
      hint: 'Oaspeții vor putea plăti nota cu cardul de pe telefon, prin contul dvs. Stripe: banii merg direct la dvs., iar DevQuake nu îi ține niciodată. Lipiți o cheie API Stripe restricționată (Checkout Sessions: scriere) și secretul de semnare al webhook-ului. Sunt stocate criptat și nu se mai afișează. Plata cu cardul nu este încă activată; deocamdată aici doar se salvează cheile.',
      apiKey: 'Cheie API restricționată (rk_…)',
      webhook: 'Secret de semnare webhook (whsec_…)',
      saved: 'Salvat: {hint}',
      notSaved: 'Nesalvat încă',
      keepHint: 'Lăsați gol pentru a păstra cheia salvată.',
      modeTest: 'Mod test',
      modeLive: 'Mod live',
      enable: 'Plata cu cardul activată',
      save: 'Salvează',
      done: 'Salvat.',
      remove: 'Șterge cheile mele',
      removeConfirm: 'Ștergeți ambele chei și opriți plata cu cardul?',
      removed: 'Chei șterse.',
      failed: 'Nu a mers. Verificați cheile și încercați din nou.',
    },
    errors: {
      cardPaySettings:
        'Verificați cheile Stripe (o cheie restricționată care începe cu rk_ și un secret webhook care începe cu whsec_) și adăugați-le pe ambele înainte de a activa plata cu cardul.',
      cardPayNoKey: 'Plata cu cardul nu este încă disponibilă pe acest server.',
    },
  },
  hu: {
    cardpay: {
      title: 'Kártyás fizetés az asztalnál (Stripe)',
      hint: 'A vendégek a jövőben a telefonjukon kártyával fizethetik ki a számlát, a saját Stripe-fiókján keresztül: a pénz közvetlenül Önhöz érkezik, a DevQuake soha nem kezeli. Illesszen be egy korlátozott Stripe API-kulcsot (Checkout Sessions: írás) és a webhook aláírási titkát. Titkosítva tároljuk őket, és soha többé nem mutatjuk meg. A kártyás fizetés még nincs bekapcsolva; egyelőre csak a kulcsokat menti.',
      apiKey: 'Korlátozott API-kulcs (rk_…)',
      webhook: 'Webhook aláírási titok (whsec_…)',
      saved: 'Mentve: {hint}',
      notSaved: 'Még nincs mentve',
      keepHint: 'Hagyja üresen a mentett megtartásához.',
      modeTest: 'Teszt mód',
      modeLive: 'Éles mód',
      enable: 'Kártyás fizetés bekapcsolva',
      save: 'Mentés',
      done: 'Mentve.',
      remove: 'Kulcsaim törlése',
      removeConfirm: 'Törli mindkét kulcsot és kikapcsolja a kártyás fizetést?',
      removed: 'Kulcsok törölve.',
      failed: 'Nem sikerült. Ellenőrizze a kulcsokat, és próbálja újra.',
    },
    errors: {
      cardPaySettings:
        'Ellenőrizze a Stripe-kulcsokat (rk_-val kezdődő korlátozott kulcs és whsec_-kel kezdődő webhook-titok), és mindkettőt adja meg a kártyás fizetés bekapcsolása előtt.',
      cardPayNoKey: 'A kártyás fizetés ezen a szerveren még nem érhető el.',
    },
  },
  it: {
    cardpay: {
      title: 'Pagamento con carta al tavolo (Stripe)',
      hint: 'Gli ospiti potranno pagare il conto con la carta dal telefono, tramite il tuo account Stripe: il denaro arriva direttamente a te e DevQuake non lo tiene mai. Incolla una chiave API Stripe con restrizioni (Checkout Sessions: scrittura) e il segreto di firma del webhook. Vengono salvati cifrati e non più mostrati. Il pagamento con carta non è ancora attivo; per ora qui si salvano solo le chiavi.',
      apiKey: 'Chiave API con restrizioni (rk_…)',
      webhook: 'Segreto di firma del webhook (whsec_…)',
      saved: 'Salvata: {hint}',
      notSaved: 'Non ancora salvata',
      keepHint: 'Lascia vuoto per mantenere quella salvata.',
      modeTest: 'Modalità test',
      modeLive: 'Modalità live',
      enable: 'Pagamento con carta attivo',
      save: 'Salva',
      done: 'Salvato.',
      remove: 'Rimuovi le mie chiavi',
      removeConfirm: 'Rimuovere entrambe le chiavi e disattivare il pagamento con carta?',
      removed: 'Chiavi rimosse.',
      failed: 'Non ha funzionato. Controlla le chiavi e riprova.',
    },
    errors: {
      cardPaySettings:
        'Controlla le chiavi Stripe (una chiave con restrizioni che inizia con rk_ e un segreto webhook che inizia con whsec_) e inseriscile entrambe prima di attivare il pagamento con carta.',
      cardPayNoKey: 'Il pagamento con carta non è ancora disponibile su questo server.',
    },
  },
  es: {
    cardpay: {
      title: 'Pago con tarjeta en la mesa (Stripe)',
      hint: 'Los clientes podrán pagar su cuenta con tarjeta desde el móvil, con tu propia cuenta de Stripe: el dinero va directo a ti y DevQuake nunca lo retiene. Pega una clave de API de Stripe restringida (Checkout Sessions: escritura) y el secreto de firma del webhook. Se guardan cifrados y no se vuelven a mostrar. El pago con tarjeta aún no está activado; por ahora esto solo guarda tus claves.',
      apiKey: 'Clave de API restringida (rk_…)',
      webhook: 'Secreto de firma del webhook (whsec_…)',
      saved: 'Guardada: {hint}',
      notSaved: 'Aún sin guardar',
      keepHint: 'Déjalo vacío para conservar la guardada.',
      modeTest: 'Modo de prueba',
      modeLive: 'Modo real',
      enable: 'Pago con tarjeta activado',
      save: 'Guardar',
      done: 'Guardado.',
      remove: 'Quitar mis claves',
      removeConfirm: '¿Quitar ambas claves y desactivar el pago con tarjeta?',
      removed: 'Claves quitadas.',
      failed: 'No ha funcionado. Revisa las claves e inténtalo de nuevo.',
    },
    errors: {
      cardPaySettings:
        'Revisa las claves de Stripe (una clave restringida que empiece por rk_ y un secreto de webhook que empiece por whsec_) y añade ambas antes de activar el pago con tarjeta.',
      cardPayNoKey: 'El pago con tarjeta aún no está disponible en este servidor.',
    },
  },
});
