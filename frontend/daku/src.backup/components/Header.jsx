import { useState } from "react";

export default function Header({ health, onMenu, onSettings, onVoice }) {
  const [voiceHover, setVoiceHover] = useState(false);

  const label = {
    online: "Local · Online",
    offline: "Offline",
    checking: "Checking…",
  }[health.state];

  return (
    <header className="header">
      <button
        className="ghost menu"
        aria-label="Open menu"
        onClick={onMenu}
      >
        ☰
      </button>

      <div className="brand">
        <b>VOLVOX</b>
        <span>Local AI Assistant</span>
      </div>

      <div className="status" role="status">
        <i className={"dot " + health.state} />
        {label}
      </div>

      <button
        className="ghost voice-mode-button"
        onClick={onVoice}
        onMouseEnter={() => setVoiceHover(true)}
        onMouseLeave={() => setVoiceHover(false)}
        title="Hands-free voice conversation"
        aria-label="Start hands-free voice conversation"
      >
        🎙️ Voice
      </button>

      <button className="ghost" onClick={onSettings}>
        Settings
      </button>
    </header>
  );
}