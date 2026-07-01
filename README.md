# Phoenix Personal AI

Phoenix is a personal AI mentor workspace for chat, programming help, cybersecurity tutoring, long-term memory, study progress, uploads, and browser voice input.

## Quick Start

1. Install dependencies:

```powershell
npm install
```

2. Create your local environment file:

```powershell
Copy-Item .env.example .env
```

3. Open `.env` and add your OpenAI API key:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-5.4-mini
PORT=8787
```

4. Start Phoenix:

```powershell
npm run dev
```

5. Open the app:

```text
http://localhost:5173
```

## What Is Built

- Email/password authentication for separate local users.
- Optional Google sign-in with a Google OAuth client ID.
- Chat assistant powered by the OpenAI Responses API.
- Phoenix mentor personality for programming and ethical cybersecurity learning.
- Local JSON database stored in `server/data/phoenix-memory.json`.
- Per-user long-term memory, chat history, uploads, and progress.
- Separate chat threads, so each new chat becomes its own history item.
- Learning path and progress tracking.
- Subject/topic learning-path generation with selectable lessons.
- Upload support for text/code files, DOCX, PDFs with graceful fallback, and image placeholders.
- Browser speech recognition and spoken replies where supported.
- Installable PWA support for Android and desktop browsers.
- Privacy-friendly starter setup with secrets kept in `.env`.

## Project Structure

```text
src/
  main.tsx          React Phoenix workspace
  styles.css        App styling
server/
  index.js          API routes
  phoenixPrompt.js  Phoenix behavior and safety prompt
  storage.js        Local JSON memory store
```

## Notes

The app will open without an API key, but chat responses require `OPENAI_API_KEY` in `.env`.

The default model is `gpt-5.4-mini` because it is cheaper than `gpt-5.5` and still good for personal tutoring, coding help, and study planning. You can change `OPENAI_MODEL` later if you want more power.

## Access From Another Device

Phoenix runs on your PC, but other devices on the same Wi-Fi can open it too.

1. Start Phoenix:

```powershell
npm run dev
```

2. Find your Windows IPv4 address:

```powershell
ipconfig
```

3. On Android or another computer connected to the same Wi-Fi, open:

```text
http://YOUR_WINDOWS_IPV4:5173
```

Example:

```text
http://192.168.1.20:5173
```

If it does not load, Windows Firewall may be blocking Node/Vite. Allow Node.js on private networks, then try again.

## Android Install

Open Phoenix in Chrome on Android, tap the browser menu, then choose **Add to Home screen** or **Install app**. This installs Phoenix as a PWA. It still needs your PC/server running unless you deploy it to hosting later.

## Adding Your OpenAI API Key

Do not commit or share your API key. If you pasted a real key into a chat or public place, rotate it in the OpenAI dashboard and use a new key.

Create the local `.env` file:

```powershell
Copy-Item .env.example .env
```

Then open `.env` and replace `your_openai_api_key_here` with your real API key:

```env
OPENAI_API_KEY=sk-your-key-goes-here
OPENAI_MODEL=gpt-5.4-mini
GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
PORT=8787
```

After saving `.env`, stop Phoenix and start it again with:

```powershell
npm run dev
```

## Google Sign-In

Google sign-in needs a Google OAuth client ID.

1. Open Google Cloud Console.
2. Create or select a project.
3. Configure the OAuth consent screen.
4. Create an OAuth Client ID for a web application.
5. Add your app origins, for example:

```text
http://localhost:5173
http://YOUR_WINDOWS_IPV4:5173
```

6. Put the client ID in both env variables:

```env
GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
```

Restart Phoenix after changing `.env`.

## Custom Learning Paths

The right learning panel includes fixed starter paths and a search box for any topic you want to learn.

Type a topic such as:

```text
Python for data analysis
Bug bounty basics
React Native
Cloud security
```

Then click **Create path**. Phoenix uses OpenAI web search to research the topic and generate a fresh lesson path with tasks and source links.

You can create several generated paths, select the one you want, then mark each lesson as **Learn this**, **Completed**, or **Skip**.

## Voice Chat

The microphone button can turn speech into text in browsers that support Web Speech, such as Chrome or Edge. Turn on **Voice chat** in the top bar, press the microphone, speak, and Phoenix will send your spoken message automatically, then read the answer aloud.

For a deeper real-time voice system later, Phoenix can be upgraded to use OpenAI's Realtime API.
