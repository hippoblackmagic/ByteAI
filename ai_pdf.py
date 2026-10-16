from ollama import chat
from pdf_generator import create_pdf


def generate_pdf(topic, details="", count=5):

    prompt = f"""
Write a professional PDF document about:

{topic}

Requirements:
{details}

Create exactly {count} paragraphs.

For each paragraph use this format:

PARAGRAPH: paragraph content

Rules:
1. Generate exactly {count} paragraphs.
2. Make the content informative and relevant.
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

    paragraphs = []

    for line in text.splitlines():

        line = line.strip()

        if line.startswith("PARAGRAPH:"):

            paragraph = line.replace(
                "PARAGRAPH:", "", 1
            ).strip()

            if paragraph:
                paragraphs.append(paragraph)

    paragraphs = paragraphs[:count]

    if not paragraphs:
        paragraphs.append(text)

    return create_pdf(topic, paragraphs)


if __name__ == "__main__":

    topic = input("Enter PDF topic: ")
    details = input("Enter requirements: ")

    count = input("Enter number of paragraphs: ")

    try:
        count = int(count)
    except ValueError:
        count = 5

    file_path = generate_pdf(topic, details, count)

    print("PDF created:", file_path)
    