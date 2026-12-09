
# moler

moler is an [Expo](https://expo.dev) app for Android (and the web). It looks up answers to questions from a shared knowledge base. Each user has an account in a workspace. The app also keeps the call-log exports and imports from earlier versions.

## Screenshots

### Mobile app (call log, earlier version)

<p>
  <img src="assets/images/OnREADME/viber_image_2026-10-20_10-50-27-783.jpg" alt="Log a call: phone, name, address, time, comment and voice message" width="300" />
  <img src="assets/images/OnREADME/viber_image_2026-10-20_10-54-49-371.jpg" alt="Saved call uploaded to the workspace, with transcript" width="300" />
</p>

### Online workspace at [molers.onrender.com](https://molers.onrender.com)

Calls list:

<img src="assets/images/OnREADME/Molers1.png" alt="Calls list on molers.onrender.com" width="700" />

A call with its voice message and transcript:

<img src="assets/images/OnREADME/Molers2.png" alt="Call details with voice message and transcript on molers.onrender.com" width="700" />

## User manual

The app has four tabs: **Questions**, **Exports**, **Imports** and **Settings**.

### 1. Questions

Questions and answers come from the knowledge-base server at `https://claude-flask-react-api.onrender.com`.

1. **Sign up** the first time: tap **First time here? Sign up** and enter your name, e-mail and a password of at least 8 characters. Every account belongs to a workspace, so choose one of:
   - **Create a new workspace**: enter its name. You become its owner.
   - **I was added to a workspace**: sign up with the e-mail the workspace owner entered for you.

   If the server sends a confirmation link to your e-mail, open it, then log in.
1. **Log in** with your e-mail and password. You stay logged in after closing the app. Tap **Log out** to switch users. If you are in no workspace, the app asks you to create one first.
2. Start typing in **Question**. Matching questions appear below the field as you type.
3. Tap a question. Its answers appear in **Answer**: a short title, the full text (you can select and copy it) and a link, if there is one. Tap the link to open it.
4. To look up another question, edit the text in **Question**.

If your session expires, the app returns to the login form.

> The Questions tab works in the Android app. In a web browser the server refuses the requests (CORS), because it only accepts its own website.

### 2. Exports

Exports saves calls as XML files named `moler-calls-<user>-<date and time>.xml`. Share them by e-mail or save them to Google Drive. A copy is also kept in **Download/moler**. Tap an earlier export to open and share it again.

### 3. Imports

Imports reads calls from other people's export files, for example when a manager collects the calls of a team.

1. Optionally choose **From** and **To** days. Leave them empty for all calls.
2. Choose where the files are:
   - **Choose folder and import**: pick a folder on the phone, for example **Download/moler**.
   - **Google Drive folder**: share the Drive folder with the e-mail shown in the app (**Viewer** is enough), paste the folder link and tap **Import from Google Drive**.
3. Every file whose name starts with `moler-calls` is read. Calls that are already imported are skipped.

### 4. Settings

The app works online only, so the phone needs an internet connection. Settings shows your account and your workspace (as owner or member). The owner of a workspace adds members by e-mail on the [website](https://claude-flask-react-1.onrender.com).

### 5. Data and privacy

- Calls, exports and imports are stored in a local database on the phone. Uninstalling the app or **Clear data** deletes them.
- Knowledge-base logins and answers stay on the knowledge-base server. The app keeps only the login cookie.
- Privacy policy: <https://moler.expo.app/privacy>

## Development

```bash
npm install
npx expo start        # dev server
npx expo lint         # lint
npx tsc --noEmit      # typecheck
```

- Routes are in `src/app/` ([Expo Router](https://docs.expo.dev/router/introduction)).
- Native Android build for a phone over USB: `npx expo run:android --variant release`.
- Google Play builds: `npx eas-cli@latest build -p android --profile production`. Listing texts and forms are in [store/google-play.md](store/google-play.md).
- Web and API routes (speech-to-text, Drive import, privacy page) are deployed with `npx expo export -p web`, then `npx eas-cli@latest deploy --prod`.
- Secrets such as `EXPO_PUBLIC_MOLERS_API_KEY` are kept in `.env.local` and in EAS environment variables, never in git.
