import json
from pathlib import Path


MEMORY_FILE = Path(__file__).resolve().parent / "memory.json"


def load_memory():
    if not MEMORY_FILE.exists():
        return []

    try:
        data = json.loads(
            MEMORY_FILE.read_text(encoding="utf-8")
        )

        return data if isinstance(data, list) else []

    except Exception:
        return []


def save_memory(memory):
    MEMORY_FILE.write_text(
        json.dumps(
            memory,
            indent=2,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )


def add_memory(text):
    text = text.strip()

    if not text:
        return False

    memory = load_memory()

    if text not in memory:
        memory.append(text)
        save_memory(memory)

    return True


def remove_memory(text):
    memory = load_memory()

    if text in memory:
        memory.remove(text)
        save_memory(memory)
        return True

    return False


def clear_memory():
    save_memory([])


if __name__ == "__main__":
    add_memory("VOLVOX memory system test")
    print(load_memory())