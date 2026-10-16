from ollama import chat
from ppt_generator import create_presentation


def generate_slide(topic, slide_number, details):

    prompt = f"""
Create content for slide {slide_number} of a PowerPoint about {topic}.

Additional requirements:
{details}

Give me exactly two lines:

TITLE: <short slide title>
CONTENT: <short presentation content>

Do not use JSON.
Do not use markdown.
Do not add anything else.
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

    title = ""
    content = ""

    for line in text.splitlines():

        if line.startswith("TITLE:"):
            title = line.replace("TITLE:", "", 1).strip()

        elif line.startswith("CONTENT:"):
            content = line.replace("CONTENT:", "", 1).strip()

    if not title:
        title = f"{topic} - Slide {slide_number}"

    if not content:
        content = text

    return {
        "title": title,
        "content": content
    }


def generate_presentation(topic, details, count):

    slides = []

    for i in range(1, count + 1):
        print(f"Generating slide {i}...")
        slide = generate_slide(topic, i, details)
        slides.append(slide)

    return create_presentation(slides)


if __name__ == "__main__":

    topic = input("Enter presentation topic: ")
    details = input("Enter presentation requirements: ")

    file_path = generate_presentation(topic, details)

    print("PowerPoint created:", file_path)