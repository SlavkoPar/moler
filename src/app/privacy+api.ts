/**
 * Privacy policy for the Google Play listing, served at https://moler.expo.app/privacy.
 * It is an API route returning plain HTML so it doesn't become a tab in the app.
 * Keep it in sync with what the app actually does with data.
 */

const CONTACT_EMAIL = 'slavko.parezanin@gmail.com';
const LAST_UPDATED = '2026-12-09';

const html = `<!doctype html>
<html lang="sr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>moler – Politika privatnosti / Privacy policy</title>
<style>
  :root { color-scheme: light dark; --text: #1c1c1e; --muted: #5f6368; --bg: #ffffff; --line: #e3e3e8; --accent: #208aef; }
  @media (prefers-color-scheme: dark) { :root { --text: #f2f2f7; --muted: #a1a1aa; --bg: #111113; --line: #2c2c30; } }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  h2 { font-size: 20px; margin: 32px 0 8px; }
  p, li { margin: 8px 0; }
  .muted { color: var(--muted); }
  nav a, a { color: var(--accent); }
  hr { border: 0; border-top: 1px solid var(--line); margin: 48px 0; }
</style>
</head>
<body>
<main>
<nav><a href="#sr">Srpski</a> · <a href="#en">English</a></nav>

<section id="sr" lang="sr">
<h1>moler – Politika privatnosti</h1>
<p class="muted">Poslednja izmena: ${LAST_UPDATED}</p>

<p>moler je aplikacija za pretragu pitanja i odgovora iz baze znanja vašeg radnog prostora. Ova politika objašnjava koje podatke aplikacija koristi i gde oni idu.</p>

<h2>Nalog i radni prostor</h2>
<p>Za korišćenje aplikacije pravite nalog: ime, e-mail adresu i lozinku. Ti podaci se šalju preko HTTPS-a i čuvaju na serveru baze znanja (claude-flask-react-api.onrender.com, hostovan na Render-u). Server može da vam pošalje e-mail za potvrdu adrese ili promenu lozinke. Na telefonu se čuva samo kolačić prijave, da ostanete prijavljeni.</p>
<p>Svaki nalog pripada jednom radnom prostoru. Vlasnik radnog prostora unosi ime i e-mail članova, a članovi istog radnog prostora vide imena i e-mail adrese jedni drugih.</p>

<h2>Pitanja i odgovori</h2>
<p>Tekst koji kucate u polje za pitanje šalje se serveru baze znanja da bi pronašao odgovarajuća pitanja i odgovore. Pitanja i odgovori se čuvaju na tom serveru, ne na telefonu.</p>

<h2>Izvoz i uvoz XML fajlova</h2>
<p>Kartice Exports i Imports rade sa XML fajlovima poziva iz ranijih verzija aplikacije. Izvezeni fajl se čuva u folderu Download/moler na telefonu i ide samo tamo gde ga vi pošaljete. Uvezeni pozivi se čuvaju u lokalnoj bazi na telefonu.</p>
<p>Za uvoz iz Google Drive foldera, folder delite (samo za čitanje) sa servisnim nalogom aplikacije. Naš server (moler.expo.app) tada preuzima fajlove „moler-calls…“ iz tog foldera i prosleđuje ih vašem telefonu; server ih ne čuva.</p>

<h2>Šta aplikacija ne radi</h2>
<p>Aplikacija ne koristi mikrofon, evidenciju poziva, lokaciju ni kontakte. Ne koristi analitiku ni reklame i ne prodaje niti deli podatke sa trećim stranama.</p>

<h2 id="brisanje-naloga">Brisanje naloga i podataka</h2>
<p>Da obrišete nalog i podatke vezane za njega, pošaljite zahtev sa e-mail adrese naloga na <a href="mailto:${CONTACT_EMAIL}?subject=moler%20-%20brisanje%20naloga">${CONTACT_EMAIL}</a>. Nalog, ime, e-mail adresu i lozinku brišemo u roku od 30 dana. Ako ste vlasnik radnog prostora, briše se i radni prostor sa svojim sadržajem.</p>
<p>Podatke na telefonu brišete deinstaliranjem aplikacije ili preko Podešavanja → Aplikacije → moler → Memorija → Obriši podatke.</p>

<h2>Deca</h2>
<p>Aplikacija nije namenjena deci mlađoj od 13 godina.</p>

<h2>Kontakt</h2>
<p>Pitanja o privatnosti: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
</section>

<hr>

<section id="en" lang="en">
<h1>moler – Privacy policy</h1>
<p class="muted">Last updated: ${LAST_UPDATED}</p>

<p>moler is an app for looking up questions and answers in the knowledge base of your workspace. This policy explains which data the app uses and where it goes.</p>

<h2>Account and workspace</h2>
<p>To use the app you create an account: name, e-mail address and password. They are sent over HTTPS and stored on the knowledge-base server (claude-flask-react-api.onrender.com, hosted on Render). The server may send you an e-mail to confirm your address or reset your password. The phone keeps only the login cookie, so you stay logged in.</p>
<p>Every account belongs to one workspace. The owner of a workspace enters the names and e-mail addresses of its members, and members of the same workspace can see each other's names and e-mail addresses.</p>

<h2>Questions and answers</h2>
<p>The text you type in the question field is sent to the knowledge-base server to find matching questions and answers. Questions and answers are stored on that server, not on the phone.</p>

<h2>XML export and import</h2>
<p>The Exports and Imports tabs work with XML call files from earlier versions of the app. An exported file is kept in the Download/moler folder on your phone and goes only where you send it. Imported calls are stored in the local database on your phone.</p>
<p>To import from a Google Drive folder, you share the folder (view only) with the app's service account. Our server (moler.expo.app) then downloads the "moler-calls…" files from that folder and passes them to your phone; the server does not store them.</p>

<h2>What the app does not do</h2>
<p>The app does not use the microphone, call log, location or contacts. It uses no analytics or ads, and does not sell or share data with third parties.</p>

<h2 id="delete-account">Deleting your account and data</h2>
<p>To delete your account and the data tied to it, send a request from the account's e-mail address to <a href="mailto:${CONTACT_EMAIL}?subject=moler%20-%20delete%20my%20account">${CONTACT_EMAIL}</a>. We delete the account, name, e-mail address and password within 30 days. If you own a workspace, the workspace and its content are deleted too.</p>
<p>Delete the data on your phone by uninstalling the app, or via Settings → Apps → moler → Storage → Clear data.</p>

<h2>Children</h2>
<p>The app is not directed at children under 13.</p>

<h2>Contact</h2>
<p>Privacy questions: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
</section>
</main>
</body>
</html>`;

export function GET() {
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
