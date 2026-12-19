import { useState } from "react";
import { TOOLS } from "../config/tools.js";

const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1
    ? "now"
    : m < 60
    ? `${m}m`
    : m < 1440
    ? `${Math.round(m / 60)}h`
    : `${Math.round(m / 1440)}d`;
};

export function NewChatButton({ onClick }) {
  return (
    <button className="primary wide" onClick={onClick}>
      + New chat
    </button>
  );
}

export function ChatHistory({
  chats,
  activeId,
  onSelect,
  onDelete,
}) {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();

  const filteredChats = query
    ? chats.filter((chat) => {
        const title = chat.title || "";

        const messages = (chat.messages || [])
          .map((m) => {
            return [
              m.text || "",
              m.result?.message || "",
            ].join(" ");
          })
          .join(" ");

        return `${title} ${messages}`
          .toLowerCase()
          .includes(query);
      })
    : chats;

  return (
    <nav aria-label="Recent chats" className="history">
      <h3>Recent chats</h3>

      <input
        className="chat-search"
        type="search"
        placeholder="Search chats..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search conversations"
      />

      {filteredChats.length === 0 ? (
        <div className="empty-search">
          No conversations found.
        </div>
      ) : (
        filteredChats.map((c) => (
          <div
            key={c.id}
            className={
              "chat-item" + (c.id === activeId ? " on" : "")
            }
          >
            <button
              className="chat-open"
              onClick={() => onSelect(c.id)}
              aria-current={c.id === activeId}
            >
              <span className="t">{c.title}</span>
              <span className="d">{ago(c.updatedAt)}</span>
            </button>

            <button
              className="ghost sm del"
              aria-label={`Delete ${c.title}`}
              onClick={() => onDelete(c.id)}
            >
              ✕
            </button>
          </div>
        ))
      )}
    </nav>
  );
}

export function ToolList({ tool, onSelect }) {
  return (
    <div className="tools">
      <h3>Tools</h3>

      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={"tool" + (t.id === tool ? " on" : "")}
          title={t.description}
          onClick={() => onSelect(t.id)}
          aria-pressed={t.id === tool}
        >
          <span aria-hidden>{t.icon}</span>
          {t.name}
        </button>
      ))}
    </div>
  );
}

export default function Sidebar({ open, onClose, chat }) {
  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}

      <aside className={"sidebar" + (open ? " open" : "")}>
        <NewChatButton
          onClick={() => {
            chat.create();
            onClose();
          }}
        />

        <ChatHistory
          chats={chat.chats}
          activeId={chat.active.id}
          onSelect={(id) => {
            chat.setActiveId(id);
            onClose();
          }}
          onDelete={chat.remove}
        />

        <ToolList
          tool={chat.tool}
          onSelect={(id) => {
            chat.setTool(id);
            onClose();
          }}
        />
      </aside>
    </>
  );
}