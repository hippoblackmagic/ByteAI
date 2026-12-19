import { useEffect, useState } from "react";
import { request } from "../api/client.js";

const Row = ({ label, children, soon }) => (
  <label className={"srow" + (soon ? " soon" : "")}>
    <span>
      {label}
      {soon && <small> · not connected yet</small>}
    </span>
    {children}
  </label>
);

export default function SettingsPanel({
  s,
  set,
  health,
  onCheck,
  onClose
}) {
  const [memories, setMemories] = useState([]);
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [memoryError, setMemoryError] = useState("");

  const loadMemories = async () => {
    try {
      setMemoryLoading(true);
      setMemoryError("");

      const result = await request("/api/memory");

      setMemories(result.memories || []);
    } catch (e) {
      setMemoryError(e.message || "Could not load memories.");
    } finally {
      setMemoryLoading(false);
    }
  };

  useEffect(() => {
    loadMemories();
  }, []);

  const deleteMemory = async (text) => {
    try {
      setMemoryError("");

      const result = await request("/api/memory", {
        method: "DELETE",
        body: { text }
      });

      setMemories(result.memories || []);
    } catch (e) {
      setMemoryError(e.message || "Could not delete memory.");
    }
  };

  const clearMemories = async () => {
    if (!window.confirm("Clear all saved memories?")) {
      return;
    }

    try {
      setMemoryError("");

      const result = await request("/api/memory/all", {
        method: "DELETE"
      });

      setMemories(result.memories || []);
    } catch (e) {
      setMemoryError(e.message || "Could not clear memories.");
    }
  };

  return (
    <div className="scrim center" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mhead">
          <h2>Settings</h2>

          <button
            className="ghost"
            onClick={onClose}
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>

        <h3>Appearance</h3>

        <Row label="Theme">
          <select
            value={s.theme}
            onChange={(e) => set({ theme: e.target.value })}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </Row>

        <Row label="Chat density">
          <select
            value={s.density}
            onChange={(e) => set({ density: e.target.value })}
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </Row>

        <h3>General</h3>

        <Row label="Language" soon>
          <select disabled>
            <option>English</option>
          </select>
        </Row>

        <h3>AI</h3>

        <Row label="Model" soon>
          <select disabled>
            <option>qwen3:8b</option>
          </select>
        </Row>

        <Row label="Temperature" soon>
          <input type="range" disabled />
        </Row>

        <h3>Backend</h3>

        <Row label="Backend URL">
          <input
            value={s.backendUrl}
            placeholder="Empty = same origin / dev proxy"
            onChange={(e) => set({ backendUrl: e.target.value })}
          />
        </Row>

        <Row
          label={`Connection: ${health.state}${
            health.model ? " · " + health.model : ""
          }`}
        >
          <button onClick={onCheck}>Check</button>
        </Row>

        <h3>Memory</h3>

        {memoryLoading ? (
          <p style={{ color: "var(--mute)", margin: "8px 0" }}>
            Loading memories...
          </p>
        ) : memories.length === 0 ? (
          <p style={{ color: "var(--mute)", margin: "8px 0" }}>
            No saved memories.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "8px" }}>
            {memories.map((memory, index) => (
              <div
                key={`${memory}-${index}`}
                className="card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  margin: 0
                }}
              >
                <span style={{ flex: 1 }}>{memory}</span>

                <button
                  className="ghost sm"
                  onClick={() => deleteMemory(memory)}
                  aria-label={`Delete memory: ${memory}`}
                  title="Delete memory"
                >
                  ✕
                </button>
              </div>
            ))}

            <button
              className="ghost"
              onClick={clearMemories}
              style={{ color: "var(--err)" }}
            >
              Clear all memories
            </button>
          </div>
        )}

        {memoryError && (
          <p style={{ color: "var(--err)", fontSize: "13px" }}>
            {memoryError}
          </p>
        )}

        <h3>Developer</h3>

        <Row label="Debug panel">
          <input
            type="checkbox"
            checked={s.debug}
            onChange={(e) => set({ debug: e.target.checked })}
          />
        </Row>
      </section>
    </div>
  );
}