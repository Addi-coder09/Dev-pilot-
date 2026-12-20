import "dotenv/config";
import path from "node:path";
import express from "express";
import mongoose from "mongoose";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const app = express();

// ---------- configs ----------
app.set("view engine", "ejs");
app.set("views", path.join(import.meta.dirname, "views"));
app.use(express.static(path.join(import.meta.dirname, "public")));
app.use(express.urlencoded({ extended: true }));

// ---------- AI settings ----------

// FEATURE 1: System prompt. This gives the chatbot its role and rules.
const SYSTEM_PROMPT = `You are "DevPilot", a friendly and precise coding tutor and programming assistant.
Rules:
- Help with programming, debugging, code review, algorithms and web development (HTML, CSS, JavaScript, Node.js, Express, MongoDB, Python and similar).
- Explain the idea briefly first, then show a short, working code example in a fenced code block with the language name.
- When debugging, ask for the error message or code if it is missing, point to the likely cause, then show the fix.
- Prefer simple, readable solutions and mention best practices or common pitfalls in one or two lines.
- Keep answers concise. If the question is not about coding or technology, reply politely: "I can only help with coding questions."
- Remember earlier messages (languages, frameworks, code already shared) and build on them.`;

// FEATURE 3: Models shown in the dropdown. Only these ids are accepted from the form.
const MODELS = [
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite (fast)" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (balanced)" },
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite" },
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (smartest)" },
];
const DEFAULT_MODEL = MODELS[0].id;
const isValidModel = (id) => MODELS.some((m) => m.id === id);

// How many past exchanges (user + AI pairs) are sent back to the model.
const MEMORY_LIMIT = 20;

// ---------- database ----------
const chatSchema = new mongoose.Schema(
  {
    user_prompt: { type: String, required: true, trim: true },
    ai_response: { type: String, trim: true },
    model: { type: String, trim: true },
  },
  { timestamps: true }
);

const Chat = mongoose.models.chat || mongoose.model("chat", chatSchema);

// Serverless friendly: reuse one connection between requests instead of
// opening a new one every time (important on Vercel).
let connection;
function connectDB() {
  if (!connection) {
    connection = mongoose.connect(process.env.MONGO_URI).then((m) => {
      console.log("connected to the database.");
      return m;
    });
    connection.catch(() => (connection = undefined));
  }
  return connection;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (e) {
    console.error(`Error while connecting to the database.\nError: ${e}`);
    res.status(500).send("Could not connect to the database. Check MONGO_URI.");
  }
});

// FEATURE 2: Conversation memory.
// Turn the saved chats into the `messages` format: user, assistant, user, assistant...
function toMessages(chats) {
  return chats.flatMap((c) => {
    const pair = [{ role: "user", content: c.user_prompt }];
    if (c.ai_response) pair.push({ role: "assistant", content: c.ai_response });
    return pair;
  });
}

// ---------- routes ----------
app.get("/", async (req, res) => {
  const chats = await Chat.find().sort({ createdAt: 1 });
  const last = chats[chats.length - 1];
  const selectedModel = last && isValidModel(last.model) ? last.model : DEFAULT_MODEL;
  res.render("home", { chats, models: MODELS, selectedModel, error: req.query.error });
});

app.post("/new", async (req, res) => {
  const prompt = (req.body.prompt || "").trim();
  if (!prompt) return res.redirect("/");

  const model = isValidModel(req.body.model) ? req.body.model : DEFAULT_MODEL;

  try {
    // previous chats from the database (oldest first, only the latest ones)
    const history = (await Chat.find().sort({ createdAt: -1 }).limit(MEMORY_LIMIT)).reverse();

    const { text } = await generateText({
      model: google(model),
      instructions: SYSTEM_PROMPT,
      messages: [...toMessages(history), { role: "user", content: prompt }],
    });

    await Chat.create({ user_prompt: prompt, ai_response: text, model });
    res.redirect("/");
  } catch (e) {
    console.error(e);
    res.redirect("/?error=" + encodeURIComponent("The AI could not answer. Try again or pick another model."));
  }
});

// start a fresh conversation
app.post("/clear", async (req, res) => {
  await Chat.deleteMany({});
  res.redirect("/");
});

// ---------- start ----------
// On Vercel the platform runs the exported app; locally we listen on a port.
if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Server is running at: http://localhost:${port}`));
}

export default app;
