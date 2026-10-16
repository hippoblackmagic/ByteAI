from ollama import chat

response = chat(
    model="qwen3:8b",
    messages=[
        {
            "role": "user",
            "content": "Explain Java inheritance in very simple language with one example."
        }
    ]
)

print(response.message.content)