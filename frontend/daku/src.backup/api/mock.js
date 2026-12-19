// MOCK LAYER — delete this file and set VITE_USE_MOCK=false to go live.
// Returns canned shapes only so the UI can be exercised; it is not AI.
const wait = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener("abort", () => { clearTimeout(t); rej(new DOMException("Aborted", "AbortError")); });
});
export async function getHealth() { await wait(200); return { status: "ok", model: "qwen3:8b (mock)" }; }
export async function sendMessage({ message, tool, signal }) {
  await wait(1200, signal);
  const m = message.toLowerCase();
  if (m.includes("error")) throw Object.assign(new Error("Mock failure"), { kind: "failed", detail: "mock: forced error" });
  if (tool === "ppt" || m.includes("powerpoint") || m.includes("ppt"))
    return { type: "file", tool: "ppt", message: "PowerPoint created successfully", filename: "cloud_computing.pptx", download_url: "/files/cloud_computing.pptx", debug: { action: "PPT", topic: "Cloud Computing", count: 10 } };
  if (m.includes("table"))
    return { type: "table", message: "Here is a sample table.", columns: ["Tool", "Status"], rows: [["PowerPoint", "Ready"], ["Excel", "Ready"]] };
  return { type: "chat", message: `**Mock reply.** You said: "${message}"\n\n\`\`\`python\nprint("hello from VOLVOX")\n\`\`\``, debug: { action: "CHAT" } };
}
