import React, { useState } from "react";
import Login from "./components/Login.jsx";
import Chat from "./components/Chat.jsx";

export default function App() {
  const [username, setUsername] = useState(
    () => sessionStorage.getItem("chat_username") || null
  );

  const handleLogin = (name) => {
    sessionStorage.setItem("chat_username", name);
    setUsername(name);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("chat_username");
    setUsername(null);
  };

  return username ? (
    <Chat username={username} onLogout={handleLogout} />
  ) : (
    <Login onLogin={handleLogin} />
  );
}
