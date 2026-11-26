# Full-Body A/B Workout Coach & Tracker

Mobile-first PWA built from the **Full-Body A/B Workout Plan & Tracker** Google Sheet, featuring block-by-block superset coaching, a rest & suitcase-carry timer, Double Progression (+2 kg) tracking, Google Sheets TSV/CSV sync, and browser-direct Google Health API v4 sync.

- **Live App:** https://ab-workout-coach-max.web.app

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to Firebase Hosting

```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

## Google Health Sync Setup

Open **History → Google Health** (or **Guide → Preferences → Google Health Sync**) and follow the built-in 4-step guide to connect a personal Google Cloud OAuth Client ID.
