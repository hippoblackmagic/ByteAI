import { useEffect, useState } from "react";
const KEY = "daku.settings";
export const DEFAULTS = { theme: "dark", density: "comfortable", backendUrl: "", debug: false };
export const loadSettings = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return DEFAULTS; } };
export function useSettings() {
  const [s, setS] = useState(loadSettings);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s));
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.dataset.density = s.density;
  }, [s]);
  return [s, (patch) => setS((p) => ({ ...p, ...patch }))];
}
