# FAMILY GUARD

A transparent family-safety starter project with Android companion apps and a web dashboard.

## Project structure
- android/parent-app: parent companion APK
- android/child-app: child companion APK
- dashboard: React + TypeScript web dashboard
- supabase/migrations: database schema
- .github/workflows: CI builds

## Privacy and safety
Family Guard is designed for transparent, consent-based family safety. Location sharing and usage summaries must be enabled visibly on the child device. The child app must show sharing status and provide a pause/stop control. This project does not include covert camera, microphone, screen recording, keylogging, or hidden monitoring.

## Stack
- Android: Kotlin, Jetpack Compose
- Dashboard: React, TypeScript, Vite
- Backend: Supabase Auth + PostgreSQL
- Hosting: Cloudflare Pages
- CI: GitHub Actions

## Setup
1. Create a Supabase project.
2. Run supabase/migrations/001_initial.sql in the Supabase SQL Editor.
3. Copy dashboard/.env.example to dashboard/.env; set the Supabase project URL and anon key.
4. Open android/ in Android Studio and allow Gradle sync.
5. Deploy the dashboard to Cloudflare Pages using build command npm run build and output directory dist.
6. Run the Android workflow from the Actions tab to produce debug APK artifacts.

## Security checklist before real use
- Implement Supabase Auth and verified parent/child pairing.
- Add and test restrictive row-level security policies.
- Never embed a Supabase service-role key in client apps.
- Implement consent revocation, data deletion, retention limits, and rate limits.
- Request Android permissions only when needed and explain their purpose.
- Treat debug APKs as development builds, not production releases.

Android location uses runtime permissions. App-usage summaries require the device user to enable Android Usage Access in system settings. Background location is not enabled in this starter.
