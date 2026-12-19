import re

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











def make_meaningful_filename(question: str, original_path: str) -> str:
    original = Path(original_path)
    extension = original.suffix.lower()

    def clean_name(value: str) -> str:
        value = value.strip().strip("\"'` ")
        value = Path(value).stem
        value = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "", value)
        value = re.sub(r"[^a-zA-Z0-9_-]+", "_", value)
        value = re.sub(r"_+", "_", value).strip("._- ")
        return value[:60].rstrip("._- ")

    name = ""

    try:
        response = chat(
            model="qwen3:8b",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Identify ONLY the main subject or topic of the requested "
                        "document. Return a filename of 1 to 3 meaningful words. "
                        "Use Title_Case with underscores. Do not include file type, "
                        "format, slide count, page count, or action words such as "
                        "create, make, generate, presentation, document, report, "
                        "or file. Examples: 'ppt of 1 slide of banana' -> 'Banana'; "
                        "'presentation about Python programming' -> "
                        "'Python_Programming'; 'monthly expense report' -> "
                        "'Monthly_Expenses'. Return only the filename, no extension."
                    )
                },
                {"role": "user", "content": question}
            ],
            options={"num_predict": 40}
        )

        name = clean_name(response.message.content or "")
        # Reject format/action words even when the model embeds them in a
        # longer name, e.g. "pdf_on_gtv_6" or "presentation_about_python".
        forbidden_words = {
            "output", "document", "file", "generated", "presentation",
            "report", "ppt", "powerpoint", "pdf", "doc", "docx",
            "xlsx", "xls", "csv", "create", "created", "make",
            "made", "generate", "generated", "slide", "slides",
            "page", "pages", "on", "about", "of", "for", "the"
        }
        name_words = {word.lower() for word in re.split(r"[_-]+", name) if word}
        if not name or name_words.intersection(forbidden_words):
            name = ""

    except Exception as error:
        print("AI filename generation failed:", error)

    # If the model returns nothing, use a short topic from the request.
    if not name:
        fallback = question.strip()
        fallback = re.sub(
            r"(?i)\b(please|create|make|generate|prepare|write|build|"
            r"give me|i need|i want|a|an|the|ppt|powerpoint|presentation|"
            r"document|file|pdf|docx|xlsx|of|about|on|for|in|with|one|"
            r"\d+|slide|slides|page|pages)\b",
            " ",
            fallback
        )
        name = clean_name(fallback)

    if not name:
        name = "VOLVOX_Document"

    reserved = {
        "CON", "PRN", "AUX", "NUL",
        *(f"COM{i}" for i in range(1, 10)),
        *(f"LPT{i}" for i in range(1, 10))
    }
    if name.upper() in reserved:
        name = f"VOLVOX_{name}"

    FILES_DIR.mkdir(parents=True, exist_ok=True)
    candidate = FILES_DIR / f"{name}{extension}"
    counter = 2

    while candidate.exists() and candidate.resolve() != original.resolve():
        candidate = FILES_DIR / f"{name}_{counter}{extension}"
        counter += 1

    if original.resolve() != candidate.resolve():
        original.rename(candidate)

    print(f"VOLVOX generated filename: {candidate.name}")
    return candidate.name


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

    thinking = data.get("thinking", False) is True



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

                            "their contents. Be accurate and concise. "

                            + (

                                "Use deeper reasoning before answering. "

                                "Check the request and file evidence, identify relevant steps, "

                                "and then provide a polished final answer. Choose the format "

                                "that best fits the task: concise prose, headings, numbered steps, "

                                "bullets, a table, or code. Do not expose private chain-of-thought; "

                                "give only the useful conclusion and a brief explanation. "

                                "Do not invent information absent from the files."

                                if thinking else ""

                            )

                        )

                    },

                    {

                        "role": "user",

                        "content": file_question

                    }

                ],

                think=thinking,

                options={

                    "num_predict": 600 if thinking else 180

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



        # Thinking Mode: use Qwen3 directly so the request's thinking

        # setting is applied, then let the model frame its own final answer.

        # Keep the existing tool router unchanged for standard mode and tools.

        if thinking and selected_tool == "chat":

            safe_history = []

            for item in history[-20:]:

                if not isinstance(item, dict):

                    continue

                role = item.get("role")

                content = item.get("content")

                if role in ("user", "assistant") and isinstance(content, str) and content.strip():

                    safe_history.append({"role": role, "content": content[:12000]})



            response = chat(

                model="qwen3:8b",

                messages=[

                    {

                        "role": "system",

                        "content": (

                            "You are VOLVOX, a helpful local AI assistant. "

                            "Think carefully before answering, but never reveal private "

                            "chain-of-thought or hidden internal deliberations. "

                            "Understand the user's goal, consider relevant constraints, "

                            "check your answer for omissions and contradictions, then return "

                            "a polished final answer. Automatically choose the best format "

                            "for the task: a direct answer for simple questions; headings and "

                            "steps for complex explanations; fenced code for code; tables only "

                            "when comparison benefits from them. Be accurate, clear, and avoid "

                            "unnecessary verbosity. If uncertain, say so rather than inventing facts."

                        )

                    },

                    *safe_history,

                    {"role": "user", "content":answer_from_web}

                ],

                think=True,

                options={"num_predict": 700}

            )

            return {

                "type": "chat",

                "message": response.message.content

            }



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

            file_path = Path(result["file_path"])





            filename = make_meaningful_filename(

            question,

            str(file_path)

            )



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
