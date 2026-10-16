import { useState } from "react";
export const copy = (t) => navigator.clipboard?.writeText(t);
const KW = "def|class|return|if|else|elif|for|while|import|from|const|let|var|function|async|await|try|except|catch|new|in|of|true|false|None|null|print";
function highlight(code) {
  const re = new RegExp(`(#.*|//.*)|("[^"\\n]*"|'[^'\\n]*')|(\\b\\d+\\.?\\d*\\b)|(\\b(?:${KW})\\b)`, "g");
  const out = []; let last = 0, m;
  while ((m = re.exec(code))) {
    out.push(code.slice(last, m.index));
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : "k";
    out.push(<span key={m.index} className={`tok-${cls}`}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(code.slice(last)); return out;
}
export function CodeBlock({ code, lang }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="code">
      <div className="code-bar"><span>{lang || "code"}</span>
        <button className="ghost sm" onClick={() => { copy(code); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? "Copied" : "Copy"}</button></div>
      <pre><code>{highlight(code)}</code></pre>
    </div>
  );
}
function inline(t) {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*|_[^_]+_|\[[^\]]+\]\(https?:[^)]+\))/g).map((p, i) => {
    if (p.startsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("_") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    const l = p.match(/^\[([^\]]+)\]\((https?:[^)]+)\)$/);
    return l ? <a key={i} href={l[2]} target="_blank" rel="noreferrer">{l[1]}</a> : p;
  });
}
// Small safe markdown renderer (no innerHTML). Swap for react-markdown if you need full CommonMark.
export function Markdown({ text = "" }) {
  const blocks = []; const parts = text.split(/```(\w*)\n([\s\S]*?)```/g);
  for (let i = 0; i < parts.length; i += 3) {
    let list = null;
    const flush = () => { if (list) { blocks.push(<ul key={blocks.length}>{list}</ul>); list = null; } };
    parts[i].split("\n").forEach((ln) => {
      const li = ln.match(/^\s*[-*]\s+(.*)/), h = ln.match(/^(#{1,3})\s+(.*)/);
      if (li) (list ||= []).push(<li key={list.length}>{inline(li[1])}</li>);
      else { flush(); if (h) blocks.push(<h4 key={blocks.length}>{inline(h[2])}</h4>); else if (ln.trim()) blocks.push(<p key={blocks.length}>{inline(ln)}</p>); }
    });
    flush();
    if (parts[i + 2] !== undefined) blocks.push(<CodeBlock key={blocks.length} lang={parts[i + 1]} code={parts[i + 2].replace(/\n$/, "")} />);
  }
  return <div className="md">{blocks}</div>;
}
