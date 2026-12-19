import { request, USE_MOCK } from "./client.js";
import * as mock from "./mock.js";
// Returns { type: "chat"|"file"|"image"|"table"|"code"|"search"|"task"|"error", ... }
export function sendMessage({ message, tool, history, attachments, thinking = false, signal }) {
  if (USE_MOCK) return mock.sendMessage({ message, tool, signal });
  return request("/api/chat", { method: "POST", signal, body: { message, tool, history, attachments, thinking } });
}
export function getHealth() {
  if (USE_MOCK) return mock.getHealth();
  return request("/api/health");
}
