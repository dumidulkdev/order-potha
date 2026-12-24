# ඕඩර් පොත (Order Book)

An Android app for small Sri Lankan businesses that still write their orders in a book: Facebook and WhatsApp sellers, home bakers, tailors and small shops. Sinhala and English, works offline, no login.

- **Orders** from a short form, a pasted or shared customer message, or a photo of the book page
- **Today / week / calendar** view, with phone reminders for today, tomorrow and orders that have a time
- **Money**: advances, balances, COD on the way, debt book, refunds on cancelled orders
- **WhatsApp**: bill, "ready", "sent" and payment reminder texts, plus the bill as a picture
- **Products, stock and monthly profit**
- **Backup and restore** (zip with photos), CSV export, fingerprint lock, dark mode

## Run it

```bash
npm install
npx expo run:android     # needs Android Studio / the Android SDK
npm run check            # logic tests + types
```

It uses its own native build, so it doesn't run inside Expo Go.

## How it is put together

| Where | What |
|---|---|
| `src/lib/` | Money, debt, stock, profit, reminders and message reading. Plain TypeScript with tests in `tests/`, no phone needed. |
| `src/db/`, `src/store.ts` | One SQLite table of records. Everything is loaded once and kept in memory. |
| `src/services.ts` | Photos, WhatsApp, backup, notifications. |
| `src/ui/` | Theme and components. Every text is written as `L('සිංහල', 'English')`. |
| `src/app/` | Screens (Expo Router). `sheet/` holds the bottom sheets with typing in them. |
| `e2e/` | Maestro tests that GitHub Actions runs on an Android emulator. |

### Rules worth knowing before changing things

- **Balances and stock are never stored.** `derive()` works them out from orders, payments and stock movements, so they can't drift.
- **Debt** is money left on orders that were handed over, plus lines written in the debt book. Orders not handed over yet are counted separately.
- **Profit** counts a sale on the day it is handed over. Delivery charges pass through and are left out.
- **Customers are matched by phone number**, never by name alone, so two people called Nimal don't share a debt.
- **Reminders** are re-planned after every change (`planReminders`). Android may deliver them a few minutes late to save battery.

### Adding cloud sync later

Every record already has a unique `id`, an `updatedAt` time, a `deleted` flag instead of being removed, and a `dirty` column marking what hasn't been uploaded. A sync needs to upload the `dirty` rows, clear the flag, and pass what it downloads to `merge()` in `src/store.ts`, where the newer copy wins. Two things to decide then: order numbers can clash between two phones, and photos need file storage.

## Releases

GitHub Actions builds an APK on every push to `main`. It is signed with a debug key there, because this repository must never contain the real one. Sign the release with your own keystore:

```bash
apksigner sign --ks order-potha.jks --out order-potha.apk order-potha-unsigned.apk
```

Android only accepts an update signed with the same key, so keep the keystore safe. Raise `version` and `android.versionCode` in `app.json` for each release. The Play Store needs an AAB: `./gradlew :app:bundleRelease`.
