import { request, baseUrl, USE_MOCK } from "./client.js";
export const fileUrl = (u) => (/^https?:/.test(u) ? u : baseUrl() + u);
export async function uploadFile(file, signal) {
  if (USE_MOCK) return { id: crypto.randomUUID(), filename: file.name };
  const form = new FormData(); form.append("file", file);
  return request("/api/upload", { method: "POST", form, signal });
}
export const listFiles = () => (USE_MOCK ? Promise.resolve([]) : request("/api/files"));
