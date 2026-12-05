# Firebase Authentication and Google SSO

TaskFlex can use Firebase Authentication for Google sign-in. Firebase verifies the Google identity in the browser, and the FastAPI backend verifies the resulting Firebase ID token with the Firebase Admin SDK before it creates a TaskFlex session. Task, wallet, profile, and marketplace data continue to live in PostgreSQL.

## Firebase Console setup

1. Create or select a Firebase project at <https://console.firebase.google.com/>.
2. In **Authentication → Sign-in method**, enable **Google** and choose a support email.
3. In **Authentication → Settings → Authorized domains**, add the exact production web hostname. `localhost` is usually present for local development.
4. In **Project settings → General**, register a Web app and copy its `apiKey`, `authDomain`, `projectId`, `appId`, and `messagingSenderId` values.

## Configure TaskFlex

Set these values in the backend environment (root `.env` for Docker Compose, or the backend service environment for other deployments):

```text
FIREBASE_API_KEY=<Firebase Web app apiKey>
FIREBASE_AUTH_DOMAIN=<project-id>.firebaseapp.com
FIREBASE_PROJECT_ID=<project-id>
FIREBASE_APP_ID=<Firebase Web app appId>
FIREBASE_MESSAGING_SENDER_ID=<Firebase Web app messagingSenderId>
```

The Web app configuration is public and is returned to the browser by `GET /api/v1/auth/firebase/config`. The backend verifies Firebase ID tokens using Google's published signing certificates and the configured project ID; it does not need a service-account key. Restart/redeploy the backend after configuration.

## Sign-in behavior

- The login and registration pages show **Sign in with Google** only when all Firebase Web app settings are present.
- On first Google sign-in, TaskFlex creates a customer or worker account according to the selected registration role, plus the associated profile and wallet.
- When the verified Firebase email matches an existing TaskFlex account, the user is linked by email and retains the existing TaskFlex role and data.
- Disabled TaskFlex accounts remain disabled. Firebase tokens are checked for signature, project, expiry, authentication time, and verified email before a TaskFlex session is issued.
- TaskFlex continues to issue its own short-lived access and refresh tokens for existing API and WebSocket authorization. Logging out clears them and signs out of Firebase in the browser.
- Existing email/password registration and login continue to work. Existing Google GIS configuration can remain during transition, but the current login/register pages use Firebase for Google SSO.

## Verify setup

1. Restart the API and open `/api/v1/auth/firebase/config`; it should report `enabled: true` and the public Web app configuration.
2. Open `/login` from an authorized domain and sign in with a Google account.
3. Confirm the browser receives a TaskFlex session and protected API calls work.
4. Confirm a new account has a user row, the selected role profile, a wallet, and `is_email_verified=true`.

If Firebase popup sign-in fails, first check that Google is enabled in Firebase Authentication and the current hostname is in the authorized-domain list. If Firebase returns an ID token but TaskFlex rejects it, check that `FIREBASE_PROJECT_ID` matches the token's Firebase project. Verification needs network access to Google's public Firebase certificate endpoint.
