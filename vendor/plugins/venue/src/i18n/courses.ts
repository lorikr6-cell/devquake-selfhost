import { defineMessages } from './define';

// Courses (courses.*) and the error text (errors.*, merged into the app's errors): the waiter sends each course (ADR 0011).

const en = {
  courses: {
    settingLabel: 'The waiter sends each course',
    settingHint:
      'Give each dish a course (starters, mains, desserts). The kitchen and bar then see a course only after the waiter taps “Send next course” at the table; later courses are listed as held.',
    settingOn: 'Courses are on.',
    settingOff: 'Courses are off.',
    failed: 'That did not work. Please try again.',
    course0: 'No course (goes at once)',
    course1: 'Starters',
    course2: 'Main courses',
    course3: 'Desserts',
    itemCourse: 'Course',
    itemCourseHint: 'Used when courses are on.',
    sendNext: 'Send next course: {course}',
    sent: '{course} sent to the kitchen and bar.',
    held: 'Held',
    heldFor: 'Held: {course}',
    heldOnly: 'Nothing to make yet',
    lineHeld: 'held',
  },
  errors: {
    noCourse: 'No course is waiting to be sent.',
  },
};

export const coursesTexts = defineMessages(en, {
  de: {
    courses: {
      settingLabel: 'Der Kellner schickt jeden Gang',
      settingHint:
        'Gib jedem Gericht einen Gang (Vorspeisen, Hauptgänge, Desserts). Küche und Bar sehen einen Gang erst, wenn der Kellner am Tisch „Nächsten Gang schicken“ tippt; spätere Gänge werden als zurückgehalten aufgeführt.',
      settingOn: 'Gänge sind eingeschaltet.',
      settingOff: 'Gänge sind ausgeschaltet.',
      failed: 'Das hat nicht geklappt. Bitte versuche es noch einmal.',
      course0: 'Kein Gang (sofort)',
      course1: 'Vorspeisen',
      course2: 'Hauptgänge',
      course3: 'Desserts',
      itemCourse: 'Gang',
      itemCourseHint: 'Wird verwendet, wenn Gänge eingeschaltet sind.',
      sendNext: 'Nächsten Gang schicken: {course}',
      sent: '{course} an Küche und Bar geschickt.',
      held: 'Zurückgehalten',
      heldFor: 'Zurückgehalten: {course}',
      heldOnly: 'Noch nichts zuzubereiten',
      lineHeld: 'zurückgehalten',
    },
    errors: {
      noCourse: 'Es wartet kein Gang darauf, geschickt zu werden.',
    },
  },
  ro: {
    courses: {
      settingLabel: 'Ospătarul trimite fiecare fel',
      settingHint:
        'Dă fiecărui preparat un fel (aperitive, feluri principale, deserturi). Bucătăria și barul văd un fel abia după ce ospătarul apasă „Trimite felul următor” la masă; felurile următoare apar ca reținute.',
      settingOn: 'Felurile sunt activate.',
      settingOff: 'Felurile sunt dezactivate.',
      failed: 'Nu a mers. Încearcă din nou.',
      course0: 'Fără fel (pleacă imediat)',
      course1: 'Aperitive',
      course2: 'Feluri principale',
      course3: 'Deserturi',
      itemCourse: 'Fel',
      itemCourseHint: 'Se folosește când felurile sunt activate.',
      sendNext: 'Trimite felul următor: {course}',
      sent: '{course} trimis la bucătărie și la bar.',
      held: 'Reținut',
      heldFor: 'Reținut: {course}',
      heldOnly: 'Încă nu este nimic de preparat',
      lineHeld: 'reținut',
    },
    errors: {
      noCourse: 'Niciun fel nu așteaptă să fie trimis.',
    },
  },
  hu: {
    courses: {
      settingLabel: 'A pincér küldi ki az egyes fogásokat',
      settingHint:
        'Adj minden ételnek fogást (előétel, főétel, desszert). A konyha és a pult csak akkor látja a fogást, ha a pincér az asztalnál megnyomja a „Következő fogás küldése” gombot; a későbbi fogások visszatartottként szerepelnek.',
      settingOn: 'A fogások be vannak kapcsolva.',
      settingOff: 'A fogások ki vannak kapcsolva.',
      failed: 'Ez nem sikerült. Próbáld újra.',
      course0: 'Nincs fogás (azonnal megy)',
      course1: 'Előételek',
      course2: 'Főételek',
      course3: 'Desszertek',
      itemCourse: 'Fogás',
      itemCourseHint: 'Akkor érvényes, ha a fogások be vannak kapcsolva.',
      sendNext: 'Következő fogás küldése: {course}',
      sent: '{course} elküldve a konyhának és a pultnak.',
      held: 'Visszatartva',
      heldFor: 'Visszatartva: {course}',
      heldOnly: 'Még nincs mit elkészíteni',
      lineHeld: 'visszatartva',
    },
    errors: {
      noCourse: 'Nincs elküldésre váró fogás.',
    },
  },
  it: {
    courses: {
      settingLabel: 'Il cameriere invia ogni portata',
      settingHint:
        'Assegna a ogni piatto una portata (antipasti, piatti principali, dolci). Cucina e bar vedono una portata solo dopo che il cameriere tocca «Invia la portata successiva» al tavolo; le portate successive sono elencate come in attesa.',
      settingOn: 'Le portate sono attive.',
      settingOff: 'Le portate sono disattivate.',
      failed: 'Non ha funzionato. Riprova.',
      course0: 'Nessuna portata (parte subito)',
      course1: 'Antipasti',
      course2: 'Piatti principali',
      course3: 'Dolci',
      itemCourse: 'Portata',
      itemCourseHint: 'Vale quando le portate sono attive.',
      sendNext: 'Invia la portata successiva: {course}',
      sent: '{course} inviata a cucina e bar.',
      held: 'In attesa',
      heldFor: 'In attesa: {course}',
      heldOnly: 'Ancora niente da preparare',
      lineHeld: 'in attesa',
    },
    errors: {
      noCourse: 'Nessuna portata aspetta di essere inviata.',
    },
  },
  es: {
    courses: {
      settingLabel: 'El camarero envía cada tiempo',
      settingHint:
        'Asigna a cada plato un tiempo (entrantes, principales, postres). La cocina y la barra ven un tiempo solo cuando el camarero toca «Enviar el siguiente tiempo» en la mesa; los siguientes aparecen como retenidos.',
      settingOn: 'Los tiempos están activados.',
      settingOff: 'Los tiempos están desactivados.',
      failed: 'No funcionó. Inténtalo de nuevo.',
      course0: 'Sin tiempo (sale ya)',
      course1: 'Entrantes',
      course2: 'Platos principales',
      course3: 'Postres',
      itemCourse: 'Tiempo',
      itemCourseHint: 'Se usa cuando los tiempos están activados.',
      sendNext: 'Enviar el siguiente tiempo: {course}',
      sent: '{course} enviado a cocina y barra.',
      held: 'Retenido',
      heldFor: 'Retenido: {course}',
      heldOnly: 'Aún no hay nada que preparar',
      lineHeld: 'retenido',
    },
    errors: {
      noCourse: 'Ningún tiempo espera ser enviado.',
    },
  },
});
