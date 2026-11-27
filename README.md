# BoloForm

BoloForm is a practice app for a **sample scholarship form**. It explains each field in English or Hindi, accepts typed answers, and can use the browser's speech recognition and speech synthesis. A scripted demo is available when voice recognition is unreliable. The app never submits the form.

Form answers and the conversation stay in the browser's current page state. There is no account, database, analytics, or answer persistence. The server keeps a short-lived per-IP request count for rate limiting. Browser speech services process voice. When the optional Gemini helper is configured, it receives a question or unclear transcript for one field at a time.

## Run locally

Use Node.js and npm.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env.local`, then restart the dev server. The key is read only by the server route. If they are unset or the provider fails, local parsing and explanations continue to work. Your existing `.env` file also works with Next.js. Keep either file private.

Open `/` for the landing page or `/fill` for the workspace. `/fill?record=1` opens a larger recording layout. Select **Play scripted demo** to start its fictional three-field sequence.

## Change the sample form

Edit [`src/data/forms/scholarship.json`](src/data/forms/scholarship.json). Each field needs a unique `id`, English and Hindi labels and explanations, an example, common mistakes, documents needed, `required`, and a supported type (`text`, `number`, `date`, or `select`). Select fields need `options`. The UI reads this data automatically. If you add a field with a special format, update the deterministic parser in [`src/lib/parsers.ts`](src/lib/parsers.ts) and its tests.

## Checks

```sh
npm run lint
npm run type-check
npm test
npm run build
```

## Deploy to Vercel

Import this repository as a Next.js project in Vercel. Add `GEMINI_API_KEY` and `GEMINI_MODEL` in the project's environment settings and redeploy. Do not commit `.env` or `.env.local`. HTTPS is required for microphone access in deployed browsers. The in-memory rate limit resets when server instances restart and is per instance.

## Known limitations

SpeechRecognition support and Hindi accuracy vary by browser and microphone. The browser's speech service may rely on its own network processing. The Gemini helper is restricted to explanations and ambiguous answer extraction, and it can be unavailable or wrong. Review every answer and verify requirements against the official source. Copy summary writes text to the clipboard only when you select it. The demo fills three fictional fields.
