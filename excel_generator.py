from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side


def create_excel(headers, rows):

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Student Data"
    sheet.freeze_panes = "A2"

    for column, header in enumerate(headers, start=1):
        cell = sheet.cell(row=1, column=column, value=header)

        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center")

    thin_border = Border(
    left=Side(style="thin"),
    right=Side(style="thin"),
    top=Side(style="thin"),
    bottom=Side(style="thin")
)

    for row_number, row_data in enumerate(rows, start=2):
        for column, value in enumerate(row_data, start=1):
            cell = sheet.cell(row=row_number, column=column, value=value)
            cell.border = thin_border

    for column in sheet.columns:
        max_length = 0
        column_letter = column[0].column_letter

        for cell in column:
            if cell.value is not None:
                max_length = max(max_length, len(str(cell.value)))

        sheet.column_dimensions[column_letter].width = min(max_length + 2, 40)
    
    sheet.auto_filter.ref = sheet.dimensions
    
    file_path = "files/student_data.xlsx"
    workbook.save(file_path)

    return file_path