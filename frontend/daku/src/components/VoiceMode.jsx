
import { useEffect, useRef, useState } from "react";

/* -----------------------------
   Language detection
----------------------------- */

const SCRIPT_LANGUAGES = [
  { regex: /[\u0900-\u097F]/, lang: "hi-IN" },
  { regex: /[\u0980-\u09FF]/, lang: "bn-IN" },
  { regex: /[\u0A00-\u0A7F]/, lang: "pa-IN" },
  { regex: /[\u0A80-\u0AFF]/, lang: "gu-IN" },
  { regex: /[\u0B00-\u0B7F]/, lang: "or-IN" },
  { regex: /[\u0B80-\u0BFF]/, lang: "ta-IN" },
  { regex: /[\u0C00-\u0C7F]/, lang: "te-IN" },
  { regex: /[\u0C80-\u0CFF]/, lang: "kn-IN" },
  { regex: /[\u0D00-\u0D7F]/, lang: "ml-IN" },
  { regex: /[\u0600-\u06FF]/, lang: "ur-IN" },
  { regex: /[\u4E00-\u9FFF]/, lang: "zh-CN" },
  { regex: /[\u3040-\u30FF]/, lang: "ja-JP" },
  { regex: /[\uAC00-\uD7AF]/, lang: "ko-KR" },
];

function detectLanguage(text) {
  const match = SCRIPT_LANGUAGES.find(({ regex }) =>
    regex.test(text)
  );

  return match?.lang || "en-IN";
}

/* -----------------------------
   Clean assistant response
----------------------------- */

function cleanForSpeech(text) {
  if (!text) return "";

  let cleaned = String(text);

  cleaned = cleaned.replace(/```[\s\S]*?```/g, "");
  cleaned = cleaned.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");
  cleaned = cleaned.replace(/^\s*[-*+]\s+/gm, "");
  cleaned = cleaned.replace(/^\s*\d+\.\s+/gm, "");
  cleaned = cleaned.replace(/[*_~`]/g, "");
  cleaned = cleaned.replace(/<[^>]*>/g, "");
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  return cleaned;
}

/* -----------------------------
   Only speak actual responses
----------------------------- */

function getVoiceText(result) {
  if (!result) return "";

  if (result.type === "chat") {
    return cleanForSpeech(result.message);
  }

  if (result.type === "file") {
    return cleanForSpeech(
      result.message ||
      "The file has been created successfully."
    );
  }

  return "";
}

/* -----------------------------
   Wait for browser voices
----------------------------- */

function waitForVoices() {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) {
      resolve([]);
      return;
    }

    const getVoices = () =>
      window.speechSynthesis.getVoices();

    const existing = getVoices();

    if (existing.length > 0) {
      resolve(existing);
      return;
    }

    let attempts = 0;

    const check = () => {
      const voices = getVoices();

      if (voices.length > 0) {
        resolve(voices);
        return;
      }

      attempts += 1;

      if (attempts >= 30) {
        resolve([]);
        return;
      }

      setTimeout(check, 100);
    };

    check();
  });
}

/* -----------------------------
   Choose Natural Microsoft voice
----------------------------- */

function findVoice(lang) {
  if (!("speechSynthesis" in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();

  if (!voices.length) {
    return null;
  }

  const normalized = lang.toLowerCase();
  const base = normalized.split("-")[0];

  const preferred = {
    "en-IN": [
      "Microsoft Neerja Online (Natural)",
      "Microsoft Prabhat Online (Natural)",
    ],
    "hi-IN": [
      "Microsoft Swara Online (Natural)",
      "Microsoft Madhur Online (Natural)",
    ],
    "mr-IN": [
      "Microsoft Arohi Online (Natural)",
      "Microsoft Manohar Online (Natural)",
    ],
    "bn-IN": [
      "Microsoft Bengali Online (Natural)",
    ],
    "ta-IN": [
      "Microsoft Valluvar Online (Natural)",
    ],
    "te-IN": [
      "Microsoft Mohan Online (Natural)",
    ],
  };

  const preferredNames = preferred[normalized] || [];

  for (const preferredName of preferredNames) {
    const voice = voices.find((v) =>
      v.name.toLowerCase().startsWith(preferredName.toLowerCase())
    );

    if (voice) {
      console.log("VOLVOX selected voice:", voice.name, voice.lang);
      return voice;
    }
  }

  const naturalExact = voices.find(
    (v) =>
      v.lang.toLowerCase() === normalized &&
      /online \(natural\)/i.test(v.name)
  );

  if (naturalExact) {
    console.log("VOLVOX selected natural voice:", naturalExact.name);
    return naturalExact;
  }

  const exact = voices.find(
    (v) => v.lang.toLowerCase() === normalized
  );

  if (exact) {
    console.log("VOLVOX selected exact voice:", exact.name);
    return exact;
  }

  const naturalBase = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith(base + "-") &&
      /online \(natural\)/i.test(v.name)
  );

  if (naturalBase) {
    console.log("VOLVOX selected base natural voice:", naturalBase.name);
    return naturalBase;
  }

  return null;
}

/* -----------------------------
   Voice Mode
----------------------------- */

export default function VoiceMode({
  chat,
  onClose,
  createTranscript,
  addTranscriptMessage,
}) {
  const [status, setStatus] = useState("Starting...");
  const [heard, setHeard] = useState("");
  const [speakingText, setSpeakingText] = useState("");

  // Transcript saving is OFF by default.
  const [saveTranscript, setSaveTranscript] = useState(false);

  const recognitionRef = useRef(null);
  const activeRef = useRef(true);
  const speakingRef = useRef(false);
  const lastSpokenIdRef = useRef(null);

  const transcriptIdRef = useRef(null);
  const savedAssistantIdsRef = useRef(new Set());

  const saveTranscriptRef = useRef(false);
  const addTranscriptMessageRef = useRef(addTranscriptMessage);

  // Keep callbacks current without restarting microphone effects.
  useEffect(() => {
    addTranscriptMessageRef.current = addTranscriptMessage;
  }, [addTranscriptMessage]);

  /*
   * Remember messages that existed when Voice Mode started.
   * This prevents old replies from being spoken or saved.
   */
  const initialMessageIdsRef = useRef(
    new Set(chat.active.messages.map((message) => message.id))
  );

  /* -----------------------------
     Transcript toggle
  ----------------------------- */

  const toggleTranscript = (enabled) => {
    saveTranscriptRef.current = enabled;
    setSaveTranscript(enabled);

    if (enabled) {
      transcriptIdRef.current =
        typeof createTranscript === "function"
          ? createTranscript()
          : null;
    } else {
      // Stop saving new messages.
      // Previously saved messages remain in history.
      transcriptIdRef.current = null;
    }
  };

  /* -----------------------------
     Save transcript message
  ----------------------------- */

  const saveMessage = (role, text) => {
    if (
      !saveTranscriptRef.current ||
      !transcriptIdRef.current ||
      !text?.trim()
    ) {
      return;
    }

    addTranscriptMessageRef.current?.(
      transcriptIdRef.current,
      role,
      text.trim()
    );
  };

  /* -----------------------------
     Start microphone
  ----------------------------- */

  const startListening = () => {
    if (!activeRef.current || recognitionRef.current) {
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus(
        "Voice recognition is not supported. Use Chrome or Edge."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    recognition.onstart = () => {
      if (activeRef.current) {
        setStatus("Listening...");
      }
    };

    recognition.onresult = (event) => {
      if (!activeRef.current) return;

      /*
       * Process only final recognition results.
       * Interim results are shown as temporary speech,
       * but are never sent or saved.
       */
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];

        if (result.isFinal) {
          finalText += result[0].transcript + " ";
        }
      }

      const text = finalText.trim();

      if (!text) return;

      if (speakingRef.current) {
        window.speechSynthesis?.cancel();

        speakingRef.current = false;
        setSpeakingText("");
      }

      setHeard(text);
      setStatus("VOLVOX is thinking...");

      // Save only if transcript mode is enabled.
      saveMessage("user", text);

      // Send only finalized speech to chat.
      chat.send(text);
    };

    recognition.onerror = (event) => {
      console.log("Voice recognition:", event.error);

      recognitionRef.current = null;

      if (!activeRef.current) return;

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setStatus("Microphone permission is required.");
        return;
      }

      if (
        event.error === "aborted" ||
        event.error === "no-speech"
      ) {
        setTimeout(() => {
          if (activeRef.current) startListening();
        }, 500);

        return;
      }

      setTimeout(() => {
        if (activeRef.current) startListening();
      }, 700);
    };

    recognition.onend = () => {
      recognitionRef.current = null;

      if (activeRef.current && !speakingRef.current) {
        setTimeout(() => {
          if (activeRef.current) startListening();
        }, 300);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      console.log("Recognition start:", error);
      recognitionRef.current = null;
    }
  };

  /* -----------------------------
     Speak assistant response
  ----------------------------- */

  const speak = async (text, messageId) => {
    if (!text || !activeRef.current) return;

    if (lastSpokenIdRef.current === messageId) return;

    lastSpokenIdRef.current = messageId;

    if (!("speechSynthesis" in window)) {
      setStatus("Voice output is not supported.");
      return;
    }

    setStatus("Preparing VOLVOX voice...");

    const voices = await waitForVoices();

    if (!activeRef.current) return;

    const language = detectLanguage(text);
    const voice = findVoice(language);

    console.log("VOLVOX speech language:", language);
    console.log("VOLVOX speech voice:", voice?.name);
    console.log("Available voices:", voices.length);

    await new Promise((resolve) => setTimeout(resolve, 150));

    if (!activeRef.current) return;

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = language;

    if (voice) {
      utterance.voice = voice;
    }

    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    speakingRef.current = true;
    setSpeakingText(text);

    setStatus(
      voice
        ? "VOLVOX is speaking"
        : `VOLVOX is speaking · ${language}`
    );

    utterance.onstart = () => {
      console.log(
        "VOLVOX started speaking with:",
        utterance.voice?.name
      );
    };

    utterance.onend = () => {
      speakingRef.current = false;
      setSpeakingText("");

      if (activeRef.current) {
        setTimeout(startListening, 400);
      }
    };

    utterance.onerror = (event) => {
      console.log("Speech synthesis:", event.error);

      speakingRef.current = false;
      setSpeakingText("");

      if (!activeRef.current) return;

      if (
        event.error === "interrupted" ||
        event.error === "canceled"
      ) {
        setStatus("Listening...");
        setTimeout(startListening, 300);
        return;
      }

      setTimeout(startListening, 500);
    };

    window.speechSynthesis.speak(utterance);
  };

  /* -----------------------------
     Watch for NEW assistant response
  ----------------------------- */

  useEffect(() => {
    const messages = chat.active.messages;
    const last = messages[messages.length - 1];

    if (!last) return;

    if (initialMessageIdsRef.current.has(last.id)) {
      return;
    }

    if (
      last.role === "assistant" &&
      last.status === "completed" &&
      last.result
    ) {
      const text = getVoiceText(last.result);

      if (text) {
        // Save each assistant response only once.
        if (!savedAssistantIdsRef.current.has(last.id)) {
          saveMessage("assistant", text);
          savedAssistantIdsRef.current.add(last.id);
        }

        speak(text, last.id);
      }
    }
  }, [chat.active.messages]);

  /* -----------------------------
     Start / cleanup Voice Mode
  ----------------------------- */

  useEffect(() => {
    activeRef.current = true;

    const timer = setTimeout(startListening, 700);

    return () => {
      activeRef.current = false;

      clearTimeout(timer);

      recognitionRef.current?.stop();
      recognitionRef.current = null;

      window.speechSynthesis?.cancel();

      speakingRef.current = false;
    };
  }, []);

  /* -----------------------------
     End conversation
  ----------------------------- */

  const close = () => {
    activeRef.current = false;

    recognitionRef.current?.stop();
    recognitionRef.current = null;

    window.speechSynthesis?.cancel();

    speakingRef.current = false;
    setSpeakingText("");

    saveTranscriptRef.current = false;
    transcriptIdRef.current = null;

    onClose();
  };

  /* -----------------------------
     UI
  ----------------------------- */

  return (
    <div className="voice-overlay">
      <div className="voice-window">

        <button
          className="voice-close"
          onClick={close}
          aria-label="Close voice mode"
        >
          ✕
        </button>

        <div className="voice-logo">
          ◄►
        </div>

        <h1>VOLVOX</h1>

        <div className="voice-status">
          <span className="voice-dot" />
          {status}
        </div>

        <label className="voice-transcript-toggle">
          <input
            type="checkbox"
            checked={saveTranscript}
            onChange={(e) => toggleTranscript(e.target.checked)}
          />

          <span>Save voice transcript</span>
        </label>

        {saveTranscript && (
          <div className="voice-transcript-indicator">
            <span className="voice-dot" />
            Saving conversation text
          </div>
        )}

        {heard && (
          <div className="voice-heard">
            You: “{heard}”
          </div>
        )}

        {speakingText && (
          <div className="voice-speaking">
            VOLVOX: “{speakingText}”
          </div>
        )}

        <button
          className="voice-end"
          onClick={close}
        >
          End conversation
        </button>

      </div>
    </div>
  );
}
