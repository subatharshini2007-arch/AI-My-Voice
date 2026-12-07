# AI My Voice

AI My Voice is a browser-first meeting companion prototype. It helps you prepare messages, preview them with speech available on your device, and create a simple visual profile. You choose what to say and when to play it.

## Pages in this branch

- **Overview** — project dashboard and feature navigation.
- **Message studio** — compose messages, choose an installed browser voice, adjust speaking pace, preview speech, save reusable messages, and view recent previews.
- **Voice profile** — configure and test the device's available speech voices.
- **Visual presence** — add a local profile-photo preview.
- **Settings** — switch themes, adjust playback behavior, and clear recent activity.

## Run in GitHub Codespaces

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To check a production build:

```bash
npm run build
npm run preview
```

## Current limitations

This is a front-end prototype. Speech uses the browser's built-in Web Speech API and the voices installed on the device; it is not a cloned voice. The uploaded photo is a local preview, not an animated talking avatar. The app does not join Google Meet, replace a camera or microphone, or transmit generated audio into a meeting.

Real voice cloning, animated avatar generation, meeting audio routing, authentication, and cloud storage are separate future milestones. They must be implemented and tested before being described as working features. Use only your own voice/photo or material you have permission to use, and disclose AI-generated speech or visuals to meeting participants.

## Privacy notes

The current UI does not upload message text or profile photos to a backend. The profile photo is held as a browser object URL and the recent message history is held in page memory. Refreshing the page clears that temporary data.

## Technology

- React
- Vite
- Browser Web Speech API
- CSS
