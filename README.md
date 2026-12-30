# AI Meeting Twin — Local Prototype

A dark-themed, browser-based prototype for a user-controlled AI meeting presence.

## What works in this version

- Next.js dashboard with Dashboard, My Avatar, My Voice, Message Center and Settings views.
- Upload a photo for a local-session avatar placeholder.
- Compose and edit a message.
- Explicitly approve a message before speech playback.
- Browser-native speech synthesis preview with available system voices and speed control.
- FastAPI backend with SQLite persistence for approved messages.
- API health indicator and recent approval history.

## Important limitations

This is a functional **local prototype**, not the full production AI system.

- Browser speech synthesis is used; it is **not voice cloning**.
- The avatar is a still photo preview; talking-avatar generation is not included.
- No Google Meet, Zoom or Teams connection is enabled.
- No camera/microphone replacement or meeting automation is included.
- Authentication and cloud storage are not yet configured.
- Do not use this prototype to impersonate another person. Any future voice/avatar feature must use the account holder's explicit consent and disclose AI-generated participation to meeting attendees.

## Requirements

- Node.js 20.9 or newer
- Python 3.10 or newer
- VS Code (recommended)

## 1. Start the backend

Open a terminal in the project folder:

### Windows PowerShell

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

If PowerShell blocks activation, use Command Prompt:

```cmd
cd backend
py -m venv .venv
.venv\\Scripts\\activate.bat
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend checks:
- Health: http://localhost:8000/api/health
- API docs: http://localhost:8000/docs

Keep this terminal running.

## 2. Start the frontend

Open a **second** terminal at the project root (the folder containing `package.json`):

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 3. Test the prototype

1. Confirm the API indicator says **online**.
2. Type a short message in the composer.
3. Click **Approve message**.
4. Click **Play preview** to hear the browser voice.
5. Refresh the page. The approved message should remain in the activity list.
6. Upload a photo under My Avatar. It remains in the current browser session.

## Troubleshooting

- If `npm` is not recognized, restart VS Code after installing Node.js.
- If `py` is not recognized on Windows, try `python` instead.
- If the frontend says API offline, make sure the backend terminal is still running on port 8000.
- If browser speech is silent, check system volume and choose another available browser voice.
- If port 8000 is busy, stop the other process or run the API on another port and update `NEXT_PUBLIC_API_URL`.

## Project structure

```text
ai-meeting-twin/
├── backend/
│   ├── main.py
│   └── requirements.txt
├── src/
│   └── app/
│       ├── globals.css
│       ├── layout.tsx
│       └── page.tsx
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Git setup

From the project root:

```bash
git init
git add .
git commit -m "Initial AI Meeting Twin prototype"
```

Create an empty GitHub repository named `ai-meeting-twin`, then follow GitHub's instructions to add the remote and push.

## Quick start on Windows

You can also use the included launcher files instead of typing the commands:

1. Double-click `start-backend.bat` and leave its window open.
2. Double-click `start-frontend.bat` and leave its window open.
3. Open http://localhost:3000 in Chrome or Edge.

The first launch installs the required packages. Later launches reuse the installed packages.

## Current feature boundary

The personal recording control stores the sample in this browser's IndexedDB and allows playback/download. It does not upload the recording, create a voice model, or generate cloned-voice speech. Browser speech synthesis uses a voice supplied by the device. A real voice-cloning integration would require a separately configured provider, secure API credentials, explicit consent, and clear disclosure to meeting participants. This package does not claim that such integration is active.
