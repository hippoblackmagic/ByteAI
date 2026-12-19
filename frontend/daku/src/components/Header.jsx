
export default function Header({ health, onMenu, onSettings, onVoice }) {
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

      <div
        className="status"
        role="status"
        title={health.state}
        aria-label={`Backend ${health.state}`}
      >
        <i className={"dot " + health.state} />
      </div>

      <button
        className="ghost voice-mode-button"
        onClick={onVoice}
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
