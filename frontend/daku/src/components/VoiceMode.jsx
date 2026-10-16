import { useEffect, useRef, useState } from "react";

/* -----------------------------
   Language detection
----------------------------- */

const SCRIPT_LANGUAGES = [
  { regex: /[\u0900-\u097F]/, lang: "hi-IN" }, // Hindi / Marathi
  { regex: /[\u0980-\u09FF]/, lang: "bn-IN" }, // Bengali
  { regex: /[\u0A00-\u0A7F]/, lang: "pa-IN" }, // Punjabi
  { regex: /[\u0A80-\u0AFF]/, lang: "gu-IN" }, // Gujarati
  { regex: /[\u0B00-\u0B7F]/, lang: "or-IN" }, // Odia
  { regex: /[\u0B80-\u0BFF]/, lang: "ta-IN" }, // Tamil
  { regex: /[\u0C00-\u0C7F]/, lang: "te-IN" }, // Telugu
  { regex: /[\u0C80-\u0CFF]/, lang: "kn-IN" }, // Kannada
  { regex: /[\u0D00-\u0D7F]/, lang: "ml-IN" }, // Malayalam
  { regex: /[\u0600-\u06FF]/, lang: "ur-IN" }, // Urdu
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

  // Remove code blocks.
  cleaned = cleaned.replace(/```[\s\S]*?```/g, "");

  // Remove images.
  cleaned = cleaned.replace(/!\[[^\]]*\]\([^)]*\)/g, "");

  // Convert markdown links to visible text.
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");

  // Remove markdown headings.
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");

  // Remove bullet points.
  cleaned = cleaned.replace(/^\s*[-*+]\s+/gm, "");

  // Remove numbered list markers.
  cleaned = cleaned.replace(/^\s*\d+\.\s+/gm, "");

  // Remove markdown formatting.
  cleaned = cleaned.replace(/[*_~`]/g, "");

  // Remove HTML.
  cleaned = cleaned.replace(/<[^>]*>/g, "");

  // Normalize whitespace.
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

  const voices =
    window.speechSynthesis.getVoices();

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

  const preferredNames =
    preferred[normalized] || [];

  // Preferred Natural voice.
  for (const preferredName of preferredNames) {
    const voice = voices.find((v) =>
      v.name
        .toLowerCase()
        .startsWith(preferredName.toLowerCase())
    );

    if (voice) {
      console.log(
        "VOLVOX selected voice:",
        voice.name,
        voice.lang
      );

      return voice;
    }
  }

  // Any Natural voice for exact language.
  const naturalExact = voices.find(
    (v) =>
      v.lang.toLowerCase() === normalized &&
      /online \(natural\)/i.test(v.name)
  );

  if (naturalExact) {
    console.log(
      "VOLVOX selected natural voice:",
      naturalExact.name,
      naturalExact.lang
    );

    return naturalExact;
  }

  // Any voice for exact language.
  const exact = voices.find(
    (v) =>
      v.lang.toLowerCase() === normalized
  );

  if (exact) {
    console.log(
      "VOLVOX selected exact voice:",
      exact.name,
      exact.lang
    );

    return exact;
  }

  // Natural voice for same language family.
  const naturalBase = voices.find(
    (v) =>
      v.lang
        .toLowerCase()
        .startsWith(base + "-") &&
      /online \(natural\)/i.test(v.name)
  );

  if (naturalBase) {
    console.log(
      "VOLVOX selected base natural voice:",
      naturalBase.name,
      naturalBase.lang
    );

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
}) {
  const [status, setStatus] =
    useState("Starting...");

  const [heard, setHeard] =
    useState("");

  const [speakingText, setSpeakingText] =
    useState("");

  const recognitionRef =
    useRef(null);

  const activeRef =
    useRef(true);

  const speakingRef =
    useRef(false);

  const lastSpokenIdRef =
    useRef(null);

  /*
   * IMPORTANT:
   * Remember every message that already existed
   * when Voice Mode started.
   *
   * This prevents VOLVOX from reading old replies
   * from previous conversations.
   */
  const initialMessageIdsRef = useRef(
    new Set(
      chat.active.messages.map(
        (message) => message.id
      )
    )
  );

  /* -----------------------------
     Start microphone
  ----------------------------- */

  const startListening = () => {
    if (!activeRef.current) {
      return;
    }

    if (recognitionRef.current) {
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

    const recognition =
      new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;

    // Default microphone language.
    recognition.lang = "en-IN";

    recognition.onstart = () => {
      if (activeRef.current) {
        setStatus("Listening...");
      }
    };

    recognition.onresult = (event) => {
      const result =
        event.results[event.results.length - 1];

      const text =
        result[0].transcript.trim();

      if (!text || !activeRef.current) {
        return;
      }

      // User started speaking while VOLVOX was talking.
      // Immediately stop the current response.
      if (speakingRef.current) {
        window.speechSynthesis?.cancel();

        speakingRef.current = false;

        setSpeakingText("");

        setStatus(
          "Listening to you..."
        );
      }

      setHeard(text);

      setStatus(
        "VOLVOX is Fighting..."
      );

      // Automatically send recognized speech.
      chat.send(text);
    };

    recognition.onerror = (event) => {
      console.log(
        "Voice recognition:",
        event.error
      );

      recognitionRef.current = null;

      if (!activeRef.current) {
        return;
      }

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setStatus(
          "Microphone permission is required."
        );

        return;
      }

      // Ignore normal aborted/no-speech events
      // and restart listening.
      if (
        event.error === "aborted" ||
        event.error === "no-speech"
      ) {
        setTimeout(() => {
          if (activeRef.current) {
            startListening();
          }
        }, 500);

        return;
      }

      setTimeout(() => {
        if (activeRef.current) {
          startListening();
        }
      }, 700);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
    };

    recognitionRef.current =
      recognition;

    try {
      recognition.start();
    } catch (error) {
      console.log(
        "Recognition start:",
        error
      );

      recognitionRef.current = null;
    }
  };

  /* -----------------------------
     Speak assistant response
  ----------------------------- */

  const speak = async (
    text,
    messageId
  ) => {
    if (!text || !activeRef.current) {
      return;
    }

    // Never speak the same assistant message twice.
    if (
      lastSpokenIdRef.current ===
      messageId
    ) {
      return;
    }

    lastSpokenIdRef.current =
      messageId;

    if (
      !("speechSynthesis" in window)
    ) {
      setStatus(
        "Voice output is not supported."
      );

      return;
    }

    setStatus(
      "Preparing VOLVOX voice..."
    );

    // Wait until Chrome has loaded voices.
    const voices =
      await waitForVoices();

    if (!activeRef.current) {
      return;
    }

    const language =
      detectLanguage(text);

    const voice =
      findVoice(language);

    console.log(
      "VOLVOX speech language:",
      language
    );

    console.log(
      "VOLVOX speech voice:",
      voice?.name
    );

    console.log(
      "Available voices:",
      voices.length
    );

    if (!activeRef.current) {
      return;
    }

    /*
     * Give browser speech synthesis a moment
     * to settle before speaking.
     */
    await new Promise((resolve) =>
      setTimeout(resolve, 150)
    );

    if (!activeRef.current) {
      return;
    }

    const utterance =
      new SpeechSynthesisUtterance(
        text
      );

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
        setTimeout(
          startListening,
          400
        );
      }
    };

    utterance.onerror = (event) => {
      console.log(
        "Speech synthesis:",
        event.error
      );

      speakingRef.current = false;

      setSpeakingText("");

      if (!activeRef.current) {
        return;
      }

      if (
        event.error === "interrupted" ||
        event.error === "canceled"
      ) {
        speakingRef.current = false;
        setSpeakingText("");

        if (activeRef.current) {
          setStatus("Listening...");
          setTimeout(
            startListening,
            300
          );
        }

        return;
      }

      setTimeout(
        startListening,
        500
      );
    };

    window.speechSynthesis.speak(
      utterance
    );
  };

  /* -----------------------------
     Watch for NEW assistant response
  ----------------------------- */

  useEffect(() => {
    const messages =
      chat.active.messages;

    const last =
      messages[messages.length - 1];

    if (!last) {
      return;
    }

    /*
     * CRITICAL:
     *
     * If this message existed before
     * Voice Mode started, ignore it.
     *
     * Therefore old replies will NEVER
     * automatically be spoken.
     */
    if (
      initialMessageIdsRef.current.has(
        last.id
      )
    ) {
      return;
    }

    if (
      last.role === "assistant" &&
      last.status === "completed" &&
      last.result
    ) {
      const text =
        getVoiceText(last.result);

      if (text) {
        speak(
          text,
          last.id
        );
      }
    }
  }, [chat.active.messages]);

  /* -----------------------------
     Start / cleanup Voice Mode
  ----------------------------- */

  useEffect(() => {
    activeRef.current = true;

    const timer =
      setTimeout(
        startListening,
        700
      );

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