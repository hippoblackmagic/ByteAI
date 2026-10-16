import json
import re

from ollama import chat

from ai_ppt import generate_presentation
from ai_excel import generate_excel
from ai_word import generate_word
from ai_pdf import generate_pdf
from web_search import search_web
from code_executor import execute_python
from memory import load_memory, add_memory, remove_memory, clear_memory


WEB_TRIGGERS = [
    "search the web",
    "search online",
    "search internet",
    "look it up",
    "look this up",
    "look online",
    "web search",
    "latest",
    "current",
    "recent",
    "today's news",
    "today news",
    "latest news",
]


def is_web_request(question):
    text = question.lower()
    return any(trigger in text for trigger in WEB_TRIGGERS)


def extract_python_code(question):
    # Preferred format: fenced Python block.
    match = re.search(
        r"```(?:python|py)?\s*(.*?)```",
        question,
        re.DOTALL | re.IGNORECASE
    )

    if match:
        return match.group(1).strip()

    # Fallback: explicit user command without code fences.
    match = re.search(
        r"(?:run|execute)\s+(?:this\s+)?python\s*:?\s*\n(.+)$",
        question,
        re.DOTALL | re.IGNORECASE
    )

    if match:
        code = match.group(1).strip()

        if code:
            return code

    return None


def run_code_request(question):
    code = extract_python_code(question)

    if not code:
        return {
            "type": "chat",
            "message": (
                "Please provide the Python code you want VOLVOX to run "
                "inside a ```python ... ``` code block."
            )
        }

    result = execute_python(code)

    if result["success"]:
        return {
            "type": "code",
            "message": (
                "Python executed successfully.\n\n"
                f"Output:\n{result['output']}"
            ),
            "code": code,
            "output": result["output"],
            "language": "python"
        }

    return {
        "type": "code",
        "message": (
            "Python execution failed.\n\n"
            f"Error:\n{result['output']}"
        ),
        "code": code,
        "output": result["output"],
        "language": "python"
    }


def understand_request(question):
    text = question.lower()

    # Route document-generation requests without calling the AI.
    if any(word in text for word in [
        "powerpoint", "presentation", "ppt", "slides"
    ]):
        action = "PPT"

    elif any(word in text for word in [
        "excel", "spreadsheet", "marks sheet", "worksheet"
    ]):
        action = "EXCEL"

    elif any(word in text for word in [
        "word document", "word file", "docx"
    ]):
        action = "WORD"

    elif any(word in text for word in [
        "pdf", "pdf document"
    ]):
        action = "PDF"

    elif is_web_request(question):
        return {
            "action": "WEB",
            "topic": question,
            "details": "",
            "count": 0
        }

    else:
        return {
            "action": "CHAT",
            "topic": question,
            "details": "",
            "count": 0
        }

    prompt = f"""
Extract the document request below as JSON.

Return these fields:
- action: one of PPT, EXCEL, WORD, PDF
- topic: main subject
- details: requirements and formatting
- count: requested slide/record/section count, or 0

User request:
{question}

Return only valid JSON.
"""

    response = chat(
        model="qwen3:8b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        format="json"
    )

    request = json.loads(response.message.content)

    # Keep the keyword-detected action authoritative.
    request["action"] = action

    return request


def answer_from_web(question):
    detailed = any(
        phrase in question.lower()
        for phrase in [
            "in detail",
            "detailed",
            "explain fully",
            "explain in detail",
            "deep dive",
            "more detail"
        ]
    )

    results = search_web(question, max_results=5)

    if not results:
        return {
            "type": "search",
            "message": "I couldn't find any useful web results for that query.",
            "results": []
        }

    usable = [
        r for r in results
        if r.get("title") and r.get("snippet")
    ]

    if not usable:
        return {
            "type": "search",
            "message": (
                "The search returned results, but they did not "
                "contain enough readable information."
            ),
            "results": results[:3]
        }

    if detailed:
        parts = [
            "Here is what the web search results support:\n"
        ]

        for result in usable[:3]:
            parts.append(
                f"**{result['title']}**\n"
                f"{result['snippet'].strip()}"
            )

        message = "\n\n".join(parts)

    else:
        message = usable[0]["snippet"].strip()

        if len(message) > 500:
            message = message[:500].rsplit(" ", 1)[0] + "..."

    compact_results = [
        {
            "title": result["title"],
            "url": result["url"],
            "snippet": result["snippet"][:220]
        }
        for result in usable[:3]
    ]

    return {
        "type": "search",
        "message": message,
        "results": compact_results
    }

def handle_memory_request(question):
    text = question.strip()

    lower = text.strip().lower().rstrip("?!.,")

    remember_prefixes = [
       "remember that ",
       "remember ",
       "please remember that ",
       "please remember ",
       "from now on, ",
       "from now on ",
       "keep in mind that ",
       "keep in mind ",
       "don't forget that ",
       "dont forget that ",
       "don't forget ",
       "dont forget ",
    ]

    forget_prefixes = [
        "forget that ",
        "forget ",
        "please forget that ",
        "please forget "
    ]

    for prefix in remember_prefixes:
        if lower.startswith(prefix):
            memory_text = text[len(prefix):].strip()

            if not memory_text:
                return {
                    "type": "chat",
                    "message": "Tell me what you'd like me to remember."
                }

            add_memory(memory_text)

            return {
                "type": "chat",
                "message": f"I'll remember that: {memory_text}"
            }

    for prefix in forget_prefixes:
        if lower.startswith(prefix):
            memory_text = text[len(prefix):].strip()

            if remove_memory(memory_text):
                return {
                    "type": "chat",
                    "message": f"I've forgotten that: {memory_text}"
                }

            return {
                "type": "chat",
                "message": "I couldn't find that memory."
            }

    if lower in [
        "what do you remember",
        "what do you remember about me",
        "show my memories",
        "show my memory",
        "list my memories"
    ]:
        memories = load_memory()

        if not memories:
            return {
                "type": "chat",
                "message": "I don't have any saved memories yet."
            }

        message = "Here is what I remember:\n\n"

        for i, memory in enumerate(memories, start=1):
            message += f"{i}. {memory}\n"

        return {
            "type": "chat",
            "message": message.strip()
        }

    if lower in [
        "forget everything",
        "clear memory",
        "clear my memory",
        "erase memory"
    ]:
        clear_memory()

        return {
            "type": "chat",
            "message": "I've cleared my saved memory."
        }

    return None    


def handle_request(question, history=None):
    memory_result = handle_memory_request(question)

    if memory_result:
        return memory_result
    
    # Explicit Python code execution takes priority over
    # normal chat/document/web routing.
    if extract_python_code(question):
        return run_code_request(question)

    request = understand_request(question)

    action = request.get("action", "CHAT")
    topic = request.get("topic", question)
    details = request.get("details", "")
    count = request.get("count", 0)

    if action == "WEB":
        return answer_from_web(question)

    if action == "CHAT":
        memories = load_memory()
        
        if history is None:
           history = []

        memory_context = ""

        if memories:
            memory_context = (
                "\n\nSaved user memories:\n"
                + "\n".join(f"- {memory}" for memory in memories)
                + "\nUse these memories when answering the user's questions. "
                  "Treat them as known preferences or facts about the user."
            )
        messages = [
            {
                "role": "system",
                "content": (
                    "You are VOLVOX, a AI assistant created by Mr Plasmodium. "
                    "Never identify yourself as Qwen, Ollama, or Alibaba Cloud. "
                    "If the user asks your name, say: "
                    "'My name is VOLVOX.' "
                    "If the user asks who created you, say: "
                    "'I was created by Mr Plasmodium.' "
                    "Always maintain this identity unless the user explicitly asks "
                    "about the underlying AI model. "
                    "Answer clearly and concisely. "
                    "Keep normal answers under 120 words unless the user asks for detail."
                    + memory_context
                )
            }
        ]

        messages.extend(history)

        messages.append({
            "role": "user",
            "content": question
        })

        response = chat(
            model="qwen3:8b",
            messages=messages,
            think=False,
            options={
                "num_predict": 120
            }
        )

        return {
            "type": "chat",
            "message": response.message.content
        }

    if action == "PPT":
        count = max(1, min(count or 5, 20))

        file_path = generate_presentation(
            topic,
            details,
            count
        )

        return {
            "type": "file",
            "tool": "ppt",
            "file_path": file_path
        }

    if action == "EXCEL":
        count = max(1, min(count or 10, 100))

        file_path = generate_excel(
            topic,
            details,
            count
        )

        return {
            "type": "file",
            "tool": "excel",
            "file_path": file_path
        }

    if action == "WORD":
        count = max(1, min(count or 5, 50))

        file_path = generate_word(
            topic,
            details,
            count
        )

        return {
            "type": "file",
            "tool": "word",
            "file_path": file_path
        }

    if action == "PDF":
        count = max(1, min(count or 5, 50))

        file_path = generate_pdf(
            topic,
            details,
            count
        )

        return {
            "type": "file",
            "tool": "pdf",
            "file_path": file_path
        }

    return {
        "type": "error",
        "message": f"Unknown action: {action}"
    }


def main():
    print("===================================")
    print("          VOLVOX ASSISTANT")
    print("===================================")
    print("Type 'exit' to close the assistant.\n")

    while True:
        question = input("You: ").strip()

        if question.lower() == "exit":
            print("Goodbye!")
            break

        try:
            result = handle_request(question)

            if result["type"] == "chat":
                print("\nAI:", result["message"])

            elif result["type"] == "code":
                print("\nCode result:")
                print(result["message"])

            elif result["type"] == "file":
                print(
                    f"\nCreated {result['tool'].upper()}:",
                    result["file_path"]
                )

            elif result["type"] == "search":
                print("\nWeb result:")
                print(result["message"])

                for source in result.get("results", []):
                    print(f"\n- {source['title']}")
                    print(source["url"])

            else:
                print(
                    "\nError:",
                    result.get("message", "Unknown error")
                )

        except Exception as e:
            print("\nError:", e)


if __name__ == "__main__":
    main()