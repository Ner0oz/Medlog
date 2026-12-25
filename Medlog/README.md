# MedLog phone app

React Native with Expo SDK 54. In Arabic, for Android and iPhone.

## Run it

1. Start the API with its demo data: `docker compose up --build` in `../Medlog-API`. To let a phone reach it, set `MEDLOG_BIND=0.0.0.0` first and use a network you trust.
2. In this folder: `npm ci`, then `npm start`.
3. Scan the QR code with Expo Go, or press `w` to open it in a browser.

The app finds the API on the computer that runs `npm start`. For an API somewhere else, set `EXPO_PUBLIC_API_URL`, for example `https://api.example.com`.

Sign in with `patient@medlog.example` or `relative@medlog.example` and the password `demo-password`.

## The online version

The same app also runs in a browser, for visitors who want to try it: https://mawid-medlog-app.onrender.com. To build it:

```
EXPO_PUBLIC_DEMO=true EXPO_PUBLIC_API_URL=https://api.example.com npx expo export --platform web
```

- **No accounts.** A button starts a private demo with made-up people, deleted after 24 hours. The API needs `Demo:Sessions` set to `true`.
- **A sleeping server.** Free hosting sleeps when idle. The app wakes it, shows a window while it waits, and continues by itself. After three minutes it says that the server is down.
- **On a computer** the app is shown inside a phone.

It can't show reminders, and there is nowhere to keep pictures.

## Where things are

| Folder | Contents |
| --- | --- |
| `app` | One small file per page, for Expo Router |
| `screens` | The pages |
| `components`, `hooks` | Shared parts of the pages |
| `services` | API calls, the session, reminders and pictures |
| `utils` | Dates, and what a reading means. These have tests. |

## Automatic measurements

No tracker is connected yet. `services/sensors.ts` returns made-up numbers, and the app says so on the screen. They are saved while developing, but never in a published app. To add a device, replace the two functions in that file and set `SIMULATED` to `false`.

## Checks

`npm run typecheck`, `npm run lint` and `npm test`.
