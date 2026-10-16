from ppt_generator import create_presentation


slides = [
    {
        "title": "Java Introduction",
        "content": "Java is a popular object-oriented programming language."
    },
    {
        "title": "Features of Java",
        "content": "Platform independent, object-oriented, secure and robust."
    },
    {
        "title": "Conclusion",
        "content": "Java is widely used for web, mobile and enterprise applications."
    }
]


file_path = create_presentation(
    "Java Introduction",
    slides
)

print("PowerPoint created:", file_path)