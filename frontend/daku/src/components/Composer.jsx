import { useRef, useState } from "react";

const AttachmentButton = ({ onFiles }) => {
  const r = useRef();

  return (
    <>
      <input
        ref={r}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />

      <button
        className="ghost icon"
        aria-label="Attach files"
        onClick={() => r.current.click()}
      >
        📎
      </button>
    </>
  );
};


const MicButton = ({ onTranscript, disabled = false }) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Voice input is not supported by this browser. Try Chrome or Edge."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-IN";

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;

      if (transcript.trim()) {
        onTranscript(transcript.trim());
      }
    };

    recognition.onerror = (event) => {
      console.error("Voice recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  };

  return (
    <button
      className={
        "ghost icon" +
        (listening ? " on" : "") +
        (disabled ? " disabled" : "")
      }
      disabled={disabled}
      aria-label={
        disabled
          ? "Voice input disabled during conversation mode"
          : listening
            ? "Stop voice input"
            : "Voice input"
      }
      title={
        disabled
          ? "Disabled during Voice Conversation Mode"
          : listening
            ? "Listening..."
            : "Voice input"
      }
      onClick={
        disabled
          ? undefined
          : listening
            ? stopListening
            : startListening
      }
    >
      {listening ? "🔴" : "🎙️"}
    </button>
  );
};


export default function Composer({
  busy,
  onSend,
  onStop,
  placeholder,
  voiceMode,
}) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [drag, setDrag] = useState(false);
  const [thinking, setThinking] = useState(false);

  const submit = () => {
    if (!text.trim() || busy) return;

    onSend(text.trim(), files, thinking);

    setText("");
    setFiles([]);
  };

  const add = (f) => {
    setFiles((p) => [...p, ...f]);
  };

  const addVoiceText = (voiceText) => {
    setText((current) => {
      const separator = current.trim() ? " " : "";
      return current + separator + voiceText;
    });
  };

  return (
    <div
      className={"composer" + (drag ? " drag" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        add([...e.dataTransfer.files]);
      }}
    >
      {files.length > 0 && (
        <div className="chips">
          {files.map((f, i) => (
            <span key={i} className="chip">
              📎 {f.name}

              <button
                className="ghost sm"
                aria-label={`Remove ${f.name}`}
                onClick={() =>
                  setFiles(files.filter((_, j) => j !== i))
                }
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="composer-options">
        <button
          type="button"
          className={"thinking-toggle" + (thinking ? " active" : "")}
          aria-pressed={thinking}
          title="Use deeper reasoning and automatic answer formatting"
          onClick={() => setThinking((enabled) => !enabled)}
          disabled={busy}
        >
          <span aria-hidden="true">🧠</span>
          <span>Thinking</span>
          <span className="thinking-state">{thinking ? "On" : "Off"}</span>
        </button>
        <span className="thinking-hint">
          {thinking ? "Deeper analysis · structured answers" : "Standard responses"}
        </span>
      </div>

      <div className="row">
        <AttachmentButton onFiles={add} />

        <textarea
          rows={1}
          value={text}
          aria-label="Message"
          placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height =
              Math.min(e.target.scrollHeight, 180) + "px";
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />

        <MicButton
          onTranscript={addVoiceText}
          disabled={voiceMode}
        />

        {busy ? (
          <button className="primary" onClick={onStop}>
            Stop
          </button>
        ) : (
          <button
            className="primary"
            onClick={submit}
            disabled={!text.trim()}
          >
            Send
          </button>
        )}
      </div>
    </div>
  )
}