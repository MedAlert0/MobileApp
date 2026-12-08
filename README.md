# MedAlert Mobile App

The companion app for the **MedAlert smart pill box**. Caregivers and patients use
it to set up medications in the box's six compartments, see today's doses and the
calendar of past and upcoming ones, refill compartments, and get a push
notification when a dose is missed, the box needs attention, or pills run low.

Built with **Expo (SDK 58)**, **React Native** and **Expo Router**, in TypeScript.
Runs on Android (primary target), iOS and the web.

Related repositories:
[Backend](https://github.com/MedAlert0/Backend) ·
[ESP32 firmware](https://github.com/MedAlert0/ESP32)

---

## Contents

- [Features](#features)
- [Screens](#screens)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Backend connection](#backend-connection)
- [Push notifications (FCM)](#push-notifications-fcm)
- [Pill box Wi-Fi setup (Bluetooth)](#pill-box-wi-fi-setup-bluetooth)
- [Building with EAS](#building-with-eas)
- [Demo on any phone (web version)](#demo-on-any-phone-web-version)
- [Development notes](#development-notes)
- [License](#license)

---

## Features

- **Accounts:** sign up and log in with email and password. The login token is
  stored in the device's secure storage (`expo-secure-store`; `localStorage` on the web).
- **Compartment setup:** a step-by-step flow per compartment: medication name,
  pills per dose, how many pills go in, when and how often to take it, and for
  how long. The lid opens automatically while you fill it and closes when you're done.
- **Today:** the next dose, today's medication, and the pill box status
  (connected / needs attention) on the home screen.
- **Calendar:** every dose by day with its status (upcoming, taken, missed).
- **Refills:** add pills to a compartment; the app warns when a compartment is empty.
- **Push notifications:** missed doses, pill box faults, low and empty stock.
- **Lid control:** open or close all lids from the Compartments tab, e.g. to clean or refill.
- **Pill box Wi-Fi:** send the home Wi-Fi details to the box over Bluetooth.

## Screens

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `src/app/index.tsx` | Welcome / redirect depending on login state |
| `/login` | `src/app/login.tsx` | Log in |
| `/signup` | `src/app/signup.tsx` | Create an account |
| `/home` | `src/app/(tabs)/home.tsx` | Next dose, today's medication, pill box status |
| `/calendar` | `src/app/(tabs)/calendar.tsx` | Doses by day |
| `/compartments` | `src/app/(tabs)/compartments.tsx` | The six compartments: refill, edit, delete, open / close lids |
| `/settings` | `src/app/(tabs)/settings.tsx` | Account, pill box, Wi-Fi setup, log out |
| `/setup-compartment` | `src/app/setup-compartment.tsx` | Add or edit the medication in a compartment |
| `/wifi-setup` | `src/app/wifi-setup.tsx` | Send Wi-Fi details to the pill box |

## Tech stack

| Concern | Library |
| --- | --- |
| Framework | [Expo](https://expo.dev/) SDK 58, React Native 0.88, React 19 |
| Navigation | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based, typed routes) |
| Push notifications | `expo-notifications` + Firebase Cloud Messaging |
| Secure storage | `expo-secure-store` |
| Bluetooth | `react-native-ble-plx` |
| Calendar | `react-native-calendars` |
| Animation | `react-native-reanimated`, `react-native-gesture-handler` |
| Font | Lexend (`@expo-google-fonts/lexend`) |
| Language | TypeScript 6 |

The React Compiler is enabled (`experiments.reactCompiler` in `app.json`).

## Project structure

```
MobileApp/
├── app.json                 # Expo config: package name, plugins, notification channel
├── eas.json                 # EAS build profiles
├── google-services.json     # Firebase Android config (client-side, not a secret)
├── scripts/demo.js          # Web demo with a QR code (npm run demo)
└── src/
    ├── app/                 # Screens (Expo Router: every file is a route)
    │   ├── (tabs)/          #   Home, Calendar, Compartments, Settings
    │   └── ...              #   login, signup, setup-compartment, wifi-setup
    ├── api/                 # Server URL, fetch helpers, token storage
    ├── components/          # Reusable UI (cards, pickers, buttons, dialogs)
    ├── logic/               # Data hooks and actions (useSchedule, saveMedication, ...)
    ├── notifications/       # FCM token registration and Android channel
    └── theme/               # Colors and fonts
```

Screens stay thin: data loading lives in hooks in `src/logic/`
(`useMedications`, `useSchedule`, `usePillBoxFault`, `useMissedDose`, ...), and
every server call goes through `src/api/client.ts`.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 20 LTS or newer
- For Android: [Android Studio](https://developer.android.com/studio) with an
  emulator that has Google Play, or a real device with USB debugging
- Optional: an [Expo account](https://expo.dev/signup) for cloud builds

### Install

```bash
git clone https://github.com/MedAlert0/MobileApp.git
cd MobileApp
npm install
```

### Run

The app uses native modules (notifications, Bluetooth, secure store), so it
needs a **development build**; it does not run fully in Expo Go.

```bash
npx expo run:android        # builds and installs the dev build, then starts Metro
npx expo start              # later: just start Metro for the installed dev build
```

Other targets:

```bash
npx expo run:ios            # macOS with Xcode only
npm run web                 # web version in the browser (no push / Bluetooth)
```

| Script | Command |
| --- | --- |
| `npm start` | `expo start` |
| `npm run android` | `expo run:android` |
| `npm run ios` | `expo run:ios` |
| `npm run web` | `expo start --web` |
| `npm run demo` | Web demo with a QR code, see [below](#demo-on-any-phone-web-version) |
| `npm run lint` | `expo lint` |

## Backend connection

The server URL is set in [`src/api/config.ts`](src/api/config.ts):

```ts
export const SERVER = 'https://backend-0bys.onrender.com';
```

To use a local backend, change it to your computer's LAN address (for example
`http://192.168.1.20:3000`). `localhost` does not work from a phone or emulator;
on the Android emulator use `http://10.0.2.2:3000`.

The hosted backend is on Render's free tier and sleeps when idle, so the first
request after a while can take up to a minute.

All requests send `Authorization: Bearer <token>`. The REST API is documented in
the Backend repository
([`docs/api-documentation.yaml`](https://github.com/MedAlert0/Backend/blob/main/docs/api-documentation.yaml)).

## Push notifications (FCM)

The app uses `expo-notifications` to get this phone's **FCM token** and sends it
to the backend, which pushes alerts through the Firebase Admin SDK.

- Login and signup ask for notification permission and send `fcm_token` with the request.
- On app start, and whenever Firebase rotates the token, it is re-sent via `PUT /api/auth/fcm-token`.
- Logout removes the token on the server, so the phone stops getting alerts.
- Notifications use the Android channel `medication-alerts` (same id as the backend).
- Code: [`src/notifications/`](src/notifications).

| Notification | When |
| --- | --- |
| Missed dose | A dose was not taken within its safe window |
| Pill box needs attention | The *Failed* button on the box was pressed |
| *Medication* is running low / empty | Stock dropped to a few doses / below one dose |

### One-time Firebase setup

1. In the Firebase console, add an **Android app** with package name `com.medalert.app`
   (must match `android.package` in `app.json`).
2. Download `google-services.json` and put it in the project root (next to `app.json`).
3. Give the backend the Firebase service account (see the Backend README).

Push notifications do **not** work in Expo Go or on the web. Use a development
build on a real device or an emulator with Google Play. Test from the app's
account with `POST /api/notifications/test` on the backend.

## Pill box Wi-Fi setup (Bluetooth)

*Settings → Wi-Fi setup* sends the Wi-Fi name and password to a pill box in
setup mode over Bluetooth Low Energy:

1. The app scans for the MedAlert BLE service (`4d454400-0001-4c1e-9e5a-6d6564616c72`) for 10 s.
2. It writes `{"ssid": "...", "pass": "..."}` to the Wi-Fi characteristic (`…0002…`).
3. It watches the status characteristic (`…0003…`): `connecting` → `ok` or `failed`.
4. After `ok` the box restarts; the app polls `GET /api/pillbox` until the box is back online.

On Android the app asks for the `BLUETOOTH_SCAN` and `BLUETOOTH_CONNECT`
permissions; location is not used. Bluetooth is not available in the web version.

> This needs pill box firmware with the Bluetooth setup mode. The firmware in the
> [ESP32 repository](https://github.com/MedAlert0/ESP32) currently reads its Wi-Fi
> details from `secrets.h` instead.
## Building with EAS

Cloud builds with [EAS Build](https://docs.expo.dev/build/introduction/) need no
local Android Studio:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development -p android   # dev client APK
npx eas-cli@latest build --profile preview -p android       # installable test APK
npx eas-cli@latest build --profile production -p android    # store build (AAB)
```

| Profile | Output | Use |
| --- | --- | --- |
| `development` | APK with the dev client | Day-to-day development with `npx expo start` |
| `preview` | Standalone APK | Share with testers (internal distribution) |
| `production` | AAB, auto-incremented version | Google Play |

## Demo on any phone (web version)

For presentations, the web version can run on any phone without installing anything:

```bash
npm run demo
```

This starts the web dev server on port **8090** and opens a QR code. Phones on the
same Wi-Fi scan it to open the app in their browser. (Port 8081 is avoided because
Expo Go on Android intercepts links on that port.) The ESP32 repo's demo server can
also show a QR code that opens this web version.

## Development notes

- `android/` and `ios/` are generated by Expo (Continuous Native Generation) and are
  git-ignored. Configure native behaviour in `app.json` and config plugins, never by
  editing those folders.
- Add libraries with `npx expo install <package>` so versions match the SDK.
- Before opening a pull request:

  ```bash
  npx expo lint
  npx tsc --noEmit
  npx expo-doctor
  ```

- See [`AGENTS.md`](AGENTS.md) for coding conventions used with AI assistants.

## License

[MIT](LICENSE) © 2026 MedAlert0
