// Local repository for VOLVOX chat history.

const KEY = "volvox.chats";
const LEGACY_KEY = "daku.chats";

export const chatStorage = {
  load() {
    try {
      const current = localStorage.getItem(KEY);

      if (current) {
        return JSON.parse(current) || [];
      }

      // Migrate existing chats saved under the old DAKU key.
      const legacy = localStorage.getItem(LEGACY_KEY);

      if (legacy) {
        const chats = JSON.parse(legacy) || [];
        localStorage.setItem(KEY, JSON.stringify(chats.slice(0, 50)));
        localStorage.removeItem(LEGACY_KEY);
        return chats;
      }

      return [];
    } catch {
      return [];
    }
  },

  save(chats) {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify(chats.slice(0, 50))
      );
    } catch {}
  },
};