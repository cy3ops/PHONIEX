import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Brain,
  ChevronDown,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  History,
  Headphones,
  ImageUp,
  LogOut,
  MessageSquarePlus,
  Mic,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2
} from "lucide-react";
import "./styles.css";

type Role = "user" | "assistant";

type Conversation = {
  id: string;
  role: Role;
  content: string;
  createdAt: string;
};

type Lesson = {
  id: string;
  title: string;
  track: string;
  status: "locked" | "next" | "complete" | "skipped";
  score: number | null;
  details?: string;
  tasks?: string[];
};

type LearningSubject = "python" | "cybersecurity" | "web" | "linux";

type LearningPlan = {
  topic: string;
  summary: string;
  lessons: Lesson[];
  sources?: { title: string; url: string }[];
};

const learningPaths: Record<LearningSubject, Lesson[]> = {
  python: [
    {
      id: "python-basics",
      title: "Python Basics",
      track: "Python",
      status: "next",
      score: null,
      details: "Syntax, variables, data types, input/output, and writing your first useful scripts.",
      tasks: ["Print formatted text", "Use variables and input", "Build a tiny calculator"]
    },
    {
      id: "python-control-flow",
      title: "Control Flow",
      track: "Python",
      status: "next",
      score: null,
      details: "If statements, loops, booleans, comparisons, and solving small logic problems.",
      tasks: ["Write if/else checks", "Use for and while loops", "Solve 5 beginner logic drills"]
    },
    {
      id: "python-functions",
      title: "Functions & Modules",
      track: "Python",
      status: "next",
      score: null,
      details: "Reusable functions, parameters, return values, imports, and clean file organization.",
      tasks: ["Create 5 reusable functions", "Import a standard module", "Refactor one script"]
    },
    {
      id: "python-projects",
      title: "Python Projects",
      track: "Python",
      status: "next",
      score: null,
      details: "Apply Python by building tools like a password checker, file organizer, quiz app, and web scraper.",
      tasks: ["Build a password checker", "Read/write files", "Ask Phoenix for a code review"]
    }
  ],
  cybersecurity: [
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
      id: "networking-101",
      title: "Networking 101",
      track: "Cybersecurity",
      status: "next",
      score: null,
      details: "IP addresses, ports, DNS, HTTP, TCP/UDP, routing, firewalls, and defensive troubleshooting.",
      tasks: ["Explain DNS in your own words", "Map common ports to services", "Run safe local network commands"]
    },
    {
      id: "web-security",
      title: "Web Security",
      track: "Cybersecurity",
      status: "next",
      score: null,
      details: "HTTP, authentication, input validation, XSS, SQL injection concepts, and defensive fixes.",
      tasks: ["Learn OWASP Top 10 basics", "Identify unsafe input handling", "Write defensive validation notes"]
    },
    {
      id: "defensive-labs",
      title: "Defensive Labs",
      track: "Cybersecurity",
      status: "next",
      score: null,
      details: "Logs, alerts, incident notes, secure configuration, and ethical lab-only practice.",
      tasks: ["Read sample logs", "Make an incident checklist", "Explain mitigations for one vulnerability"]
    }
  ],
  web: [
    {
      id: "html-css",
      title: "HTML & CSS",
      track: "Web Development",
      status: "next",
      score: null,
      details: "Semantic HTML, layout, forms, responsive CSS, and accessible page structure.",
      tasks: ["Build a profile page", "Create a responsive grid", "Style a form"]
    },
    {
      id: "javascript-basics",
      title: "JavaScript Basics",
      track: "Web Development",
      status: "next",
      score: null,
      details: "Variables, functions, DOM events, arrays, objects, and browser interaction.",
      tasks: ["Handle a button click", "Update the DOM", "Build a small quiz"]
    },
    {
      id: "react-foundations",
      title: "React Foundations",
      track: "Web Development",
      status: "next",
      score: null,
      details: "Components, props, state, effects, forms, and organizing a frontend app.",
      tasks: ["Create reusable components", "Manage state", "Fetch data from an API"]
    }
  ],
  linux: [
    {
      id: "linux-terminal",
      title: "Terminal Comfort",
      track: "Linux",
      status: "next",
      score: null,
      details: "Navigation, command help, file operations, and shell confidence.",
      tasks: ["Use man/help", "Move and copy files", "Create folders safely"]
    },
    {
      id: "linux-permissions",
      title: "Users & Permissions",
      track: "Linux",
      status: "next",
      score: null,
      details: "Users, groups, chmod, chown, sudo, services, and secure defaults.",
      tasks: ["Explain rwx permissions", "Read file ownership", "Understand sudo"]
    },
    {
      id: "linux-admin",
      title: "Admin Basics",
      track: "Linux",
      status: "next",
      score: null,
      details: "Packages, processes, logs, networking commands, and troubleshooting.",
      tasks: ["Inspect processes", "Read logs", "Check network configuration"]
    }
  ]
};

const promptChips = [
  "Make me a Python study plan",
  "Explain networking like I am new",
  "Review my code step by step",
  "Quiz me on cybersecurity basics"
];

const dailyChallenges = [
  "Build a Python password strength checker, then ask Phoenix to review it for readability and security edge cases.",
  "Explain DNS in your own words, then ask Phoenix to quiz you with 5 questions.",
  "Write a tiny JavaScript counter app and ask Phoenix to improve the code structure.",
  "Create a Linux command cheat sheet for file navigation and permissions.",
  "Read about HTTP status codes, then ask Phoenix for a real-world troubleshooting exercise.",
  "Build a small Python quiz app using functions, lists, and loops.",
  "Review one cybersecurity news topic and ask Phoenix to explain the defensive lesson."
];

function getDailyChallenge() {
  const dayNumber = Math.floor(Date.now() / 86_400_000);
  return dailyChallenges[dayNumber % dailyChallenges.length];
}

type Upload = {
  id: string;
  name: string;
  mimeType?: string;
  extractedText: string;
  imageDataUrl?: string;
  hasImage?: boolean;
  createdAt: string;
};

type ChatStyle = {
  accent: string;
  userBubble: string;
  assistantBubble: string;
  fontFamily: string;
};

const defaultChatStyle: ChatStyle = {
  accent: "#e86d37",
  userBubble: "#2e6f71",
  assistantBubble: "rgba(255, 255, 255, 0.08)",
  fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
};

const fontOptions = [
  { label: "System", value: defaultChatStyle.fontFamily },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Trebuchet", value: "Trebuchet MS, Verdana, sans-serif" },
  { label: "Georgia", value: "Georgia, Times New Roman, serif" },
  { label: "Times", value: "Times New Roman, Times, serif" },
  { label: "Courier", value: "Courier New, Courier, monospace" },
  { label: "Cascadia", value: "Cascadia Code, Consolas, Courier New, monospace" },
  { label: "Segoe", value: "Segoe UI, Arial, sans-serif" },
  { label: "Comic", value: "Comic Sans MS, Comic Sans, cursive" },
  { label: "Impact", value: "Impact, Haettenschweiler, Arial Narrow Bold, sans-serif" }
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type PhoenixState = {
  profile: { name: string; goals: string[]; level: string; tone: string };
  memories: { id: string; text: string; source: string; createdAt: string }[];
  conversations: Conversation[];
  activeChatId: string | null;
  chatThreads: { id: string; title: string; messages: Conversation[]; createdAt: string; updatedAt: string }[];
  lessons: Lesson[];
  notes: { id: string; title: string; body: string; createdAt: string }[];
  uploads: Upload[];
  achievements: { id: string; title: string; lessonId: string; createdAt: string }[];
};

type AuthUser = {
  id: string;
  name: string;
  email: string;
};

const api = async <T,>(path: string, options?: RequestInit): Promise<T> => {
  const token = localStorage.getItem("phoenix_token");
  const response = await fetch(path, {
    ...options,
    headers:
      options?.body instanceof FormData
        ? { Authorization: token ? `Bearer ${token}` : "", ...options.headers }
        : { "Content-Type": "application/json", Authorization: token ? `Bearer ${token}` : "", ...options?.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
};

function MessageContent({ content }: { content: string }) {
  const parts = content.split(/```([\s\S]*?)```/g);
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 0) return part ? <p key={index}>{part}</p> : null;
        const firstLine = part.split("\n")[0]?.trim();
        const hasLanguage = firstLine && !firstLine.includes(" ") && firstLine.length < 18;
        const code = hasLanguage ? part.split("\n").slice(1).join("\n") : part;
        return (
          <div className="code-block" key={index}>
            <div className="code-header">
              <span>{hasLanguage ? firstLine : "code"}</span>
              <button onClick={() => navigator.clipboard?.writeText(code)}>
                <Copy size={14} />
                <span>Copy</span>
              </button>
            </div>
            <pre><code>{code.trim()}</code></pre>
          </div>
        );
      })}
    </>
  );
}

function useSpeech() {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const supported = typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window);

  const listen = (onText: (text: string) => void) => {
    if (!supported) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event: any) => onText(event.results[0][0].transcript);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 800));
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  };

  return { supported, listening, listen, speak };
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<PhoenixState | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedUpload, setSelectedUpload] = useState("");
  const [memoryText, setMemoryText] = useState("");
  const [toneText, setToneText] = useState("");
  const [chatStyle, setChatStyle] = useState<ChatStyle>(() => {
    try {
      return { ...defaultChatStyle, ...JSON.parse(localStorage.getItem("phoenix_chat_style") || "{}") };
    } catch {
      return defaultChatStyle;
    }
  });
  const [activeMode, setActiveMode] = useState("chat");
  const [voiceChat, setVoiceChat] = useState(false);
  const [learningSubject, setLearningSubject] = useState<LearningSubject>("python");
  const [customSubject, setCustomSubject] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [generatedPlans, setGeneratedPlans] = useState<LearningPlan[]>([]);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState<number | null>(null);
  const [pathBusy, setPathBusy] = useState(false);
  const [lessonProgress, setLessonProgress] = useState<Record<string, Pick<Lesson, "status" | "score">>>({});
  const { supported, listening, listen, speak } = useSpeech();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dailyChallenge = useMemo(() => getDailyChallenge(), []);
  const currentOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";

  const visibleLessons = useMemo(
    () => {
      const selectedPlan = selectedPlanIndex === null ? null : generatedPlans[selectedPlanIndex];
      const baseLessons = selectedPlan?.lessons?.length ? selectedPlan.lessons : learningPaths[learningSubject];
      return baseLessons.map((lesson) => ({
        ...lesson,
        ...lessonProgress[lesson.id]
      }));
    },
    [generatedPlans, learningSubject, lessonProgress, selectedPlanIndex]
  );
  const completedLessons = useMemo(() => visibleLessons.filter((lesson) => lesson.status === "complete").length, [visibleLessons]);
  const totalLessons = visibleLessons.length || 1;
  const appStyle = {
    "--accent": chatStyle.accent,
    "--user-bubble": chatStyle.userBubble,
    "--assistant-bubble": chatStyle.assistantBubble,
    "--chat-font": chatStyle.fontFamily
  } as React.CSSProperties;

  const loadState = async () => {
    setState(await api<PhoenixState>("/api/state"));
  };

  useEffect(() => {
    const token = localStorage.getItem("phoenix_token");
    if (!token) return;
    api<{ user: AuthUser }>("/api/auth/me")
      .then((result) => {
        setUser(result.user);
        return loadState();
      })
      .catch(() => {
        localStorage.removeItem("phoenix_token");
        setUser(null);
        setState(null);
      });
  }, []);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || user) return;
    const existing = document.querySelector("script[src='https://accounts.google.com/gsi/client']");
    const script = existing || document.createElement("script");
    script.setAttribute("src", "https://accounts.google.com/gsi/client");
    script.setAttribute("async", "true");
    script.setAttribute("defer", "true");
    if (!existing) document.body.appendChild(script);
    script.addEventListener("load", () => {
      const google = (window as any).google;
      if (!google) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: { credential: string }) => {
          try {
            const result = await api<{ user: AuthUser; token: string }>("/api/auth/google", {
              method: "POST",
              body: JSON.stringify({ credential: response.credential })
            });
            localStorage.setItem("phoenix_token", result.token);
            setUser(result.user);
            await loadState();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Google sign-in failed");
          }
        }
      });
      google.accounts.id.renderButton(document.getElementById("googleSignIn"), {
        theme: "outline",
        size: "large",
        width: 360
      });
    });
  }, [user]);

  useEffect(() => {
    if (!state) return;
    setToneText(state.profile.tone || "");
    setLessonProgress((current) => {
      const next = { ...current };
      state.lessons.forEach((lesson) => {
        next[lesson.id] = { status: lesson.status, score: lesson.score };
      });
      return next;
    });
  }, [state]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state?.conversations.length]);

  useEffect(() => {
    localStorage.setItem("phoenix_chat_style", JSON.stringify(chatStyle));
  }, [chatStyle]);

  const modes = [
    {
      id: "chat",
      label: "Chat Assistant",
      icon: Brain,
      title: "Ask, learn, upload, practice, remember.",
      starter: "Explain this step by step:"
    },
    {
      id: "code",
      label: "Coding Mentor",
      icon: Code2,
      title: "Build skills with code reviews, exercises, and bug fixes.",
      starter: "Act as my coding mentor. Teach me"
    },
    {
      id: "cyber",
      label: "Cyber Tutor",
      icon: ShieldCheck,
      title: "Study ethical cybersecurity with labs, quizzes, and defense.",
      starter: "Create a safe cybersecurity lesson about"
    },
    {
      id: "workspace",
      label: "Smart Workspace",
      icon: BookOpen,
      title: "Review your notes, files, memories, and study progress.",
      starter: "Summarize my current progress and suggest what to study next."
    }
  ];
  const currentMode = modes.find((mode) => mode.id === activeMode) || modes[0];

  const sendMessage = async (overrideMessage?: string) => {
    const outgoing = (overrideMessage ?? message).trim();
    if (!outgoing || busy) return;
    setMessage("");
    setBusy(true);
    setError("");
    setState((current) =>
      current
        ? {
            ...current,
            conversations: [
              ...current.conversations,
              { id: crypto.randomUUID(), role: "user", content: outgoing, createdAt: new Date().toISOString() }
            ]
          }
        : current
    );

    try {
      const result = await api<{ answer: string }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: outgoing, uploadId: selectedUpload || undefined })
      });
      await loadState();
      speak(result.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat failed");
      await loadState();
    } finally {
      setBusy(false);
    }
  };

  const uploadFile = async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    setBusy(true);
    setError("");
    try {
      const uploaded = await api<Upload>("/api/upload", { method: "POST", body: form });
      setSelectedUpload(uploaded.id);
      await loadState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const saveMemory = async () => {
    if (!memoryText.trim()) return;
    await api("/api/memory", { method: "POST", body: JSON.stringify({ text: memoryText.trim() }) });
    setMemoryText("");
    await loadState();
  };

  const saveTone = async () => {
    await api("/api/profile", { method: "POST", body: JSON.stringify({ tone: toneText.trim() || "friendly, clear, encouraging" }) });
    await loadState();
  };

  const completeLesson = async (lesson: Lesson) => {
    const nextStatus = lesson.status === "complete" ? "next" : "complete";
    setLessonProgress((current) => ({
      ...current,
      [lesson.id]: { status: nextStatus, score: nextStatus === "complete" ? 100 : null }
    }));
    if (state?.lessons.some((item) => item.id === lesson.id)) {
      await api(`/api/lessons/${lesson.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, score: nextStatus === "complete" ? 100 : null })
      });
      await loadState();
    }
  };

  const setLessonStatus = async (lesson: Lesson, status: Lesson["status"]) => {
    setLessonProgress((current) => ({
      ...current,
      [lesson.id]: { status, score: status === "complete" ? 100 : null }
    }));
    if (state?.lessons.some((item) => item.id === lesson.id)) {
      await api(`/api/lessons/${lesson.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, score: status === "complete" ? 100 : null })
      });
      await loadState();
    }
  };

  const createLearningPath = async () => {
    const subject = customSubject.trim() || customTopic.trim();
    const topic = customTopic.trim();
    if (!subject || pathBusy) return;
    setPathBusy(true);
    setError("");
    try {
      const query = topic && subject !== topic ? `${topic} in ${subject}` : subject;
      const plan = await api<LearningPlan>("/api/learning-path/search", {
        method: "POST",
        body: JSON.stringify({ topic: query, level: state?.profile.level || "beginner" })
      });
      const normalizedPlan = {
        ...plan,
        lessons: plan.lessons.map((lesson, index) => ({
          ...lesson,
          id: lesson.id || `${plan.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index + 1}`,
          status: "next" as const,
          score: null
        }))
      };
      setGeneratedPlans((plans) => [normalizedPlan, ...plans].slice(0, 8));
      setSelectedPlanIndex(0);
      setActiveMode("workspace");
      setMessage(`I want to learn ${query}. Use my generated learning path and quiz me on lesson 1.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a learning path.");
    } finally {
      setPathBusy(false);
    }
  };

  const startVoiceTurn = () => {
    listen((text) => {
      if (voiceChat) {
        sendMessage(text);
      } else {
        setMessage(text);
      }
    });
  };

  const submitAuth = async () => {
    const email = authForm.email.trim();
    if (!emailPattern.test(email)) {
      setError("Enter a valid email address, like name@example.com.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<{ user: AuthUser; token: string }>(`/api/auth/${authMode}`, {
        method: "POST",
        body: JSON.stringify({ ...authForm, email })
      });
      localStorage.setItem("phoenix_token", result.token);
      setUser(result.user);
      await loadState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const newChat = async () => {
    const nextState = await api<PhoenixState>("/api/chats", { method: "POST" });
    setState(nextState);
    setMessage("");
  };

  const selectChat = async (chatId: string) => {
    const nextState = await api<PhoenixState>(`/api/chats/${chatId}/select`, { method: "POST" });
    setState(nextState);
  };

  const logout = async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Local logout still works if the server session is already gone.
    }
    localStorage.removeItem("phoenix_token");
    setUser(null);
    setState(null);
  };

  const renderChatStyleControls = () => (
    <section className="panel style-panel">
      <div className="panel-title">
        <Sparkles size={17} />
        <span>Chat style</span>
      </div>
      <label>
        <span>Accent</span>
        <input type="color" value={chatStyle.accent} onChange={(event) => setChatStyle((style) => ({ ...style, accent: event.target.value }))} />
      </label>
      <label>
        <span>Your chat</span>
        <input type="color" value={chatStyle.userBubble} onChange={(event) => setChatStyle((style) => ({ ...style, userBubble: event.target.value }))} />
      </label>
      <label>
        <span>Phoenix chat</span>
        <input type="color" value={chatStyle.assistantBubble.startsWith("#") ? chatStyle.assistantBubble : "#252a2f"} onChange={(event) => setChatStyle((style) => ({ ...style, assistantBubble: event.target.value }))} />
      </label>
      <label className="font-style-row">
        <span>Font</span>
        <select value={chatStyle.fontFamily} onChange={(event) => setChatStyle((style) => ({ ...style, fontFamily: event.target.value }))}>
          {fontOptions.map((font) => <option key={font.label} value={font.value}>{font.label}</option>)}
        </select>
      </label>
      <button onClick={() => setChatStyle(defaultChatStyle)}>Reset style</button>
    </section>
  );

  if (!user) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <div className="brand auth-brand">
            <div className="brand-mark phoenix-mark" aria-hidden="true" />
            <div>
              <h1>Phoenix</h1>
              <p>Your private AI learning companion</p>
            </div>
          </div>
          <div className="auth-tabs">
            <button className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>Sign in</button>
            <button className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>Create account</button>
          </div>
          <div id="googleSignIn" className="google-signin" />
          <div className="auth-divider"><span>or use email</span></div>
          {authMode === "register" && (
            <input
              value={authForm.name}
              onChange={(event) => setAuthForm((form) => ({ ...form, name: event.target.value }))}
              placeholder="Your name"
            />
          )}
          <input
            value={authForm.email}
            onChange={(event) => setAuthForm((form) => ({ ...form, email: event.target.value }))}
            placeholder="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
          />
          <div className="password-field">
            <input
              value={authForm.password}
              onChange={(event) => setAuthForm((form) => ({ ...form, password: event.target.value }))}
              onKeyDown={(event) => {
                if (event.key === "Enter") submitAuth();
              }}
              placeholder="Password"
              type={showPassword ? "text" : "password"}
            />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {error && <div className="error-banner">{error}</div>}
          <button className="auth-submit" onClick={submitAuth} disabled={busy || !authForm.email.trim() || !authForm.password || !emailPattern.test(authForm.email.trim())}>
            {busy ? "Working..." : authMode === "login" ? "Sign in" : "Create account"}
          </button>
          <p className="auth-note">Your memory, chats, uploads, and progress are kept in this app's local database.</p>
          <p className="auth-note">Google sign-in needs this origin in Google Cloud: {currentOrigin}</p>
        </section>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="loading">
        <Flame size={42} />
        <span>Starting Phoenix...</span>
      </main>
    );
  }

  return (
    <main className="app-shell" style={appStyle}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark phoenix-mark" aria-hidden="true" />
          <div>
            <h1>Phoenix</h1>
            <p>{user.name}</p>
          </div>
        </div>

        <section className="panel profile-panel">
          <div className="panel-title">
            <Sparkles size={17} />
            <span>{state.profile.name}</span>
          </div>
          <p>{state.profile.level} learner focused on {state.profile.goals.join(", ")}.</p>
          <div className="tone-editor">
            <input value={toneText} onChange={(event) => setToneText(event.target.value)} placeholder="Phoenix personality" />
            <button onClick={saveTone}>Save</button>
          </div>
          <div className="progress-track">
            <div style={{ width: `${(completedLessons / totalLessons) * 100}%` }} />
          </div>
          <strong>{completedLessons}/{totalLessons} lessons complete</strong>
        </section>

        <section className="nav-stack">
          {modes.map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                className={`nav-item ${activeMode === mode.id ? "active" : ""}`}
                onClick={() => {
                  setActiveMode(mode.id);
                  setMessage(mode.starter);
                }}
              >
                <Icon size={18} /> {mode.label}
              </button>
            );
          })}
        </section>

        {renderChatStyleControls()}

        <section className="panel history-panel">
          <div className="panel-title">
            <History size={17} />
            <span>Chat history</span>
          </div>
          <button className="new-chat-button" onClick={newChat}>
            <MessageSquarePlus size={16} />
            <span>New chat</span>
          </button>
          <div className="history-list">
            {state.chatThreads.length === 0 ? (
              <p>No chats yet.</p>
            ) : (
              state.chatThreads.slice(0, 8).map((thread) => (
                <button key={thread.id} className={thread.id === state.activeChatId ? "active" : ""} onClick={() => selectChat(thread.id)}>
                  <strong>{thread.title || "New chat"}</strong>
                  <span>{thread.messages.at(-1)?.content || "No messages yet"}</span>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="panel memory-panel">
          <div className="panel-title">
            <Brain size={17} />
            <span>Long-term memory</span>
          </div>
          <div className="memory-input">
            <input value={memoryText} onChange={(event) => setMemoryText(event.target.value)} placeholder="Save a preference" />
            <button aria-label="Save memory" onClick={saveMemory}><Plus size={16} /></button>
          </div>
          <ul>
            {state.memories.slice(0, 4).map((memory) => <li key={memory.id}>{memory.text}</li>)}
          </ul>
        </section>

        <button className="logout-button" onClick={logout}>
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <span className="eyebrow">AI companion workspace</span>
            <h2>{currentMode.title}</h2>
          </div>
          <div className="topbar-actions">
            <button className={`voice-toggle ${voiceChat ? "active" : ""}`} onClick={() => setVoiceChat((value) => !value)}>
              <Headphones size={18} />
              <span>{voiceChat ? "Voice chat on" : "Voice chat off"}</span>
            </button>
            <label className="upload-button">
              <ImageUp size={18} />
              <span>Upload</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,.json,.js,.ts,.py,.html,.css,image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadFile(file);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
        </header>

        <details className="mobile-menu">
          <summary>Menu</summary>
          <div className="mobile-menu-content">
            <button className="new-chat-button" onClick={newChat}>
              <MessageSquarePlus size={16} />
              <span>New chat</span>
            </button>
            <div className="nav-stack">
              {modes.map((mode) => {
                const Icon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    className={`nav-item ${activeMode === mode.id ? "active" : ""}`}
                    onClick={() => {
                      setActiveMode(mode.id);
                      setMessage(mode.starter);
                    }}
                  >
                    <Icon size={18} /> {mode.label}
                  </button>
                );
              })}
            </div>
            <div className="history-list">
              {state.chatThreads.slice(0, 6).map((thread) => (
                <button key={thread.id} className={thread.id === state.activeChatId ? "active" : ""} onClick={() => selectChat(thread.id)}>
                  <strong>{thread.title || "New chat"}</strong>
                  <span>{thread.messages.at(-1)?.content || "No messages yet"}</span>
                </button>
              ))}
            </div>
            {renderChatStyleControls()}
            <button className="logout-button mobile-logout" onClick={logout}>
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        </details>

        {error && <div className="error-banner">{error}</div>}

        <div className="main-grid">
          <section className="chat-panel">
            <div className="messages">
              {state.conversations.length === 0 && (
                <div className="empty-chat">
                  <div className="phoenix-orb"><Flame size={34} /></div>
                  <span className="ready-pill">Phoenix is ready</span>
                  <h3>What are we learning today?</h3>
                  <p>Ask me to teach Python, explain networking, review code, build a cybersecurity study plan, or remember something important.</p>
                  <div className="prompt-chips">
                    {promptChips.map((chip) => (
                      <button key={chip} onClick={() => setMessage(chip)}>{chip}</button>
                    ))}
                  </div>
                </div>
              )}
              {state.conversations.map((item) => (
                <article key={item.id} className={`message ${item.role}`}>
                  <span className="message-avatar">{item.role === "assistant" ? "P" : "You"}</span>
                  <div className="message-content"><MessageContent content={item.content} /></div>
                </article>
              ))}
              {busy && (
                <article className="message assistant">
                  <span className="message-avatar">P</span>
                  <div className="typing-bubble">
                    <span />
                    <span />
                    <span />
                  </div>
                </article>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="composer">
              <div className="composer-status">
                <span className="online-dot" />
                <span>{voiceChat ? "Voice chat is on" : "Text chat is ready"}</span>
              </div>
              <select value={selectedUpload} onChange={(event) => setSelectedUpload(event.target.value)} aria-label="Uploaded context">
                <option value="">No file context</option>
                {state.uploads.map((upload) => (
                  <option key={upload.id} value={upload.id}>
                    {upload.hasImage ? "Image: " : ""}{upload.name}
                  </option>
                ))}
              </select>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Message Phoenix..."
              />
              <div className="composer-actions">
                <button title={voiceChat ? "Voice chat" : "Dictate"} disabled={!supported || busy} onClick={startVoiceTurn} className={listening ? "listening" : ""}>
                  <Mic size={18} />
                </button>
                <button title="Read latest answer" onClick={() => speak([...state.conversations].reverse().find((item) => item.role === "assistant")?.content || "")}>
                  <Volume2 size={18} />
                </button>
                <button className="send-button" onClick={() => sendMessage()} disabled={busy || !message.trim()}>
                  <Send size={18} />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </section>

          <aside className="right-rail">
            <section className="panel lessons">
              <div className="learning-header">
                <div className="panel-title">
                  <span>Learning path</span>
                </div>
                <div className="learning-stats" aria-label="Learning progress">
                  <span>{generatedPlans.length} paths</span>
                  <span>{visibleLessons.length} lessons</span>
                  <span>{completedLessons}/{totalLessons} done</span>
                </div>
              </div>

              <section className="path-builder-card">
                <div className="path-builder-card-title">
                  <strong>Build a new path</strong>
                  <span>Tell Phoenix what you want to master.</span>
                </div>
                <div className="path-search">
                  <input
                    value={customSubject}
                    onChange={(event) => setCustomSubject(event.target.value)}
                    placeholder="Subject, e.g. Python"
                  />
                  <input
                    value={customTopic}
                    onChange={(event) => setCustomTopic(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") createLearningPath();
                    }}
                    placeholder="Topic, e.g. decorators"
                  />
                  <button onClick={createLearningPath} disabled={pathBusy || !(customSubject.trim() || customTopic.trim())}>
                    {pathBusy ? "Searching..." : "Create path"}
                  </button>
                </div>
              </section>

              {generatedPlans.length > 0 && (
                <section className="learning-section">
                  <div className="learning-section-title">
                    <strong>Saved paths</strong>
                    <span>{generatedPlans.length}</span>
                  </div>
                  <div className="generated-paths">
                    {generatedPlans.map((plan, index) => (
                      <button
                        key={`${plan.topic}-${index}`}
                        className={`plan-pill ${selectedPlanIndex === index ? "active" : ""}`}
                        onClick={() => setSelectedPlanIndex(index)}
                      >
                        <span>
                          <strong>{plan.topic}</strong>
                          <small>{plan.lessons.length} lessons</small>
                        </span>
                        <em>{selectedPlanIndex === index ? "Selected" : "Open"}</em>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section className="learning-section">
                <div className="learning-section-title">
                  <strong>Current lessons</strong>
                  <span>{visibleLessons.length}</span>
                </div>
                <div className="lesson-list">
                  {visibleLessons.map((lesson, index) => {
                    const isComplete = lesson.status === "complete";
                    const isSkipped = lesson.status === "skipped";
                    return (
                      <details key={lesson.id} className={`lesson-card ${lesson.status}`}>
                        <summary className="lesson-card-top">
                          <div className="lesson-badge-row">
                            <span className="lesson-step">Step {index + 1}</span>
                            <span className="lesson-track">{lesson.track}</span>
                          </div>
                          <div className="lesson-card-title-row">
                            <h4>{lesson.title}</h4>
                            <ChevronDown size={16} className="lesson-arrow" />
                          </div>
                        </summary>
                        <div className="lesson-card-body">
                          <p>{lesson.details || "Ask Phoenix to create a custom lesson plan for this topic."}</p>
                          <ul>
                            {(lesson.tasks || []).map((task) => <li key={task}>{task}</li>)}
                          </ul>
                          <div className="lesson-actions">
                            <button className="lesson-action" onClick={() => setLessonStatus(lesson, isComplete ? "next" : "complete")}>
                              {isComplete ? <CheckCircle2 size={17} /> : <span className="status-dot" />}
                              <span>{isComplete ? "Completed" : "Learn this"}</span>
                            </button>
                            <button className="lesson-action secondary" onClick={() => setLessonStatus(lesson, isSkipped ? "next" : "skipped")}>
                              <span>{isSkipped ? "Skipped" : "Skip"}</span>
                            </button>
                          </div>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </section>
            </section>

            <section className="panel challenge-panel">
              <div className="panel-title">
                <Code2 size={17} />
                <span>Daily challenge</span>
              </div>
              <p>{dailyChallenge}</p>
            </section>

            <section className="panel uploads-panel">
              <div className="panel-title">
                <ImageUp size={17} />
                <span>Recent uploads</span>
              </div>
              {state.uploads.length === 0 ? <p>No uploads yet.</p> : state.uploads.slice(0, 4).map((upload) => (
                <p key={upload.id}>{upload.hasImage ? "Image: " : ""}{upload.name}</p>
              ))}
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
