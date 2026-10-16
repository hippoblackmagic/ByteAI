from pptx import Presentation


def create_presentation(slides):
    presentation = Presentation()

    for slide_data in slides:
        slide = presentation.slides.add_slide(
            presentation.slide_layouts[1]
        )

        slide.shapes.title.text = slide_data["title"]

        content = slide.placeholders[1]
        content.text = slide_data["content"]

    file_path = "files/presentation.pptx"
    presentation.save(file_path)

    return file_path