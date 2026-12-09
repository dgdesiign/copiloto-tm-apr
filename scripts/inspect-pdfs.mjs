import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, PDFTextField, PDFCheckBox } from 'pdf-lib';

const TEMPLATES = ['DC-85.pdf', 'DC-83.pdf'];
const TEMPLATES_DIR = path.resolve('public/templates');

async function inspectPdf(filename) {
  const filePath = path.join(TEMPLATES_DIR, filename);
  try {
    const bytes = await fs.readFile(filePath);
    const pdfDoc = await PDFDocument.load(bytes);
    const form = pdfDoc.getForm();
    const fields = form.getFields();
    const pages = pdfDoc.getPages();

    console.log(`\n========================================`);
    console.log(`ARQUIVO: ${filename} (${pages.length} página(s), ${fields.length} campos)`);
    console.log(`========================================`);

    const extracted = fields.map((field) => {
      const name = field.getName();
      const type =
        field instanceof PDFTextField
          ? 'Text'
          : field instanceof PDFCheckBox
          ? 'CheckBox'
          : field.constructor.name;

      const widgets = field.acroField.getWidgets();
      const rect = widgets[0]?.getRectangle() ?? { x: 0, y: 0, width: 0, height: 0 };

      return {
        name,
        type,
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      };
    });

    extracted.sort((a, b) => (Math.abs(b.y - a.y) > 6 ? b.y - a.y : a.x - b.x));
    console.table(extracted);
  } catch (err) {
    console.error(`Não foi possível ler ${filePath}:`, err.message);
  }
}

for (const file of TEMPLATES) {
  await inspectPdf(file);
}
