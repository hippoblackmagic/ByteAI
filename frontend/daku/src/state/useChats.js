import { useEffect, useRef, useState } from "react";
import { chatStorage } from "./chatStorage.js";
import { sendMessage } from "../api/chat.js";
import { uploadFile } from "../api/files.js";
import { getTool } from "../config/tools.js";

const uid = () => crypto.randomUUID();
const newChat = () => ({ id: uid(), title: "New chat", updatedAt: Date.now(), messages: [] });
const PENDING = ["sending", "thinking", "generating"];

export function useChats() {
  const [chats, setChats] = useState(() => { const c = chatStorage.load(); return c.length ? c : [newChat()]; });
  const [activeId, setActiveId] = useState(() => chats[0].id);
  const [tool, setTool] = useState("chat");
  const abort = useRef(null);
  useEffect(() => chatStorage.save(chats.map((c) => ({ ...c, messages: c.messages.map((m) => (PENDING.includes(m.status) ? { ...m, status: "error", error: { message: "Interrupted." } } : m)) }))), [chats]);

  const active = chats.find((c) => c.id === activeId) || chats[0];
  const patchChat = (id, fn) => setChats((cs) => cs.map((c) => (c.id === id ? { ...fn(c), updatedAt: Date.now() } : c)));
  const patchMsg = (cid, mid, p) => patchChat(cid, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === mid ? { ...m, ...p } : m)) }));

  const run = async (cid, aid, text, toolId, attachments, history, thinking = false) => {
    abort.current = new AbortController();
    const signal = abort.current.signal;
    try {
      patchMsg(cid, aid, { status: "thinking", statusText: getTool(toolId).busy });
      const uploaded = await Promise.all(attachments.map((f) => uploadFile(f, signal)));
      patchMsg(cid, aid, { status: "generating" });
      const result = await sendMessage({ message: text, tool: toolId, history, attachments: uploaded, thinking, signal });
      const isErr = result.type === "error";
      patchMsg(cid, aid, { status: isErr ? "error" : "completed", result: isErr ? null : result, error: isErr ? result : null, debug: { request: text, tool: toolId, backend: "ok", ...result.debug } });
    } catch (e) {
      if (e.name === "AbortError") return patchMsg(cid, aid, { status: "completed", result: { type: "chat", message: "_Stopped._" } });
      patchMsg(cid, aid, { status: "error", error: { kind: e.kind || "failed", message: e.message, detail: e.detail }, debug: { request: text, tool: toolId, backend: e.kind || "error", status: "failed" }, retry: { text, toolId, attachments: [], thinking } });
    } finally { abort.current = null; }
  };

  const send = (text, attachments = [], thinking = false) => {
    const cid = active.id, aid = uid();
    const history = active.messages.filter((m) => m.status === "completed").map((m) => ({ role: m.role, content: m.text ?? m.result?.message ?? "" }));
    patchChat(cid, (c) => ({
      ...c, title: c.messages.length ? c.title : text.slice(0, 40),
      messages: [...c.messages,
        { id: uid(), role: "user", status: "completed", text, files: attachments.map((f) => f.name) },
        { id: aid, role: "assistant", status: "sending" }],
    }));
    run(cid, aid, text, tool, attachments, history, thinking);
  };
  const retry = (m) => { patchMsg(active.id, m.id, { status: "sending", error: null }); run(active.id, m.id, m.retry.text, m.retry.toolId, m.retry.attachments, [], m.retry.thinking || false); };
  const stop = () => abort.current?.abort();
  const create = () => { const c = newChat(); setChats((cs) => [c, ...cs]); setActiveId(c.id); };
  const remove = (id) => {
    const rest = chats.filter((c) => c.id !== id);
    const next = rest.length ? rest : [newChat()];
    setChats(next); if (id === activeId) setActiveId(next[0].id);
  };
  const busy = active.messages.some((m) => PENDING.includes(m.status));
  return { chats, active, setActiveId, tool, setTool, send, stop, retry, create, remove, busy };
}
