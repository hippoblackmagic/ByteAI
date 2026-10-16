# VOLVOX Assistant — frontend

## Setup / run
    npm install
    npm run dev        # http://localhost:5173 (mock mode by default)
    npm run build      # production bundle in dist/

## Structure
    src/api/        client.js (only fetch), chat.js, files.js, mock.js (delete when live)
    src/config/     tools.js (register tools), fileTypes.js (register file kinds)
    src/state/      useChats (chat flow), chatStorage (swap for DB), settings, useHealth
    src/components/ Sidebar, Header, ChatWindow, Composer, SettingsPanel, ErrorCard, FileResultCard, results.jsx (type → component)
    src/lib/        markdown.jsx (renderer, highlighting, copy)

## Adding things
- New tool: add an object to `src/config/tools.js`.
- New result type (`image`, `table`, `search`...): add one entry in `RESULT_RENDERERS` in `results.jsx`.
- New file kind: add one entry in `fileTypes.js`.

## Connecting FastAPI (assistant.py)
1. Set `VITE_USE_MOCK=false` in `.env`, delete `src/api/mock.js` and its imports.
2. Dev: Vite proxies `/api` and `/files` to http://127.0.0.1:8000. Production: set Backend URL in Settings, and enable CORS on FastAPI.
3. Backend skeleton (`server.py`):

        from fastapi import FastAPI, UploadFile
        from fastapi.staticfiles import StaticFiles
        from fastapi.middleware.cors import CORSMiddleware
        from pydantic import BaseModel
        import assistant   # your existing module

        app = FastAPI()
        app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])
        app.mount("/files", StaticFiles(directory="output"), name="files")

        class ChatIn(BaseModel):
            message: str
            tool: str | None = None
            history: list = []
            attachments: list = []

        @app.get("/api/health")
        def health(): return {"status": "ok", "model": "qwen3:8b"}

        @app.post("/api/chat")
        def chat(req: ChatIn):
            r = assistant.handle(req.message)   # adapt: return text, or a file path
            if isinstance(r, str):
                return {"type": "chat", "message": r}
            return {"type": "file", "tool": "ppt", "message": "PowerPoint created successfully",
                    "filename": r.name, "download_url": f"/files/{r.name}",
                    "debug": {"action": "PPT"}}

        @app.post("/api/upload")
        async def upload(file: UploadFile): ...   # save file, return {"id": ..., "filename": ...}

   Run: `uvicorn server:app --port 8000`
4. Response contract: `{type, message, ...}`; types: chat, file, image, table, code, search, task, error. Optional `debug` object feeds the debug panel.
