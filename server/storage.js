import { promises as fs } from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { v4 as uuid } from "uuid";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "phoenix-memory.json");

const defaultUserData = {
  profile: {
    name: "Learner",
    goals: ["programming", "cybersecurity"],
    tone: "friendly, clear, encouraging",
    level: "beginner"
  },
  memories: [],
  conversations: [],
  activeChatId: null,
  chatThreads: [],
  lessons: [
    {
      id: "linux-basics",
      title: "Linux Basics",
      track: "Cybersecurity",
      status: "next",
      score: null,
      details: "Terminal navigation, files, permissions, processes, package managers, and safe lab habits.",
      tasks: ["Use pwd, ls, cd, cp, mv, rm safely", "Explain Linux file permissions", "Create a tiny command cheat sheet"]
    },
    {
      id: "python-foundations",
      title: "Python Foundations",
      track: "Programming",
      status: "next",
      score: null,
      details: "Variables, functions, loops, lists, dictionaries, files, errors, and small automation scripts.",
      tasks: ["Write a password strength checker", "Practice functions and loops", "Ask Phoenix to review your code"]
    },
    {
      id: "networking-101",
      title: "Networking 101",
      track: "Cybersecurity",
      status: "next",
      score: null,
      details: "IP addresses, ports, DNS, HTTP, TCP/UDP, routing, firewalls, and defensive troubleshooting.",
      tasks: ["Explain DNS in your own words", "Map common ports to services", "Run safe local network commands"]
    }
  ],
  notes: [],
  uploads: [],
  achievements: []
};

const defaultDb = {
  version: 2,
  users: [],
  sessions: []
};

function cloneDefaultUserData() {
  return JSON.parse(JSON.stringify(defaultUserData));
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), candidate);
}

function normalizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email
  };
}

function makeThread(title = "New chat", messages = []) {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    title,
    messages,
    createdAt: now,
    updatedAt: now
  };
}

function migrateDb(db) {
  if (Array.isArray(db.users)) {
    return {
      ...defaultDb,
      ...db,
      users: db.users.map((user) => ({
        ...user,
        data: {
          ...cloneDefaultUserData(),
          ...(user.data || {})
        }
      }))
    };
  }

  return {
    ...defaultDb,
    users: [
      {
        id: uuid(),
        name: db.profile?.name || "Learner",
        email: "local@phoenix.app",
        passwordHash: hashPassword("phoenix123"),
        createdAt: new Date().toISOString(),
        data: {
          ...cloneDefaultUserData(),
          profile: db.profile || defaultUserData.profile,
          memories: db.memories || [],
          conversations: db.conversations || [],
          lessons: db.lessons || defaultUserData.lessons,
          notes: db.notes || [],
          uploads: db.uploads || [],
          achievements: db.achievements || []
        }
      }
    ],
    sessions: []
  };
}

async function ensureDb() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dbPath);
  } catch {
    await fs.writeFile(dbPath, JSON.stringify(defaultDb, null, 2));
  }
}

export async function readDb() {
  await ensureDb();
  const raw = await fs.readFile(dbPath, "utf8");
  const db = migrateDb(JSON.parse(raw));
  return db;
}

export async function writeDb(db) {
  await ensureDb();
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
}

function getUserData(db, userId) {
  const user = db.users.find((item) => item.id === userId);
  if (!user) throw new Error("User not found.");
  user.data = { ...cloneDefaultUserData(), ...(user.data || {}) };
  if (!Array.isArray(user.data.chatThreads) || user.data.chatThreads.length === 0) {
    const thread = makeThread("Imported chat", user.data.conversations || []);
    user.data.chatThreads = [thread];
    user.data.activeChatId = thread.id;
  }
  if (!user.data.activeChatId || !user.data.chatThreads.some((thread) => thread.id === user.data.activeChatId)) {
    user.data.activeChatId = user.data.chatThreads[0]?.id || null;
  }
  const activeThread = user.data.chatThreads.find((thread) => thread.id === user.data.activeChatId);
  user.data.conversations = activeThread?.messages || [];
  user.data.lessons = user.data.lessons.map((lesson) => {
    const seeded = defaultUserData.lessons.find((item) => item.id === lesson.id);
    return {
      ...seeded,
      ...lesson,
      status: lesson.status === "locked" ? "next" : lesson.status
    };
  });
  return user.data;
}

export async function getPublicState(userId) {
  const db = await readDb();
  const data = getUserData(db, userId);
  return {
    ...data,
    uploads: data.uploads.map((upload) => ({
      ...upload,
      imageDataUrl: upload.imageDataUrl ? "" : undefined,
      hasImage: Boolean(upload.imageDataUrl)
    }))
  };
}

export async function getPrivateState(userId) {
  const db = await readDb();
  return getUserData(db, userId);
}

export async function registerUser({ name, email, password }) {
  const db = await readDb();
  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.some((user) => user.email === normalizedEmail)) {
    const existing = db.users.find((user) => user.email === normalizedEmail);
    if (existing?.googleSub && !existing.passwordHash) {
      throw new Error("This email was created with Google. Use Google sign-in for this account.");
    }
    throw new Error("An account with this email already exists. Use Sign in instead.");
  }
  const user = {
    id: uuid(),
    name: name.trim() || "Learner",
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    data: {
      ...cloneDefaultUserData(),
      profile: {
        ...cloneDefaultUserData().profile,
        name: name.trim() || "Learner"
      }
    }
  };
  db.users.push(user);
  const session = createSessionRecord(user.id);
  db.sessions.push(session);
  await writeDb(db);
  return { user: normalizeUser(user), token: session.token };
}

export async function loginOrRegisterGoogleUser({ email, name, googleSub }) {
  const db = await readDb();
  const normalizedEmail = email.trim().toLowerCase();
  let user = db.users.find((item) => item.email === normalizedEmail);
  if (!user) {
    user = {
      id: uuid(),
      name: name || "Learner",
      email: normalizedEmail,
      googleSub,
      passwordHash: "",
      createdAt: new Date().toISOString(),
      data: {
        ...cloneDefaultUserData(),
        profile: {
          ...cloneDefaultUserData().profile,
          name: name || "Learner"
        }
      }
    };
    db.users.push(user);
  } else {
    user.googleSub = googleSub || user.googleSub;
  }
  const session = createSessionRecord(user.id);
  db.sessions.push(session);
  await writeDb(db);
  return { user: normalizeUser(user), token: session.token };
}

export async function loginUser({ email, password }) {
  const db = await readDb();
  const user = db.users.find((item) => item.email === email.trim().toLowerCase());
  if (user?.googleSub && !user.passwordHash) {
    throw new Error("This account uses Google sign-in. Use the Google button instead.");
  }
  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Invalid email or password.");
  }
  const session = createSessionRecord(user.id);
  db.sessions.push(session);
  await writeDb(db);
  return { user: normalizeUser(user), token: session.token };
}

function createSessionRecord(userId) {
  return {
    id: uuid(),
    userId,
    token: crypto.randomBytes(32).toString("hex"),
    createdAt: new Date().toISOString()
  };
}

export async function getUserByToken(token) {
  const db = await readDb();
  const session = db.sessions.find((item) => item.token === token);
  if (!session) return null;
  const user = db.users.find((item) => item.id === session.userId);
  return user ? normalizeUser(user) : null;
}

export async function deleteSession(token) {
  const db = await readDb();
  db.sessions = db.sessions.filter((item) => item.token !== token);
  await writeDb(db);
}

export async function addConversation(userId, { role, content }) {
  const db = await readDb();
  const data = getUserData(db, userId);
  let thread = data.chatThreads.find((item) => item.id === data.activeChatId);
  if (!thread) {
    thread = makeThread();
    data.chatThreads.unshift(thread);
    data.activeChatId = thread.id;
  }
  const last = thread.messages.at(-1);
  if (!(last?.role === role && last?.content === content)) {
    const message = { id: uuid(), role, content, createdAt: new Date().toISOString() };
    thread.messages.push(message);
    thread.updatedAt = message.createdAt;
    if (role === "user" && (!thread.title || thread.title === "New chat" || thread.title === "Imported chat")) {
      thread.title = content.slice(0, 46) || "New chat";
    }
  }
  thread.messages = thread.messages.slice(-80);
  data.conversations = thread.messages;
  data.chatThreads = data.chatThreads
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 40);
  await writeDb(db);
  return data.conversations;
}

export async function createChatThread(userId) {
  const db = await readDb();
  const data = getUserData(db, userId);
  const thread = makeThread();
  data.chatThreads.unshift(thread);
  data.activeChatId = thread.id;
  data.conversations = [];
  await writeDb(db);
  return getUserData(db, userId);
}

export async function selectChatThread(userId, threadId) {
  const db = await readDb();
  const data = getUserData(db, userId);
  if (!data.chatThreads.some((thread) => thread.id === threadId)) {
    throw new Error("Chat not found.");
  }
  data.activeChatId = threadId;
  await writeDb(db);
  return getUserData(db, userId);
}

export async function addMemory(userId, text, source = "chat") {
  const db = await readDb();
  const data = getUserData(db, userId);
  data.memories.unshift({ id: uuid(), text, source, createdAt: new Date().toISOString() });
  data.memories = data.memories.slice(0, 100);
  await writeDb(db);
  return data.memories;
}

export async function updateProfile(userId, profilePatch) {
  const db = await readDb();
  const data = getUserData(db, userId);
  data.profile = { ...data.profile, ...profilePatch };
  await writeDb(db);
  return data.profile;
}

export async function addNote(userId, note) {
  const db = await readDb();
  const data = getUserData(db, userId);
  data.notes.unshift({ id: uuid(), createdAt: new Date().toISOString(), ...note });
  await writeDb(db);
  return data.notes;
}

export async function updateLesson(userId, lessonId, patch) {
  const db = await readDb();
  const data = getUserData(db, userId);
  data.lessons = data.lessons.map((lesson) =>
    lesson.id === lessonId ? { ...lesson, ...patch, updatedAt: new Date().toISOString() } : lesson
  );
  if (patch.status === "complete" && !data.achievements.some((achievement) => achievement.lessonId === lessonId)) {
    data.achievements.unshift({
      id: uuid(),
      lessonId,
      title: "Lesson completed",
      createdAt: new Date().toISOString()
    });
  }
  await writeDb(db);
  return data.lessons;
}

export async function addUpload(userId, upload) {
  const db = await readDb();
  const data = getUserData(db, userId);
  data.uploads.unshift({ id: uuid(), createdAt: new Date().toISOString(), ...upload });
  await writeDb(db);
  return data.uploads;
}
