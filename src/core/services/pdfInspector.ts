import { PDFDocument, PDFTextField } from 'pdf-lib';

export interface InspectedField {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function extractSortedTextFields(pdfDoc: PDFDocument): InspectedField[] {
  const form = pdfDoc.getForm();
  const fields = form.getFields();
  const result: InspectedField[] = [];

  for (const field of fields) {
    if (!(field instanceof PDFTextField)) continue;

    const widgets = field.acroField.getWidgets();
    const rect = widgets[0]?.getRectangle() ?? { x: 0, y: 0, width: 0, height: 0 };

    result.push({
      name: field.getName(),
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    });
  }

  return result.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 8) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });
}
