
import { loadSettings } from "../state/settings.js";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export class ApiError extends Error {
  constructor(kind, message, detail) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.detail = detail;
  }
}

const configuredBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || ""
).trim();

export const baseUrl = () =>
  (configuredBaseUrl || loadSettings().backendUrl || "")
    .replace(/\/$/, "");

// The ONLY place that calls fetch.
export async function request(
  path,
  { method = "GET", body, signal, form } = {}
) {
  let res;

  try {
    res = await fetch(baseUrl() + path, {
      method,
      signal,
      headers: body
        ? { "Content-Type": "application/json" }
        : undefined,
      body: form || (body ? JSON.stringify(body) : undefined),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;

    throw new ApiError(
      "offline",
      "VOLVOX cannot connect to the local AI engine.",
      String(e)
    );
  }

  const responseText = await res.text();

  let data;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new ApiError(
      "invalid_response",
      "The AI engine returned an invalid response.",
      responseText
    );
  }

  if (!res.ok) {
    throw new ApiError(
      "failed",
      "Something went wrong on the AI engine.",
      data.detail || responseText
    );
  }

  return data;
}
