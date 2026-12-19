import { useEffect, useState } from "react";

const STORAGE_KEY = "volvox_voice_transcripts";

const uid = () => crypto.randomUUID();

export function useVoiceTranscripts() {
  const [transcripts, setTranscripts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transcripts)
    );
  }, [transcripts]);

  const createTranscript = () => {
    const transcript = {
      id: uid(),
      title: "Voice conversation",
      createdAt: Date.now(),
      messages: [],
    };

    setTranscripts((previous) => [
      transcript,
      ...previous,
    ]);

    return transcript.id;
  };

  const addTranscriptMessage = (id, role, text) => {
    if (!id || !text?.trim()) return;

    setTranscripts((previous) =>
      previous.map((transcript) =>
        transcript.id === id
          ? {
              ...transcript,
              title:
                transcript.messages.length === 0 && role === "user"
                  ? text.slice(0, 45)
                  : transcript.title,
              messages: [
                ...transcript.messages,
                {
                  id: uid(),
                  role,
                  text: text.trim(),
                  createdAt: Date.now(),
                },
              ],
            }
          : transcript
      )
    );
  };

  const deleteTranscript = (id) => {
    setTranscripts((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  return {
    transcripts,
    createTranscript,
    addTranscriptMessage,
    deleteTranscript,
  };
}