# Cluely Open

An open-source, self-hostable AI meeting assistant modeled after Cluely. It combines a landing showcase, a responsive sidebar Copilot workspace, real-time screen capture and microphone transcription, a draggable dark translucent floating HUD, custom playbooks, and structured post-call recaps.

## Core Features

- **Draggable Floating HUD & Invisibility Preview**: Repositionable dark glass overlay with quick-action chips (`What should I say?`, `Follow-up questions`, `Fact-check screen`, `Handle objection`, `Summarize`) and a screen-share perspective toggle.
- **Screen Vision & Live Transcription**: Captures live browser screen frames (`getDisplayMedia`) and microphone speech (`SpeechRecognition`) alongside built-in playable call scenarios.
- **Playbooks & Post-Call Recaps**: Store custom system prompts and knowledge bases locally, and generate structured summaries, action items, and follow-up emails.
- **Multi-Provider AI Routing**: Runs out-of-the-box with server-side Google Gemini (`gemini-4-hydrogen` / `gemini-3.5-flash-lite`) and supports OpenAI, Anthropic Claude, and OpenRouter via `.env` or browser `localStorage` keys.
- **Keyboard Shortcuts**: Press `⌘ \` (`Ctrl + \`) to focus the prompt bar and `⌘ ↵` (`Ctrl + Enter`) for instant talking points.

---

## Setup

### 1. Local Node.js & `.env`

**Prerequisites:** Node.js `>= 20` (Node `>= 22.6` recommended for native TypeScript execution) and `npm`.

```bash
# Install dependencies
npm install

# Create your local environment file
cp .env.example .env
```

Add at least `GEMINI_API_KEY` (and any optional provider keys) to `.env`:

```env
GEMINI_API_KEY="your_gemini_api_key"
OPENAI_API_KEY=""
ANTHROPIC_API_KEY=""
OPENROUTER_API_KEY=""
APP_URL="http://localhost:3000"
```

Start the development server on port `3000`:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Browser BYOK Keys (Settings Modal)

If you prefer to enter keys in the browser:

1. Click **Configure API Keys** on the landing page or **Settings** in the workspace sidebar.
2. Select **OpenRouter (Supports Gemini 2.5 Pro & Flash, Claude, GPT)**, **OpenAI**, or **Anthropic Claude**.
3. Enter your key and click **Save Key**. Keys are stored strictly in your browser's `localStorage` and forwarded per request to the `/api/copilot/assist` proxy without being persisted on the server.
4. Direct Gemini API access can also be set via `GEMINI_API_KEY` in your `.env` file.

### 3. Docker & Cloud Production Deployment

Build the frontend bundle and serve it with the Express backend in production mode:

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

*(If running on Node `>= 22.6` with TypeScript stripping enabled, `NODE_ENV=production npm start` also runs `node server.ts` directly.)*

**Example `Dockerfile`:**

```dockerfile
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
```

For Cloud Run, Railway, Fly.io, or Render, set `PORT=3000`, `NODE_ENV=production`, `APP_URL`, and `GEMINI_API_KEY` in your platform's environment secrets.

### 4. Windows Desktop `.exe` (GitHub Releases & OS-Level Stealth)

This repository includes an Electron wrapper (`electron/main.cjs`) and GitHub Actions workflow (`.github/workflows/release.yml`) that builds both a Windows NSIS installer and a portable `.exe`.

When running the Windows `.exe`, OS-level stealth features are enabled automatically:
- **Screen-Capture Exclusion (`setContentProtection`)**: Uses Windows `WDA_EXCLUDEFROMCAPTURE` so Zoom, Teams, Meet, Discord, OBS, and Snipping Tool exclude the window. *(Note: Standard web browsers do not expose OS display-affinity APIs to web pages, so OS-wide capture invisibility requires the `.exe` build.)*
- **Taskbar & Alt+Tab Hiding (`skipTaskbar`)**: Keeps the window out of the Windows taskbar and task switcher with an anonymous title.
- **Global Panic Shortcut (`Ctrl + Shift + H`)**: Instantly hides or restores the window without stealing focus from your call.

Push a version tag starting with `v` to automatically publish the `.exe` files to your GitHub **Releases** tab:

```bash
git tag v1.0.0
git push origin v1.0.0
```

*(You can also place a `.env` file next to the `.exe` to supply `GEMINI_API_KEY`, or configure OpenAI/Anthropic/OpenRouter keys in the Settings modal.)*

---

## Troubleshooting

| Issue | Likely Cause | Fix |
| --- | --- | --- |
| **"Built-in Gemini is not configured" error** | `GEMINI_API_KEY` is missing or still set to placeholder text in `.env`. | Add a valid Gemini API key to `.env` (or platform Secrets) and restart the server, or switch to a custom BYOK key in **Settings**. |
| **OpenAI / Anthropic / OpenRouter returns missing key** | No custom key saved in browser `localStorage` and no server `.env` fallback set. | Open **Settings**, paste your provider key, and click **Save Key**. |
| **Screen Share or Mic button shows permission error** | Browser blocked `getDisplayMedia` / `SpeechRecognition` (requires `HTTPS` or `localhost`, or unsupported browser). | Run on `http://localhost:3000` or HTTPS, use Chrome/Edge for Web Speech API, or use the built-in call scenarios and manual transcript input. |
| **Port `3000` already in use (`EADDRINUSE`)** | Another process is bound to port `3000`. | Stop the conflicting process or start with `PORT=3001 npm run dev`. |
| **Blank page in production** | `dist/` was not built before starting `server.ts` with `NODE_ENV=production`. | Run `npm run build` first so Express can serve `dist/index.html`. |
