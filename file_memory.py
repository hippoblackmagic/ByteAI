import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FILE_MEMORY = BASE_DIR / "file_memory.json"


def load_file_memory():
    if not FILE_MEMORY.exists():
        return {}

    try:
        with open(FILE_MEMORY, "r", encoding="utf-8") as f:
            data = json.load(f)

        return data if isinstance(data, dict) else {}

    except Exception:
        return {}


def save_file_memory(memory):
    with open(FILE_MEMORY, "w", encoding="utf-8") as f:
        json.dump(memory, f, indent=2, ensure_ascii=False)


def add_file(filename, text):
    memory = load_file_memory()

    memory[filename] = text[:12000]

    save_file_memory(memory)


def get_file(filename):
    memory = load_file_memory()
    return memory.get(filename)


def get_all_files():
    return load_file_memory()


def remove_file(filename):
    memory = load_file_memory()

    if filename in memory:
        del memory[filename]
        save_file_memory(memory)
        return True

    return False


def clear_files():
    save_file_memory({})