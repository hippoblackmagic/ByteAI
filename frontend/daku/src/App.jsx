import VoiceMode from "./components/VoiceMode.jsx";
import { useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import Composer from "./components/Composer.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import { useChats } from "./state/useChats.js";
import { useSettings } from "./state/settings.js";
import { useHealth } from "./state/useHealth.js";
import { useVoiceTranscripts } from "./state/useVoiceTranscripts.js";
import { getTool } from "./config/tools.js";

export default function App() {
  const chat = useChats();
  const [settings, set] = useSettings();
  const [health, check] = useHealth();

  const [menu, setMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);

  const voiceTranscripts = useVoiceTranscripts();

  return (
    <div className="app">
      <Header
        health={health}
        onMenu={() => setMenu(true)}
        onSettings={() => setShowSettings(true)}
        onVoice={() => {
          chat.create();
          setVoiceMode(true);
        }}
      />

      <div className="layout">
        <Sidebar
          open={menu}
          onClose={() => setMenu(false)}
          chat={chat}
          transcripts={voiceTranscripts.transcripts}
          onDeleteTranscript={voiceTranscripts.deleteTranscript}
        />

        <div className="col">
          <ChatWindow chat={chat} debug={settings.debug} />

          <Composer
            busy={chat.busy}
            onSend={chat.send}
            onStop={chat.stop}
            voiceMode={voiceMode}
            placeholder={
              chat.tool === "chat"
                ? "Ask VOLVOX anything..."
                : `Ask VOLVOX to use ... ${getTool(chat.tool).name}...`
            }
          />
        </div>
      </div>

      {showSettings && (
        <SettingsPanel
          s={settings}
          set={set}
          health={health}
          onCheck={check}
          onClose={() => setShowSettings(false)}
        />
      )}

      {voiceMode && (
        <VoiceMode
          chat={chat}
          onClose={() => setVoiceMode(false)}
          createTranscript={voiceTranscripts.createTranscript}
          addTranscriptMessage={voiceTranscripts.addTranscriptMessage}
        />
      )}
    </div>
  );
}