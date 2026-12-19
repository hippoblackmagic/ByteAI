from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware

from memory import load_memory, remove_memory, clear_memory
from assistant import handle_request, answer_from_web, run_code_request
from ollama import chat
from file_reader import extract_text
from file_memory import add_file, get_all_files


app = FastAPI(title="VOLVOX Assistant API")


# Allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
        allow_origins=[
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://volvox-da2.pages.dev",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


BASE_DIR = Path(__file__).resolve().parent
FILES_DIR = BASE_DIR / "files"
FILES_DIR.mkdir(exist_ok=True)


# ---------------------------------------------------------
# Simple in-memory file context
# ---------------------------------------------------------
# Keeps uploaded file text available for follow-up questions
# while the backend process is running.
conversation_files = get_all_files()


@app.get("/files/{filename}")
def download_file(filename: str):
    file_path = FILES_DIR / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(file_path)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "assistant": "VOLVOX",
        "model": "qwen3:8b"
    }


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        filename = Path(file.filename).name
        file_path = FILES_DIR / filename

        content = await file.read()
        file_path.write_bytes(content)

        text = extract_text(file_path)

        if text:
            conversation_files[filename] = text[:12000]

        return {
            "type": "file",
            "filename": filename,
            "message": "File uploaded successfully.",
            "text": text
        }

    except Exception as e:
        return {
            "type": "error",
            "message": str(e)
        }


@app.get("/api/memory")
def get_memory():
    return {
        "type": "memory",
        "memories": load_memory()
    }


@app.delete("/api/memory")
def delete_memory(data: dict):
    text = data.get("text", "").strip()

    if not text:
        return {
            "type": "error",
            "message": "Memory text is required."
        }

    removed = remove_memory(text)

    return {
        "type": "memory",
        "removed": removed,
        "memories": load_memory()
    }


@app.delete("/api/memory/all")
def delete_all_memory():
    clear_memory()

    return {
        "type": "memory",
        "memories": []
    }


@app.post("/api/chat")
def chat_endpoint(data: dict):
    question = data.get("message", "").strip()
    attachments = data.get("attachments", [])
    selected_tool = data.get("tool", "chat")

    if not question:
        return {
            "type": "error",
            "message": "Message cannot be empty."
        }

    if selected_tool == "web" and not attachments:
        return answer_from_web(question)

    if selected_tool == "code" and not attachments:
        return run_code_request(question)

    try:
        # ---------------------------------------------------------
        # FILE UNDERSTANDING
        # ---------------------------------------------------------
        file_context = []

        # New attachments: save their extracted text so that
        # follow-up questions can use the files without re-uploading.
        if attachments:
            for attachment in attachments:
                filename = attachment.get("filename", "Unnamed file")
                text = attachment.get("text", "")

                if text:
                    text = text[:12000]
                    conversation_files[filename] = text
                    add_file(filename, text)

        # Use all files currently known to this backend session.
        for filename, text in conversation_files.items():
            if text:
                file_context.append(
                    f"\n--- FILE: {filename} ---\n{text}"
                )

        # If this request contains a file, answer using the file
        # contents directly.
        if attachments and file_context:
            file_question = (
                question
                + "\n\nThe user attached the following file(s). "
                "Answer the user's question using the file contents. "
                "Do not create a new file unless the user explicitly "
                "asks you to create one. "
                "Do not invent information that is not present in "
                "the attached file(s)."
                + "".join(file_context)
            )

            response = chat(
                model="qwen3:8b",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are VOLVOX, a local AI assistant. "
                            "When files are available, answer using "
                            "their contents. Be accurate and concise."
                        )
                    },
                    {
                        "role": "user",
                        "content": file_question
                    }
                ],
                think=False,
                options={
                    "num_predict": 180
                }
            )

            return {
                "type": "chat",
                "message": response.message.content
            }

        # ---------------------------------------------------------
        # NORMAL CHAT / FOLLOW-UP QUESTIONS
        # ---------------------------------------------------------
        history = data.get("history", [])

        if not isinstance(history, list):
            history = []

        # Add known file contents to the conversation history so
        # VOLVOX can answer follow-up questions about an uploaded file.
        if file_context:
            history = history + [
                {
                    "role": "user",
                    "content": (
                        "Uploaded file contents available for this conversation:\n"
                        + "\n".join(file_context)
                    )
                }
            ]

        result = handle_request(
            question,
            history=history
        )

        if result["type"] == "chat":
            return {
                "type": "chat",
                "message": result["message"]
            }

        if result["type"] == "file":
            file_path = result["file_path"]
            filename = Path(file_path).name

            return {
                "type": "file",
                "tool": result["tool"],
                "message": f"{result['tool'].upper()} created successfully.",
                "filename": filename,
                "download_url": f"http://127.0.0.1:8000/files/{filename}"
            }

        return result

    except Exception as e:
        return {
            "type": "error",
            "message": str(e)
        }