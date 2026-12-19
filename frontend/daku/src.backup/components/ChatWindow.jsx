import { useEffect, useRef, useState } from "react";
import { copy } from "../lib/markdown.jsx";
import { renderResult } from "./results.jsx";
import ErrorCard from "./ErrorCard.jsx";

const THINKING_MESSAGES = [
  "VOLVOX is eating pancakes 🥞",
  "VOLVOX is cleaning dishes 🍽️",
  "VOLVOX is drinking chai ☕",
  "VOLVOX is fighting bugs 🐛",
  "VOLVOX is staring at the code 👀",
  "VOLVOX is charging its brain ⚡",
  "VOLVOX is doing some magic ✨",
  "VOLVOX is organizing its thoughts 🧠",
  "VOLVOX is checking the kitchen 🍳",
  "VOLVOX is searching its brain 🔎",
  "VOLVOX is warming up the circuits 🔥",
  "VOLVOX is taking a tiny break 😌",
];

export const ThinkingIndicator = ({ text }) => {
  const [message, setMessage] = useState(
    text || THINKING_MESSAGES[0]
  );

  useEffect(() => {
    if (text) {
      setMessage(text);
      return undefined;
    }

    let index = 0;

    const timer = setInterval(() => {
      index = (index + 1) % THINKING_MESSAGES.length;
      setMessage(THINKING_MESSAGES[index]);
    }, 1000);

    return () => clearInterval(timer);
  }, [text]);

  return (
    <div className="thinking" role="status">
      <i />
      <i />
      <i />
      <span>{message}</span>
    </div>
  );
};


function SpeakButton({ text }) {
  const [speaking, setSpeaking] = useState(false);

  const speak = () => {
    if (!text) return;

    if (!("speechSynthesis" in window)) {
      alert("Voice output is not supported by this browser.");
      return;
    }

    // If already speaking, stop.
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    // Stop anything else currently speaking.
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setSpeaking(true);
    };

    utterance.onend = () => {
      setSpeaking(false);
    };

    utterance.onerror = () => {
      setSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      className="ghost sm"
      onClick={speak}
      aria-label={speaking ? "Stop speaking" : "Read response aloud"}
      title={speaking ? "Stop speaking" : "Read response aloud"}
    >
      {speaking ? "⏹️ Stop" : "🔊 Speak"}
    </button>
  );
}


function DebugPanel({ d, status }) {
  const rows = [
    ["Request", d.request],
    ["Action", d.action],
    ["Tool", d.tool],
    ["Backend", d.backend],
    ["Topic", d.topic],
    ["Count", d.count],
    ["Status", d.status || status],
  ];

  return (
    <dl className="debug">
      {rows
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
    </dl>
  );
}


export function Message({ m, onRetry, debug }) {
  if (m.role === "user") {
    return (
      <div className="msg user">
        <div className="bubble">
          {m.text}

          {m.files?.length > 0 && (
            <div className="chips">
              {m.files.map((f) => (
                <span key={f} className="chip">
                  📎 {f}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const pending = ["sending", "thinking", "generating"].includes(
    m.status
  );

  const responseText = m.result?.message;

  return (
    <div className="msg ai">
      <div className="avatar" aria-hidden>
        ◄►
      </div>

      <div className="body">
        {pending && <ThinkingIndicator />}

        {m.status === "error" && (
          <ErrorCard
            error={m.error}
            debug={debug}
            onRetry={m.retry && onRetry}
          />
        )}

        {m.result && renderResult(m.result)}

        {m.status === "completed" && responseText && (
          <div className="response-actions">
            <SpeakButton text={responseText} />

            <button
              className="ghost sm copy"
              onClick={() => copy(responseText)}
            >
              Copy response
            </button>
          </div>
        )}

        {debug && m.debug && (
          <DebugPanel d={m.debug} status={m.status} />
        )}
      </div>
    </div>
  );
}


export default function ChatWindow({ chat, debug }) {
  const end = useRef(null);

  useEffect(() => {
    if (!end.current) return;

    end.current.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });

    return undefined;
  }, [chat.active.messages]);

  const msgs = chat.active.messages;

  return (
    <main className="chat" aria-live="polite">
      {msgs.length === 0 ? (
        <div className="empty">
          <h1>What shall we make?</h1>
          <p>
            Ask a question, or describe a presentation, spreadsheet,
            document, or PDF.
          </p>
        </div>
      ) : (
        msgs.map((m) => (
          <Message
            key={m.id}
            m={m}
            debug={debug}
            onRetry={() => chat.retry(m)}
          />
        ))
      )}

      <div ref={end} />
    </main>
  );
}