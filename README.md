# MobileApp
## Push notifications (Android, FCM)

The app uses `expo-notifications` to get this phone's **FCM token** and sends it to
the backend, which pushes alerts (missed / taken / not taken dose) through the
Firebase Admin SDK.

- Login and signup ask for notification permission and send `fcm_token` with the request.
- On app start, and whenever Firebase rotates the token, it is re-sent via `PUT /api/auth/fcm-token`.
- Logout removes the token on the server, so the phone stops getting alerts.
- Notifications use the Android channel `medication-alerts` (same id as the backend).
- Code: `src/notifications/`.

### One-time setup

1. In the Firebase console, add an **Android app** with package name `com.medalert.app`
   (must match `android.package` in `app.json`).
2. Download `google-services.json` and put it in the project root (next to `app.json`).
3. Give the backend the Firebase service account (see the backend README).

### Running

Push notifications do **not** work in Expo Go. Use a development build on a real
device or an emulator with Google Play:

```bash
npx expo run:android
# or in the cloud
npx eas-cli@latest build --profile development -p android
```

Test from the backend: `POST /api/notifications/test` with `{ "userId": <id> }`.
