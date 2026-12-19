import { useCallback, useEffect, useState } from "react";
import { getHealth } from "../api/chat.js";
export function useHealth() {
  const [h, setH] = useState({ state: "checking" });
  const check = useCallback(() => {
    setH({ state: "checking" });
    getHealth().then((d) => setH({ state: "online", model: d.model })).catch(() => setH({ state: "offline" }));
  }, []);
  useEffect(() => { check(); const t = setInterval(check, 30000); return () => clearInterval(t); }, [check]);
  return [h, check];
}
