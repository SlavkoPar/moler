# moler – Google Play: listing and forms

Copy these texts into Play Console. Graphics are in this folder:

| File | Where in Play Console |
|---|---|
| `play-icon-512.png` | Store listing → App icon (512×512) |
| `play-feature-graphic.png` | Store listing → Feature graphic (1024×500) |
| screenshots (take them yourself, see below) | Store listing → Phone screenshots (2–8) |

Privacy policy URL: **https://moler.expo.app/privacy**

---

## App details

- **App name:** moler
- **Default language:** Serbian (Latin) – `sr`; add **English (United States)** – `en-US` as a translation
- **App or game:** App
- **Free or paid:** Free
- **Category:** Business
- **Contact email:** slavko.parezanin@gmail.com

---

## Store listing – Srpski (sr)

**Kratak opis** (max 80 znakova):

> Brzo pronađite odgovore u bazi znanja svog tima.

**Pun opis** (max 4000 znakova):

> moler je džepna baza znanja za timove. Ukucajte pitanje i odmah dobijte odgovor koji je vaš tim već zapisao.
>
> • Pretraga dok kucate: predlozi pitanja se pojavljuju posle prvih slova
> • Odgovor sa kratkim naslovom, punim tekstom i linkom ka izvoru
> • Radni prostor: svaki korisnik ima nalog i pripada radnom prostoru svog tima
> • Registracija iz aplikacije: napravite novi radni prostor ili se pridružite onom u koji vas je vlasnik dodao
>
> Pitanja, odgovore i članove radnog prostora vlasnik uređuje na veb sajtu baze znanja.
>
> Aplikacija i dalje otvara i uvozi XML fajlove poziva iz ranijih verzija (kartice Exports i Imports).
>
> Privatnost: bez reklama i analitike. Aplikacija ne koristi mikrofon, evidenciju poziva ni lokaciju.

## Store listing – English (en-US)

**Short description** (max 80 characters):

> Find answers fast in your team's knowledge base.

**Full description** (max 4000 characters):

> moler is a pocket knowledge base for teams. Type a question and get the answer your team has already written down.
>
> • Search as you type: matching questions appear after the first letters
> • Answers with a short title, the full text and a link to the source
> • Workspaces: every user has an account and belongs to their team's workspace
> • Sign up in the app: create a new workspace, or join the one its owner added you to
>
> The workspace owner manages questions, answers and members on the knowledge-base website.
>
> The app still opens and imports XML call files from earlier versions (Exports and Imports tabs).
>
> Privacy: no ads or analytics. The app does not use the microphone, call log or location.

---

## Screenshots

Play needs at least 2 phone screenshots (portrait, e.g. 1080×1920 or the phone's native size). Take them on the phone with a test account (no real e-mail addresses visible). **Replace the old call-log screenshots.**

1. Questions tab – suggestions shown while typing a question
2. Questions tab – a chosen question with its answer
3. The sign-up form with the workspace choice
4. Settings – account and workspace

---

## App content (Policy → App content)

### Privacy policy
`https://moler.expo.app/privacy`

### Ads
**No**, the app does not contain ads.

### App access
**All or some functionality is restricted** → add instructions:

- Name: `Test account`
- Username: the e-mail of a test account you created for Google's reviewers
- Password: that account's password
- Any other information: `Log in on the first tab (Questions). The account is a member of a workspace that has sample questions; type "a" to see suggestions.`

Create this account before submitting (sign up in the app, confirm the e-mail) and add a few questions with answers to its workspace on the website. Without a working test account the review is rejected.

### Content rating (IARC questionnaire)
- Category: **Utility, Productivity, Communication, or Other**
- Answer **No** to violence, sexuality, language, controlled substances, gambling.
- User interaction / sharing: users **cannot** interact or exchange content with other users in the app; the app **does not** share the user's location.
- Expected rating: **3+ / Everyone**.

### Target audience
**18 and over** (do not select ages under 13).

### News app
**No**.

### Government app / Financial features / Health
**No** / **None** / **None**.

### Data safety

**Does your app collect or share any of the required user data types?** → **Yes**

**Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS)

**Which of the following methods of account creation does your app support?** → **Username and password**

**Delete account URL:** `https://moler.expo.app/privacy#delete-account` (the same link is in the app under Settings → Delete my account)

**Do you provide a way for users to request that some or all of their data is deleted, without deleting the account?** → **No** (optional question)

| Data type | Collected | Shared | Processed ephemerally | Required/optional | Purpose |
|---|---|---|---|---|---|
| **Personal info → Name** | Yes | No | No | Required | Account management, App functionality |
| **Personal info → Email address** | Yes | No | No | Required | Account management, App functionality |
| **App activity → In-app search history** (text typed in the Question field) | Yes | No | Yes, if your server does not log searches; otherwise No | Required | App functionality |

Remove the entries from the earlier version: Phone number, Address, Call logs, Voice or sound recordings, Other user-generated content.

Why: the account (name, e-mail, password) is stored on the knowledge-base server. Passwords are not a Data safety data type. Search text is sent to the server to find questions. The app no longer records audio, reads the call log or uploads calls.

---

## Sensitive permissions → Call log

From versionCode 9 the app no longer requests `READ_CALL_LOG` or the microphone (both are blocked in `app.json`). If Play Console still shows the Call log declaration, it disappears once no active release contains the permission: deactivate or replace the older bundles in every track.

---

## Release checklist

1. Create the Play Console developer account (one-time $25, identity verification).
2. Create the app (name **moler**, Serbian default language, App, Free).
3. Fill **App content** (everything above) and the **Store listing** for sr and en-US.
4. **Testing → Internal testing → Create release** → upload the `.aab` from EAS by hand (the first upload must be manual) → add yourself as a tester → install from the Play link and check everything works.
5. **Closed testing**: new personal accounts need **12+ testers opted in for 14 days** before production access can be requested.
6. Apply for **Production access**, then **Production → Create release** with the same or a newer `.aab`.
7. Later builds: `npx eas-cli@latest build -p android --profile production`, then `npx eas-cli@latest submit -p android --profile production` (needs a Google service-account key; set up once in Play Console → Setup → API access).
