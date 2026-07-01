import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat({ username, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typingUser, setTypingUser] = useState(null);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    const socket = io(API_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join", username);
    });

    socket.on("disconnect", () => setConnected(false));

    socket.on("load messages", (history) => {
      setMessages(history);
    });

    socket.on("chat message", (message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on("system message", (sysMsg) => {
      setMessages((prev) => [
        ...prev,
        { id: `sys-${Date.now()}`, system: true, ...sysMsg },
      ]);
    });

    socket.on("typing", ({ username: who, isTyping }) => {
      setTypingUser(isTyping ? who : null);
    });

    return () => {
      socket.disconnect();
    };
  }, [username]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !socketRef.current) return;

    socketRef.current.emit("chat message", { text: text.trim() });
    setText("");
    socketRef.current.emit("typing", false);
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    if (!socketRef.current) return;

    socketRef.current.emit("typing", true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit("typing", false);
    }, 1500);
  };

  return (
    <div className="chat-container">
      <header className="chat-header">
        <div>
          <h2>💬 Chat App</h2>
          <span className={`status ${connected ? "online" : "offline"}`}>
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
        <div className="header-right">
          <span className="me">Logged in as {username}</span>
          <button className="logout-btn" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="messages-list">
        {messages.map((m) =>
          m.system ? (
            <div key={m.id} className="system-message">
              {m.text}
            </div>
          ) : (
            <div
              key={m.id}
              className={`message-row ${
                m.username === username ? "mine" : "theirs"
              }`}
            >
              <div className="message-bubble">
                {m.username !== username && (
                  <div className="message-author">{m.username}</div>
                )}
                <div className="message-text">{m.text}</div>
                <div className="message-time">{formatTime(m.timestamp)}</div>
              </div>
            </div>
          )
        )}
        <div ref={messagesEndRef} />
      </div>

      {typingUser && (
        <div className="typing-indicator">{typingUser} is typing...</div>
      )}

      <form className="message-input-bar" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          onChange={handleTyping}
        />
        <button type="submit" disabled={!text.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
