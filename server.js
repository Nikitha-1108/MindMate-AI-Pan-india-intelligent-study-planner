console.log("🔥 THIS SERVER FILE IS RUNNING");

// ================= ENV LOAD =================
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, ".env"),
});

console.log("✅ ENV Loaded");
console.log(
  "🔑 API KEY STATUS:",
  process.env.OPENROUTER_API_KEY ? "FOUND ✅" : "NOT FOUND ❌"
);

// ================= IMPORTS =================
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const session = require("express-session");

const { initializeDatabase } = require("./database");
const { registerUser, loginUser } = require("./auth");

const app = express();
const PORT = process.env.PORT || 8080;

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

// ================= OPENROUTER HEADERS =================
const OPENROUTER_HEADERS = {
  Authorization: `Bearer ${OPENROUTER_API_KEY}`,
  "Content-Type": "application/json",
  "HTTP-Referer": "http://localhost:8080",
  "X-Title": "SmartPrep-AI",
};

// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "smartprep-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// ================= AUTH CHECK =================
function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.redirect("/");
}

// ================= LOGIN PAGE =================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

// ================= DASHBOARD =================
app.get("/dashboard", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});


// ================= LOGIN =================
app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const result = await loginUser({ username, password });

    if (!result.success) {
      return res.status(401).json({ error: result.message });
    }

    req.session.user = result.user;

    console.log("✅ Logged in:", result.user.username);

    res.json({
      success: true,
      redirect: "/dashboard",
    });
  } catch (err) {
    console.log("❌ Login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// ================= LOGOUT =================
app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.log("❌ Logout error:", err.message);
      return res.status(500).json({ error: "Logout failed" });
    }
    console.log("✅ User logged out");
    res.json({ success: true, message: "Logged out successfully" });
  });
});

// ================= REGISTER =================
app.post("/api/register", async (req, res) => {
  try {
    const result = await registerUser(req.body);
    res.json(result);
  } catch (err) {
    console.log("❌ Register error:", err.message);
    res.status(500).json({ error: "Register failed" });
  }
});

// ================= SUBJECT FETCH =================
app.get("/get-subjects", async (req, res) => {
  const { state, curriculum, grade } = req.query;

  console.log("📌 Fetch Subjects:", { state, curriculum, grade });

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content:
              "Return school subject names for Indian curriculum. Only subject names.",
          },
          {
            role: "user",
            content: `
State: ${state}
Board: ${curriculum}
Class: ${grade}

Return subjects only.
One per line.
`,
          },
        ],
        temperature: 0.2,
        max_tokens: 100,
      },
      { headers: OPENROUTER_HEADERS }
    );

    const text = response.data?.choices?.[0]?.message?.content || "";

    const subjects = text
      .split("\n")
      .map((s) => s.replace(/^[-*\d.]\s*/, "").trim())
      .filter(Boolean);

    if (!subjects.length) throw new Error("Empty AI response");

    console.log("✅ Subjects from AI:", subjects);

    res.json({ subjects });
  } catch (err) {
    console.log("❌ Subject AI Error:", err.message);

    res.json({
      subjects: [
        "Mathematics",
        "Science",
        "English",
        "Social Science",
        "Hindi",
      ],
    });
  }
});

// ================= TOPIC FETCH =================
app.get("/get-topics", async (req, res) => {
  const { subject, grade } = req.query;

  console.log("📘 Fetch Topics:", { subject, grade });

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content:
              "Generate simple chapter names for school subjects.",
          },
          {
            role: "user",
            content: `
Subject: ${subject}
Class: ${grade}

Return 5 chapter names.
One per line.
`,
          },
        ],
        temperature: 0.3,
        max_tokens: 120,
      },
      { headers: OPENROUTER_HEADERS }
    );

    const text = response.data?.choices?.[0]?.message?.content || "";

    let topics = text
      .split("\n")
      .map((t) => t.replace(/^[-*\d.]\s*/, "").trim())
      .filter(Boolean);

    if (!topics.length) throw new Error("AI returned empty topics");

    console.log("✅ Topics from AI:", topics);

    res.json({ topics });
  } catch (err) {
    console.log("❌ Topic AI Error:", err.message);

    // fallback topics (never fail)
    res.json({
      topics: [
        "Introduction",
        "Basic Concepts",
        "Examples",
        "Practice Problems",
        "Revision",
      ],
    });
  }
});

// ================= GET CHAPTER CONTENT =================
app.post("/api/get-chapter-content", async (req, res) => {
  try {
    const { subject, topic, state, curriculum, grade } = req.body;

    console.log("📖 Fetching chapter content:", { subject, topic, grade });

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content:
              "Generate detailed educational content for school students. Include key points, examples, and explanations.",
          },
          {
            role: "user",
            content: `Generate detailed content for:\nSubject: ${subject}\nTopic: ${topic}\nClass: ${grade}\n\nProvide 500-1000 words of comprehensive educational content.`,
          },
        ],
        temperature: 0.5,
        max_tokens: 1500,
      },
      { headers: OPENROUTER_HEADERS }
    );

    const content = response.data?.choices?.[0]?.message?.content || "";

    if (!content) throw new Error("No content generated");

    console.log("✅ Chapter content generated");

    res.json({ content });
  } catch (err) {
    console.log("❌ Chapter Content Error:", err.message);
    res.status(500).json({
      error: "Failed to generate chapter content",
      details: err.message,
    });
  }
});

// ================= GENERATE SUMMARY =================
app.post("/api/generate-summary", async (req, res) => {
  try {
    const { content, numPoints, subject, topic } = req.body;

    console.log("📝 Generating summary:", { subject, topic, numPoints });

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content:
              "Generate concise, clear summary points for educational content. Each point should be specific and memorable.",
          },
          {
            role: "user",
            content: `Create ${numPoints} key summary points for:\nSubject: ${subject}\nTopic: ${topic}\n\nContent:\n${content}\n\nProvide exactly ${numPoints} numbered summary points.`,
          },
        ],
        temperature: 0.3,
        max_tokens: 500,
      },
      { headers: OPENROUTER_HEADERS }
    );

    const summary = response.data?.choices?.[0]?.message?.content || "";

    if (!summary) throw new Error("No summary generated");

    console.log("✅ Summary generated");

    res.json({ summary });
  } catch (err) {
    console.log("❌ Summary Error:", err.message);
    res.status(500).json({
      error: "Failed to generate summary",
      details: err.message,
    });
  }
});

// ================= GENERATE MCQ =================
app.post("/api/generate-mcq", async (req, res) => {
  try {
    const { subject, topic, content, numQuestions, state, curriculum, grade } = req.body;

    console.log("❓ Generating MCQs:", { subject, topic, numQuestions });

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content:
              "You are an expert teacher creating multiple choice questions. Generate EXACTLY the format specified:\n\nQ1. Question text here?\nA) First option\nB) Second option\nC) Third option\nD) Fourth option ✓\n\nQ2. Next question?\nA) Option\nB) Option\nC) Correct option ✓\nD) Option\n\nAlways mark the ONLY correct answer with ✓ symbol after the text.",
          },
          {
            role: "user",
            content: `Generate ${numQuestions} multiple choice questions for:\nSubject: ${subject}\nTopic: ${topic}\nClass: ${grade}\n\nContent to base questions on:\n${content.substring(0, 2000)}\n\nIMPORTANT FORMAT:\n- Start each question with Q1. Q2. Q3. etc\n- Follow with 4 options: A) B) C) D)\n- Mark ONLY the correct answer with ✓\n- Leave blank lines between questions\n- Generate exactly ${numQuestions} questions`,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      },
      { headers: OPENROUTER_HEADERS }
    );

    const questions = response.data?.choices?.[0]?.message?.content || "";

    if (!questions) throw new Error("No questions generated");

    console.log("✅ MCQs generated");

    res.json({ questions });
  } catch (err) {
    console.log("❌ MCQ Error:", err.message);
    res.status(500).json({
      error: "Failed to generate MCQs",
      details: err.message,
    });
  }
});

// ================= CHATBOT =================
app.post("/api/chat", requireAuth, async (req, res) => {
  try {
    const userMessage = req.body.message;

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "qwen/qwen3-next-80b-a3b-instruct",
        messages: [
          {
            role: "system",
            content: "You are a helpful tutor for school students.",
          },
          {
            role: "user",
            content: userMessage,
          },
        ],
        max_tokens: 200,
      },
      { headers: OPENROUTER_HEADERS }
    );

    res.json({
      reply: response.data.choices[0].message.content,
    });
  } catch (err) {
    console.log("❌ Chat error:", err.message);
    res.status(500).json({ error: "Chat failed" });
  }
});

// ================= STATIC FILES =================
app.use(express.static(path.join(__dirname, "public")));

// ================= START SERVER =================
async function startServer() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📱 http://localhost:${PORT}`);
  });
}

startServer();