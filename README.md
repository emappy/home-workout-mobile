# Home Workout

Home Workout is an Android-first fitness app built with Expo, React Native, and TypeScript. It offers a free 30-day bodyweight challenge, additional paid challenge packages, custom routines, workout tracking, and optional Supabase account sync.

## Run the app

1. Install Node.js and npm, then install the project dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add the Supabase project URL and publishable key. The app can still run without Supabase, but account sign-in and cloud sync will be unavailable.

   ```text
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   A publishable key is safe to bundle in the Android client. Never put a service-role key, Chapa secret, or other private key in an `EXPO_PUBLIC_` variable or app code.

3. Start Expo and scan the QR code with Expo Go:

   ```bash
   npx expo start
   ```

   Press `r` in the Expo terminal to reload after changes. Use `npx expo start --android` when an Android emulator is available.

4. To enable Google sign-in, create OAuth credentials in Google Cloud and enable the Google provider in Supabase Authentication. Set the Supabase provider's client ID and secret there, set Google's authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`, and add the app callback URL to Supabase's allowed redirect URLs. The installed app uses `homeworkout://auth/callback`; Expo Go uses the development URL produced by `Linking.createURL('auth/callback')`.

## Android development build for Google sign-in

Expo Go is suitable for normal UI iteration, but OAuth needs a development build so Android can register the app's `homeworkout://` callback scheme. The project includes an EAS `development` profile and `expo-dev-client`.

1. Sign in to Expo EAS:

   ```bash
   npx eas-cli@latest login
   ```

2. Build an installable Android development APK:

   ```bash
   npx eas-cli@latest build --platform android --profile development
   ```

3. Install the APK from the EAS build page on the Android phone, then start Metro for the development client:

   ```bash
   npx expo start --dev-client
   ```

Use Expo Go for regular UI work. Use the installed development build when testing Google sign-in.

## Checks

```bash
npm test
npx tsc --noEmit
npx expo export --platform android
```

The local exercise database and the generated 30-day programs are included in `src/data`. Regenerate program plans after changing their source data with:

```bash
npm run programs:generate
```

Supabase configuration and migrations are maintained in the [home-workout-supabase repository](https://github.com/emappy/home-workout-supabase). The app reads user-owned data under Row Level Security. Premium entitlements are read from verified subscription or paid package records; the mobile client cannot create billing records.

Signed-in users' app activity is recorded at most once per UTC day through the authenticated `record_app_activity` database function. The Android client stores only the last successfully synced day per account and retries on a later foreground event if the device was offline. This powers the admin dashboard's “used the app in the last 30 days” metric; it does not record a detailed screen or event history. Activity sync requires the matching Supabase migration to be deployed.

## Current release boundary

- The free challenge and workout tracking work without a payment provider.
- Premium plans are priced in Ethiopian Birr and restricted to Ethiopian billing records.
- Chapa checkout is not connected yet. The app clearly marks payment as unavailable and does not unlock Premium from a demo tap.
- MoveKit exercise metadata is licensed under CC BY 4.0; see `src/data/ATTRIBUTION.md`. Watermarked video previews are development-only. Commercial exercise videos require a separate license.
- Before a store release, set the final Android application ID and verify the signing, icons, splash screen, Supabase production settings, and Chapa checkout/webhook configuration.
