import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { promises as fs } from "node:fs";
import OpenAI from "openai";
import mammoth from "mammoth";
import {
  addConversation,
  addMemory,
  addNote,
  addUpload,
  createChatThread,
  deleteSession,
  getPublicState,
  getPrivateState,
  getUserByToken,
  loginOrRegisterGoogleUser,
  loginUser,
  registerUser,
  selectChatThread,
  updateLesson,
  updateProfile
} from "./storage.js";
import { buildPhoenixInstructions } from "./phoenixPrompt.js";

const app = express();
const port = Number(process.env.PORT || 8787);
const model = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const configuredApiKey = process.env.OPENAI_API_KEY?.startsWith("sk-") ? process.env.OPENAI_API_KEY : "";
const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
const openai = new OpenAI({ apiKey: configuredApiKey || "missing-key" });
const upload = multer({ dest: path.join(process.cwd(), "server", "uploads"), limits: { fileSize: 12 * 1024 * 1024 } });
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const distDir = path.join(process.cwd(), "dist");

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(distDir));

function getToken(req) {
  return req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
}

async function requireAuth(req, res, next) {
  const token = getToken(req);
  const user = token ? await getUserByToken(token) : null;
  if (!user) return res.status(401).json({ error: "Please sign in to use Phoenix." });
  req.user = user;
  req.token = token;
  next();
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, name: "Phoenix", model, hasApiKey: Boolean(configuredApiKey), hasGoogleClient: Boolean(googleClientId) });
});

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim();
  const password = String(req.body.password || "");
  if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
  if (!emailPattern.test(email)) return res.status(400).json({ error: "Enter a valid email address, like name@example.com." });
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });
  try {
    res.json(await registerUser({ name, email, password }));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim();
  const password = String(req.body.password || "");
  if (!emailPattern.test(email)) return res.status(400).json({ error: "Enter a valid email address, like name@example.com." });
  try {
    res.json(await loginUser({ email, password }));
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

app.post("/api/auth/google", async (req, res) => {
  const credential = String(req.body.credential || "");
  if (!googleClientId) return res.status(400).json({ error: "Add GOOGLE_CLIENT_ID to .env to enable Google sign-in." });
  if (!credential) return res.status(400).json({ error: "Google credential is required." });

  let googleResponse;
  let profile;
  try {
    googleResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    profile = await googleResponse.json();
  } catch {
    return res.status(502).json({ error: "Phoenix could not reach Google to verify sign-in. Check your internet connection and try again." });
  }
  if (!googleResponse.ok) return res.status(401).json({ error: "Google sign-in could not be verified. Check that this site origin is allowed in your Google OAuth client." });
  if (profile.aud !== googleClientId) return res.status(401).json({ error: "Google client ID does not match this app." });
  if (!profile.email_verified) return res.status(401).json({ error: "Google email is not verified." });

  res.json(await loginOrRegisterGoogleUser({ email: profile.email, name: profile.name, googleSub: profile.sub }));
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

app.post("/api/auth/logout", requireAuth, async (req, res) => {
  await deleteSession(req.token);
  res.json({ ok: true });
});

app.get("/api/state", requireAuth, async (req, res) => {
  res.json(await getPublicState(req.user.id));
});

app.post("/api/chats", requireAuth, async (req, res) => {
  res.json(await createChatThread(req.user.id));
});

app.post("/api/chats/:id/select", requireAuth, async (req, res) => {
  try {
    res.json(await selectChatThread(req.user.id, req.params.id));
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.post("/api/profile", requireAuth, async (req, res) => {
  res.json(await updateProfile(req.user.id, req.body));
});

app.post("/api/memory", requireAuth, async (req, res) => {
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Memory text is required." });
  res.json(await addMemory(req.user.id, text, "manual"));
});

app.post("/api/notes", requireAuth, async (req, res) => {
  const title = String(req.body.title || "Untitled note").trim();
  const body = String(req.body.body || "").trim();
  res.json(await addNote(req.user.id, { title, body }));
});

app.patch("/api/lessons/:id", requireAuth, async (req, res) => {
  res.json(await updateLesson(req.user.id, req.params.id, req.body));
});

function parseJsonBlock(text) {
  const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : cleaned);
}

app.post("/api/learning-path/search", requireAuth, async (req, res) => {
  const topic = String(req.body.topic || "").trim();
  const level = String(req.body.level || "beginner").trim();
  if (!topic) return res.status(400).json({ error: "Tell Phoenix what you want to learn." });
  if (!configuredApiKey) {
    return res.status(400).json({ error: "Add OPENAI_API_KEY to .env before generating web learning paths." });
  }

  let response;
  try {
    response = await openai.responses.create({
      model,
      tools: [{ type: "web_search_preview" }],
      input: [
        {
          role: "user",
          content: `
Research current beginner-to-advanced learning resources for "${topic}" and create a practical learning path.
Use web search for up-to-date topic coverage, but do not include unsafe instructions.

Return only valid JSON with this shape:
{
  "topic": "string",
  "summary": "string",
  "lessons": [
    {
      "id": "kebab-case-id",
      "title": "string",
      "track": "string",
      "status": "next",
      "score": null,
      "details": "string",
      "tasks": ["string", "string", "string"]
    }
  ],
  "sources": [
    { "title": "string", "url": "string" }
  ]
}

Rules:
- Make 5 to 8 lessons.
- Make it appropriate for a ${level} learner.
- Each task must be specific and practical.
- For cybersecurity topics, keep everything ethical, defensive, and lab-only.
`.trim()
        }
      ]
    });
  } catch (error) {
    if (error.status === 429) {
      return res.status(429).json({
        error: "Your OpenAI key is valid, but the account has no available API quota. Check billing, usage limits, or add credits in the OpenAI platform dashboard."
      });
    }
    if (error.status === 401) {
      return res.status(401).json({
        error: "OpenAI rejected the API key. Check that the key in .env is correct, active, and belongs to the right project."
      });
    }
    throw error;
  }

  const raw = response.output_text || "";
  try {
    const plan = parseJsonBlock(raw);
    res.json(plan);
  } catch {
    res.json({
      topic,
      summary: "Phoenix researched this topic, but returned an unstructured plan.",
      lessons: [
        {
          id: `${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom"}-intro`,
          title: `Start learning ${topic}`,
          track: topic,
          status: "next",
          score: null,
          details: raw.slice(0, 900) || "Ask Phoenix to regenerate this path.",
          tasks: ["Ask Phoenix for a beginner explanation", "Build a glossary", "Complete one small practice exercise"]
        }
      ],
      sources: []
    });
  }
});

async function parsePdf(filePath) {
  const { PDFParse } = await import("pdf-parse");
  const buffer = await fs.readFile(filePath);
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

app.post("/api/upload", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "File is required." });

  const ext = path.extname(req.file.originalname).toLowerCase();
  let extractedText = "";
  let imageDataUrl = "";

  try {
    if (req.file.mimetype?.startsWith("image/")) {
      const buffer = await fs.readFile(req.file.path);
      imageDataUrl = `data:${req.file.mimetype};base64,${buffer.toString("base64")}`;
      extractedText = "Phoenix received this image. Ask what you want analyzed, explained, or searched from it.";
    } else if (ext === ".pdf") {
      extractedText = await parsePdf(req.file.path);
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ path: req.file.path });
      extractedText = result.value;
    } else if ([".txt", ".md", ".csv", ".json", ".js", ".ts", ".py", ".html", ".css"].includes(ext)) {
      extractedText = await fs.readFile(req.file.path, "utf8");
    } else {
      extractedText = "Phoenix received this image or binary file. Ask about it after describing what you want analyzed.";
    }
  } catch (error) {
    extractedText = `Could not fully parse this file: ${error.message}`;
  }

  const saved = await addUpload(req.user.id, {
    name: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    extractedText: extractedText.slice(0, 12000),
    imageDataUrl
  });

  res.json({ ...saved[0], imageDataUrl: "", hasImage: Boolean(imageDataUrl) });
});

app.post("/api/chat", requireAuth, async (req, res) => {
  const message = String(req.body.message || "").trim();
  const uploadId = req.body.uploadId;
  if (!message) return res.status(400).json({ error: "Message is required." });
  if (!configuredApiKey) {
    return res.status(400).json({ error: "Add OPENAI_API_KEY to .env before chatting with Phoenix." });
  }

  const db = await getPrivateState(req.user.id);
  const selectedUpload = uploadId ? db.uploads.find((item) => item.id === uploadId) : null;
  const uploadContext = selectedUpload?.extractedText || "";
  const history = db.conversations.slice(-12).map((item) => ({
    role: item.role,
    content: item.content
  }));
  const userInput = selectedUpload?.imageDataUrl
    ? {
        role: "user",
        content: [
          { type: "input_text", text: message },
          { type: "input_image", image_url: selectedUpload.imageDataUrl }
        ]
      }
    : { role: "user", content: message };

  await addConversation(req.user.id, { role: "user", content: message });

  let response;
  try {
    response = await openai.responses.create({
      model,
      tools: [{ type: "web_search_preview" }],
      instructions: buildPhoenixInstructions(db, uploadContext),
      input: [...history, userInput],
      reasoning: { effort: "medium" }
    });
  } catch (error) {
    if (error.status === 429) {
      return res.status(429).json({
        error: "Your OpenAI key is valid, but the account has no available API quota. Check billing, usage limits, or add credits in the OpenAI platform dashboard."
      });
    }
    if (error.status === 401) {
      return res.status(401).json({
        error: "OpenAI rejected the API key. Check that the key in .env is correct, active, and belongs to the right project."
      });
    }
    throw error;
  }

  const answer = response.output_text || "I could not produce a response. Try again.";
  await addConversation(req.user.id, { role: "assistant", content: answer });

  const memoryMatch = message.match(/remember(?: that)? (.+)/i);
  if (memoryMatch?.[1]) {
    await addMemory(req.user.id, memoryMatch[1].trim(), "chat");
  }

  res.json({ answer });
});

app.get(/^(?!\/api).*/, async (_req, res) => {
  try {
    const indexPath = path.join(distDir, "index.html");
    const html = await fs.readFile(indexPath, "utf8");
    res.type("html").send(html);
  } catch {
    res.status(404).send("Not Found");
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: error.message || "Phoenix server error." });
});

app.listen(port, () => {
  console.log(`Phoenix API running at http://localhost:${port}`);
});
