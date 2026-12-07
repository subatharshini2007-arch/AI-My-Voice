# AI My Voice

A browser-first meeting companion prototype. Write a message, choose a voice available on your device, and preview the message as speech. You remain in control of every message.

## Current MVP
- Responsive meeting-studio interface
- Message composer with a sample message
- Browser speech preview using the Web Speech API
- Voice and speaking-speed selection (depends on browser/device voices)
- Stop playback control
- Optional profile-photo preview
- Recent message history for the current page session

## Run in GitHub Codespaces
Requirements: Node.js 20.19+ or 22.12+.

    npm install
    npm run dev

Open the local URL printed by Vite. For a production build, run npm run build.

## Current limitations
This is a browser-only prototype. Speech is played through the current browser/device; it is not yet a cloned voice. The uploaded photo is a local preview, not an animated avatar. The app does not join Google Meet, replace a microphone/camera, or transmit generated audio into a meeting.

Those capabilities need separate, carefully tested integrations. Use only your own voice/photo or material you have permission to use, and clearly disclose AI-generated speech or visuals to meeting participants.

## Next milestones
1. Add profile settings and consent-based voice sample management.
2. Evaluate a free/open-source speech model and its hardware requirements.
3. Add an avatar animation pipeline.
4. Prototype meeting audio routing and document browser/platform limitations.
5. Add privacy controls, accessibility checks, and deployment instructions.

## Tech stack
React, Vite, Browser Web Speech API, and CSS.
