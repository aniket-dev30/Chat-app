/**
 * Simple Chat App Backend
 * - Express REST API for dummy login + chat history
 * - Socket.io for real-time messaging
 *
 * NOTE: This is intentionally simple (in-memory storage, dummy auth)
 * as requested in the assignment. Swap the in-memory arrays for a
 * real database (Mongo/Postgres) and a real auth system for production use.
 */

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // for local dev only; restrict in production
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT || 4000;

// ---------- In-memory "database" ----------
let users = {}; // socket.id -> username
let messages = []; // { id, username, text, timestamp }

// ---------- Dummy login REST endpoint ----------
// Real auth is out of scope for this assignment -- this just accepts
// any non-empty username and returns it as a "token".
app.post("/api/login", (req, res) => {
  const { username } = req.body;

  if (!username || !username.trim()) {
    return res.status(400).json({ error: "Username is required" });
  }

  return res.json({
    success: true,
    username: username.trim(),
    token: `dummy-token-${username.trim()}-${Date.now()}`,
  });
});

// ---------- REST endpoint to fetch chat history ----------
app.get("/api/messages", (req, res) => {
  res.json(messages);
});

// health check
app.get("/", (req, res) => {
  res.send("Chat server is running.");
});

// ---------- Socket.io real-time logic ----------
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Client sends their username right after connecting
  socket.on("join", (username) => {
    users[socket.id] = username;
    console.log(`${username} joined (${socket.id})`);

    // Send existing chat history to the newly joined user
    socket.emit("load messages", messages);

    // Notify everyone else
    socket.broadcast.emit("system message", {
      text: `${username} joined the chat`,
      timestamp: new Date().toISOString(),
    });
  });

  // Handle incoming chat message
  socket.on("chat message", (data) => {
    const username = users[socket.id] || "Anonymous";

    const message = {
      id: `${socket.id}-${Date.now()}`,
      username,
      text: data.text,
      timestamp: new Date().toISOString(),
    };

    messages.push(message);

    // Keep memory bounded for a long-running demo server
    if (messages.length > 500) {
      messages.shift();
    }

    // Broadcast to ALL connected clients (including sender)
    io.emit("chat message", message);
  });

  // Typing indicator (bonus nice-to-have)
  socket.on("typing", (isTyping) => {
    const username = users[socket.id];
    if (username) {
      socket.broadcast.emit("typing", { username, isTyping });
    }
  });

  socket.on("disconnect", () => {
    const username = users[socket.id];
    console.log(`Client disconnected: ${socket.id} (${username || "unknown"})`);

    if (username) {
      socket.broadcast.emit("system message", {
        text: `${username} left the chat`,
        timestamp: new Date().toISOString(),
      });
    }

    delete users[socket.id];
  });
});

server.listen(PORT, () => {
  console.log(`Chat server listening on http://localhost:${PORT}`);
});
