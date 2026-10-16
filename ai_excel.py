from ollama import chat
from excel_generator import create_excel


def generate_excel(topic, details, count):

    prompt = f"""
Create an Excel dataset.

Topic:
{topic}

Requirements:
{details}

Number of records:
{count}

Rules:

1. Decide the required column names from the user's requirements.
2. Generate exactly {count} records.
3. Return the column names on the first line using this format:

HEADERS: Column1 | Column2 | Column3 | Column4

4. Return every record using this format:

ROW: value1 | value2 | value3 | value4

5. Every ROW must contain exactly the same number of values as HEADERS.
6. Use realistic data.
7. Do not use JSON.
8. Do not use markdown.
9. Do not add explanations.
10. Do not use the old columns Name, Java, DBMS, DSA unless the user specifically asks for them.

Example:

HEADERS: Name | Salary | Department | Joining Date
ROW: Rahul Sharma | 50000 | IT | 2026-01-10
ROW: Aman Verma | 60000 | HR | 2026-02-15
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

    headers = []
    rows = []

    for line in text.splitlines():

        line = line.strip()

        if line.startswith("HEADERS:"):
            header_text = line.replace("HEADERS:", "", 1).strip()
            headers = [item.strip() for item in header_text.split("|")]

        elif line.startswith("ROW:"):
            row_text = line.replace("ROW:", "", 1).strip()
            row = [item.strip() for item in row_text.split("|")]
            rows.append(row)

    rows = rows[:count]

    if not headers:
        headers = ["Data"]

    if not rows:
        rows = [["No data generated"]]

    file_path = create_excel(headers, rows)

    return file_path


if __name__ == "__main__":

    topic = input("Enter Excel topic: ")
    details = input("Enter requirements: ")

    file_path = generate_excel(topic, details, 10)

    print("Excel created:", file_path)