from ollama import chat
from word_generator import create_word


def generate_word(topic, details="", count=5):

    prompt = f"""
Create content for a Word document about:

{topic}

Requirements:
{details}

Generate exactly {count} paragraphs.

For each paragraph use this format:

PARAGRAPH: paragraph content

Rules:
1. Generate exactly {count} paragraphs.
2. Make the paragraphs informative and relevant to the topic.
3. Follow the user's requirements.
4. Do not use JSON.
5. Do not use markdown.
6. Do not add explanations.
"""

    response = chat(
        model="qwen3:8b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    text = response.message.content.strip()

    lines = text.splitlines()

    paragraphs = []

    for line in lines:

        line = line.strip()

        if line.startswith("PARAGRAPH:"):

            paragraph = line.replace(
                "PARAGRAPH:", "", 1
            ).strip()

            paragraphs.append(paragraph)

    paragraphs = paragraphs[:count]

    if not paragraphs:
        paragraphs = ["No content was generated."]

    return create_word(topic, paragraphs)


if __name__ == "__main__":

    topic = input("Enter Word document topic: ")
    details = input("Enter requirements: ")

    count = input("Enter number of paragraphs: ")

    try:
        count = int(count)
    except ValueError:
        count = 5

    file_path = generate_word(topic, details, count)

    print("Word document created:", file_path)