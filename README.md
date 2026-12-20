# DevPilot – Coding Assistant Chat App

An AI chat app built with Express, MongoDB and the Vercel AI SDK. The chatbot plays the role of **DevPilot, a coding tutor**, remembers the conversation, and lets you pick which Gemini model answers.

**Live link:** https://YOUR-APP.vercel.app  <!-- replace after deploying -->

## Features

- **System prompt** – the bot has a role ("DevPilot", a coding tutor and programming assistant) and rules, set with `instructions` in `generateText` (`index.js`).
- **Conversation memory** – previous chats are loaded from MongoDB and sent with the new prompt using `messages`, so the AI remembers earlier questions (last 20 exchanges).
- **Model selector** – a dropdown in `home.ejs` chooses the Gemini model; the selected model generates the reply and is saved and shown with each answer.
- Markdown rendering of answers (marked + DOMPurify), "Clear" button to clear history, responsive dark terminal-style UI.

## Tech stack

Node.js, Express 5, EJS, MongoDB + Mongoose, Vercel AI SDK (`ai`, `@ai-sdk/google`), deployed on Vercel.

## Environment variables

Names only (see `.env.example`):

- `GOOGLE_GENERATIVE_AI_API_KEY`
- `MONGO_URI`

## Run locally

```bash
git clone https://github.com/YOUR-USERNAME/chat-app.git
cd chat-app
npm install
cp .env.example .env     # then fill in your own values
npm run dev
```

Open http://localhost:3000

## Deploy on Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project**, import `chat-app`.
3. Add the two environment variables above (Project Settings → Environment Variables).
4. Deploy. In MongoDB Atlas, allow access from anywhere (`0.0.0.0/0`) under Network Access so Vercel can connect.
