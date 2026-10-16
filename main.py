from fastapi import FastAPI
from ollama import chat

app = FastAPI()


@app.get("/")
def home():
    return {"message": "My Local AI is running!"}


@app.get("/ask")
def ask_ai(question: str):
    response = chat(
        model="qwen3:8b",
        messages=[
            {
                "role": "user",
                "content": question
            }
        ]
    )

    return {
        "question": question,
        "answer": response.message.content
    }