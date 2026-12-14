import { getLocales, useLocales, type Locale } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getSetting, setSetting } from '@/db/settings';

/**
 * Texts of the app in the three languages of the knowledge-base website. English is the key: a text
 * with no translation is shown in English. Placeholders like {name} are filled in from `vars`.
 */
export type Lang = 'en' | 'sr' | 'es';
/** What the user chose in Settings; "auto" follows the language of the phone */
export type LanguageSetting = 'auto' | Lang;

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'sr', label: 'Srpski' },
  { code: 'es', label: 'Español' },
];

type Vars = Record<string, string | number>;

const SR: Record<string, string> = {
  "Questions":
    "Pitanja",
  "Settings":
    "Podešavanja",
  "Logged in as {name}":
    "Prijavljeni ste kao {name}",
  "Log out":
    "Odjava",
  "Name":
    "Ime",
  "Your name":
    "Vaše ime",
  "E-mail":
    "Email",
  "Password":
    "Lozinka",
  "At least {n} characters":
    "Najmanje {n} znakova",
  "Workspace":
    "Radni prostor",
  "Every account belongs to a workspace.":
    "Svaki nalog pripada jednom radnom prostoru.",
  "Create a new workspace":
    "Napravi novi radni prostor",
  "You become its owner and can add members on the website.":
    "Postajete njegov vlasnik i možete dodavati članove na veb sajtu.",
  "I was added to a workspace":
    "Već sam dodat/a u radni prostor",
  "Sign up with the e-mail the workspace owner entered for you.":
    "Registrujte se email adresom koju je vlasnik radnog prostora uneo za vas.",
  "Workspace name":
    "Naziv radnog prostora",
  "Creating account…":
    "Pravljenje naloga…",
  "Create account":
    "Napravi nalog",
  "Logging in…":
    "Prijavljivanje…",
  "Log in":
    "Prijava",
  "Send the confirmation link again":
    "Pošalji ponovo link za potvrdu",
  "I already have an account":
    "Već imam nalog",
  "Demo account": "Demo nalog",
  "A shared account for trying the app. On the Questions tab, \"Continue as Demo User\" logs in with it.":
    "Zajednički nalog za isprobavanje aplikacije. Na kartici Pitanja, „Nastavi kao demo korisnik“ prijavljuje vas sa njim.",
  "Continue as Demo User": "Nastavi kao demo korisnik",
  "First time here? Sign up":
    "Prvi put ste ovde? Registrujte se",
  "Wrong e-mail or password":
    "Pogrešan email ili lozinka",
  "Enter your e-mail and password":
    "Unesite email i lozinku",
  "Enter your name":
    "Unesite svoje ime",
  "The password must have at least {n} characters":
    "Lozinka mora imati najmanje {n} znakova",
  "Enter a name for your workspace":
    "Unesite naziv radnog prostora",
  "We sent a confirmation link to {email}. Open it, then log in here.":
    "Poslali smo link za potvrdu na {email}. Otvorite ga, pa se prijavite ovde.",
  "You are not in a workspace yet. Create one here, or ask the owner of a workspace to add your e-mail as a member and then log in again.":
    "Još niste ni u jednom radnom prostoru. Napravite ga ovde, ili zamolite vlasnika radnog prostora da doda vaš email kao člana, pa se ponovo prijavite.",
  "Creating…":
    "Pravljenje…",
  "Create a workspace":
    "Napravi radni prostor",
  "Question":
    "Pitanje",
  "No matching questions.":
    "Nema odgovarajućih pitanja.",
  "Answer":
    "Odgovor",
  "Choose a question to see its answer.":
    "Izaberite pitanje da vidite odgovor.",
  "This question has no answer yet.":
    "Ovo pitanje još nema odgovor.",
  "Please log in again":
    "Prijavite se ponovo",
  "Confirm your e-mail address first":
    "Prvo potvrdite svoju email adresu",
  "The server returned HTTP {status}":
    "Server je vratio HTTP {status}",
  "Name is required":
    "Ime je obavezno",
  "Language":
    "Jezik",
  "Automatic ({language})":
    "Automatski ({language})",
  "Automatic follows the language of the phone.":
    "Automatski prati jezik telefona.",
  "Online":
    "Online",
  "The app works online: questions and answers are read from the knowledge base of your workspace, so the phone needs an internet connection. Every user has an account and is a member of a workspace.":
    "Aplikacija radi online: pitanja i odgovori se čitaju iz baze znanja vašeg radnog prostora, pa je telefonu potrebna internet veza. Svaki korisnik ima nalog i član je nekog radnog prostora.",
  "Account":
    "Nalog",
  "Loading…":
    "Učitavanje…",
  "Not logged in. Log in or sign up on the Questions tab.":
    "Niste prijavljeni. Prijavite se ili registrujte na kartici Pitanja.",
  "Workspace: {name} ({role})":
    "Radni prostor: {name} ({role})",
  "owner":
    "vlasnik",
  "member":
    "član",
  "Not in a workspace yet. Create one on the Questions tab.":
    "Još niste u radnom prostoru. Napravite ga na kartici Pitanja.",
  "Manage workspace members on the website":
    "Upravljajte članovima radnog prostora na veb sajtu",
  "The owner of a workspace adds members by e-mail on the website. A member joins by signing up with that e-mail.":
    "Vlasnik radnog prostora dodaje članove po email adresi na veb sajtu. Član se pridružuje registracijom sa tom email adresom.",
  "Delete my account":
    "Obriši moj nalog",
  "Open in another tab":
    "Otvoreno u drugoj kartici",
  "Database error":
    "Greška baze podataka",
  "This app is already open in another browser tab. Close the other tab, then reload.":
    "Aplikacija je već otvorena u drugoj kartici pregledača. Zatvorite drugu karticu, pa učitajte ponovo.",
  "Reload":
    "Učitaj ponovo",
  "Try again":
    "Pokušaj ponovo",
  // Error messages of the knowledge-base server
  "Wrong email or password":
    "Pogrešan email ili lozinka",
  "Enter a valid email address":
    "Unesite ispravnu email adresu",
  "Password must be at least 8 characters":
    "Lozinka mora imati najmanje 8 znakova",
  "An account with this email already exists":
    "Nalog sa ovom email adresom već postoji",
  "Email address is not confirmed":
    "Email adresa nije potvrđena",
  "Could not send the email. Try again later":
    "Slanje email poruke nije uspelo. Pokušajte kasnije",
  "Email sending is not set up on this server":
    "Slanje email poruka nije podešeno na ovom serveru",
  "Failed to sign in":
    "Prijava nije uspela",
  "This link is not valid or has expired":
    "Ovaj link nije ispravan ili je istekao",
  "Not authenticated":
    "Niste prijavljeni",
  "Workspace name is required":
    "Naziv radnog prostora je obavezan",
  "A workspace member cannot create a workspace":
    "Član radnog prostora ne može da napravi radni prostor",
  "You are already in a workspace":
    "Već ste u radnom prostoru",
  "Failed to search questions":
    "Pretraga pitanja nije uspela",
  "Question not found":
    "Pitanje nije pronađeno",
  "Failed to load assigned answers":
    "Učitavanje dodeljenih odgovora nije uspelo",
  "Failed to load the workspace":
    "Učitavanje radnog prostora nije uspelo",
};

const ES: Record<string, string> = {
  "Questions":
    "Preguntas",
  "Settings":
    "Ajustes",
  "Logged in as {name}":
    "Sesión iniciada como {name}",
  "Log out":
    "Cerrar sesión",
  "Name":
    "Nombre",
  "Your name":
    "Su nombre",
  "E-mail":
    "Correo electrónico",
  "Password":
    "Contraseña",
  "At least {n} characters":
    "Al menos {n} caracteres",
  "Workspace":
    "Espacio de trabajo",
  "Every account belongs to a workspace.":
    "Cada cuenta pertenece a un espacio de trabajo.",
  "Create a new workspace":
    "Crear un espacio de trabajo nuevo",
  "You become its owner and can add members on the website.":
    "Usted será el propietario y podrá añadir miembros en el sitio web.",
  "I was added to a workspace":
    "Me añadieron a un espacio de trabajo",
  "Sign up with the e-mail the workspace owner entered for you.":
    "Regístrese con el correo que el propietario del espacio de trabajo introdujo para usted.",
  "Workspace name":
    "Nombre del espacio de trabajo",
  "Creating account…":
    "Creando cuenta…",
  "Create account":
    "Crear cuenta",
  "Logging in…":
    "Iniciando sesión…",
  "Log in":
    "Iniciar sesión",
  "Send the confirmation link again":
    "Enviar de nuevo el enlace de confirmación",
  "I already have an account":
    "Ya tengo una cuenta",
  "Demo account": "Cuenta de demostración",
  "A shared account for trying the app. On the Questions tab, \"Continue as Demo User\" logs in with it.":
    "Una cuenta compartida para probar la aplicación. En la pestaña Preguntas, «Continuar como usuario de demostración» inicia sesión con ella.",
  "Continue as Demo User": "Continuar como usuario de demostración",
  "First time here? Sign up":
    "¿Primera vez aquí? Regístrese",
  "Wrong e-mail or password":
    "Correo electrónico o contraseña incorrectos",
  "Enter your e-mail and password":
    "Introduzca su correo electrónico y contraseña",
  "Enter your name":
    "Introduzca su nombre",
  "The password must have at least {n} characters":
    "La contraseña debe tener al menos {n} caracteres",
  "Enter a name for your workspace":
    "Introduzca un nombre para su espacio de trabajo",
  "We sent a confirmation link to {email}. Open it, then log in here.":
    "Hemos enviado un enlace de confirmación a {email}. Ábralo y luego inicie sesión aquí.",
  "You are not in a workspace yet. Create one here, or ask the owner of a workspace to add your e-mail as a member and then log in again.":
    "Aún no está en ningún espacio de trabajo. Cree uno aquí, o pida al propietario de un espacio de trabajo que añada su correo como miembro y vuelva a iniciar sesión.",
  "Creating…":
    "Creando…",
  "Create a workspace":
    "Crear un espacio de trabajo",
  "Question":
    "Pregunta",
  "No matching questions.":
    "No hay preguntas coincidentes.",
  "Answer":
    "Respuesta",
  "Choose a question to see its answer.":
    "Elija una pregunta para ver su respuesta.",
  "This question has no answer yet.":
    "Esta pregunta aún no tiene respuesta.",
  "Please log in again":
    "Vuelva a iniciar sesión",
  "Confirm your e-mail address first":
    "Confirme primero su dirección de correo",
  "The server returned HTTP {status}":
    "El servidor devolvió HTTP {status}",
  "Name is required":
    "El nombre es obligatorio",
  "Language":
    "Idioma",
  "Automatic ({language})":
    "Automático ({language})",
  "Automatic follows the language of the phone.":
    "Automático sigue el idioma del teléfono.",
  "Online":
    "En línea",
  "The app works online: questions and answers are read from the knowledge base of your workspace, so the phone needs an internet connection. Every user has an account and is a member of a workspace.":
    "La aplicación funciona en línea: las preguntas y respuestas se leen de la base de conocimiento de su espacio de trabajo, por lo que el teléfono necesita conexión a internet. Cada usuario tiene una cuenta y es miembro de un espacio de trabajo.",
  "Account":
    "Cuenta",
  "Loading…":
    "Cargando…",
  "Not logged in. Log in or sign up on the Questions tab.":
    "No ha iniciado sesión. Inicie sesión o regístrese en la pestaña Preguntas.",
  "Workspace: {name} ({role})":
    "Espacio de trabajo: {name} ({role})",
  "owner":
    "propietario",
  "member":
    "miembro",
  "Not in a workspace yet. Create one on the Questions tab.":
    "Aún no está en un espacio de trabajo. Cree uno en la pestaña Preguntas.",
  "Manage workspace members on the website":
    "Gestionar los miembros del espacio de trabajo en el sitio web",
  "The owner of a workspace adds members by e-mail on the website. A member joins by signing up with that e-mail.":
    "El propietario de un espacio de trabajo añade miembros por correo electrónico en el sitio web. Un miembro se une registrándose con ese correo.",
  "Delete my account":
    "Eliminar mi cuenta",
  "Open in another tab":
    "Abierta en otra pestaña",
  "Database error":
    "Error de la base de datos",
  "This app is already open in another browser tab. Close the other tab, then reload.":
    "Esta aplicación ya está abierta en otra pestaña del navegador. Cierre la otra pestaña y recargue.",
  "Reload":
    "Recargar",
  "Try again":
    "Reintentar",
  // Error messages of the knowledge-base server
  "Wrong email or password":
    "Correo electrónico o contraseña incorrectos",
  "Enter a valid email address":
    "Introduzca una dirección de correo válida",
  "Password must be at least 8 characters":
    "La contraseña debe tener al menos 8 caracteres",
  "An account with this email already exists":
    "Ya existe una cuenta con este correo electrónico",
  "Email address is not confirmed":
    "La dirección de correo no está confirmada",
  "Could not send the email. Try again later":
    "No se pudo enviar el correo. Inténtelo más tarde",
  "Email sending is not set up on this server":
    "El envío de correo no está configurado en este servidor",
  "Failed to sign in":
    "No se pudo iniciar sesión",
  "This link is not valid or has expired":
    "Este enlace no es válido o ha caducado",
  "Not authenticated":
    "No ha iniciado sesión",
  "Workspace name is required":
    "El nombre del espacio de trabajo es obligatorio",
  "A workspace member cannot create a workspace":
    "Un miembro de un espacio de trabajo no puede crear otro",
  "You are already in a workspace":
    "Ya está en un espacio de trabajo",
  "Failed to search questions":
    "No se pudo buscar en las preguntas",
  "Question not found":
    "Pregunta no encontrada",
  "Failed to load assigned answers":
    "No se pudieron cargar las respuestas asignadas",
  "Failed to load the workspace":
    "No se pudo cargar el espacio de trabajo",
};

const TRANSLATIONS: Record<Lang, Record<string, string>> = { en: {}, sr: SR, es: ES };

export function translate(lang: Lang, text: string, vars?: Vars) {
  const template = TRANSLATIONS[lang][text] ?? text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/** The first language in the phone's list that the app has, else English */
function deviceLanguage(locales: Locale[]): Lang {
  for (const locale of locales) {
    const match = LANGUAGES.find((language) => language.code === locale.languageCode);
    if (match) return match.code;
  }
  return 'en';
}

// The language in use, for code outside React components (API client, alerts, error messages)
let currentLang: Lang = deviceLanguage(getLocales());

export function getCurrentLang() {
  return currentLang;
}

/** Translates into the language in use; inside components prefer `useI18n().t`, which re-renders */
export function tr(text: string, vars?: Vars) {
  return translate(currentLang, text, vars);
}

type I18n = {
  lang: Lang;
  /** The language of the phone, shown next to "Automatic" */
  deviceLang: Lang;
  setting: LanguageSetting;
  setSetting: (setting: LanguageSetting) => void;
  t: (text: string, vars?: Vars) => string;
};

const I18nContext = createContext<I18n | null>(null);

function isLanguageSetting(value: string): value is LanguageSetting {
  return value === 'auto' || LANGUAGES.some((language) => language.code === value);
}

/** Must be inside SQLiteProvider: the chosen language is kept in the settings table */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const deviceLang = deviceLanguage(useLocales());
  const [setting, setSettingState] = useState<LanguageSetting>('auto');

  useEffect(() => {
    getSetting(db, 'language').then((saved) => {
      if (isLanguageSetting(saved)) setSettingState(saved);
    });
  }, [db]);

  const lang = setting === 'auto' ? deviceLang : setting;
  // For code outside components; it runs in event handlers, after this effect
  useEffect(() => {
    currentLang = lang;
  }, [lang]);

  const chooseSetting = useCallback(
    (value: LanguageSetting) => {
      setSettingState(value);
      setSetting(db, 'language', value);
    },
    [db]
  );

  const value = useMemo<I18n>(
    () => ({
      lang,
      deviceLang,
      setting,
      setSetting: chooseSetting,
      t: (text, vars) => translate(lang, text, vars),
    }),
    [lang, deviceLang, setting, chooseSetting]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside LanguageProvider');
  return value;
}
