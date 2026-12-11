import {
  PDFDocument,
  StandardFonts,
  rgb,
  PDFPage,
  PDFName,
  PDFDict,
  PDFArray,
  PDFNumber,
  PDFString,
  PDFTextField,
} from 'pdf-lib';
import { APRFormData, EtapaAPR } from '../rules/schemaZod';
import {
  higienizarRedacaoAPR,
  LIMITE_TEXTO_PDF,
} from '../rules/pdfTextLimits';

interface WorkerPayload {
  pdfArrayBuffer?: ArrayBuffer;
  formData: APRFormData;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
}

interface TextBoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
  fieldDict?: PDFDict;
}

const WINANSI_REPLACEMENTS: Record<string, string> = {
  '≥': '>=',
  '≤': '<=',
  '→': '->',
  '•': '-',
  '–': '-',
  '—': '-',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '…': '...',
};

const WINANSI_EXTRA_CHARACTERS = new Set([
  '€',
  '‚',
  'ƒ',
  '„',
  '†',
  '‡',
  'ˆ',
  '‰',
  'Š',
  '‹',
  'Œ',
  'Ž',
  '˜',
  '™',
  'š',
  '›',
  'œ',
  'ž',
  'Ÿ',
]);

function sanitizeWinAnsi(text: string): string {
  const cleaned = higienizarRedacaoAPR(text)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[≥≤→•–—“”‘’…]/g, (character) => WINANSI_REPLACEMENTS[character]);

  return Array.from(cleaned)
    .filter((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return (
        character === '\t' ||
        character === '\n' ||
        character === '\r' ||
        (codePoint >= 0x20 && codePoint <= 0x7e) ||
        (codePoint >= 0xa0 && codePoint <= 0xff) ||
        WINANSI_EXTRA_CHARACTERS.has(character)
      );
    })
    .join('');
}

function drawSanitizedText(
  page: PDFPage,
  text: string,
  options: Parameters<PDFPage['drawText']>[1]
): void {
  page.drawText(sanitizeWinAnsi(text), options);
}

function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }
  return isoDate;
}

function formatControlsCell(etapa: EtapaAPR): string {
  const partes: string[] = [];
  if (etapa.controles.eliminacao?.trim()) {
    partes.push('Eliminação: ' + etapa.controles.eliminacao.trim());
  }
  if (etapa.controles.substituicao?.trim()) {
    partes.push('Substituição: ' + etapa.controles.substituicao.trim());
  }
  if (etapa.controles.engenharia?.trim()) {
    partes.push('Engenharia: ' + etapa.controles.engenharia.trim());
  }
  if (etapa.controles.administrativo?.trim()) {
    partes.push('Administrativo: ' + etapa.controles.administrativo.trim());
  }
  if (etapa.controles.epi?.trim()) {
    partes.push('EPI: ' + etapa.controles.epi.trim().replace(/^Usar:\s*/i, ''));
  }
  if (etapa.responsavel?.trim()) {
    partes.push('Responsável: ' + etapa.responsavel.trim());
  }
  return partes
    .join('. ')
    .replace(/\.{2,}/g, '.')
    .replace(/;\./g, '.')
    .replace(/\.\s*;/g, ';')
    .replace(/\s+,/g, ',')
    .trim();
}

function getSortedPageWidgets(page: PDFPage): TextBoxRect[] {
  const result: TextBoxRect[] = [];
  const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (!annots) return result;

  for (let i = 0; i < annots.size(); i++) {
    const annot = annots.lookupMaybe(i, PDFDict);
    if (!annot) continue;

    const subtype = annot.lookupMaybe(PDFName.of('Subtype'), PDFName);
    if (subtype !== PDFName.of('Widget')) continue;

    const rect = annot.lookupMaybe(PDFName.of('Rect'), PDFArray);
    if (!rect || rect.size() < 4) continue;

    const x0 = rect.lookupMaybe(0, PDFNumber)?.asNumber() ?? 0;
    const y0 = rect.lookupMaybe(1, PDFNumber)?.asNumber() ?? 0;
    const x1 = rect.lookupMaybe(2, PDFNumber)?.asNumber() ?? 0;
    const y1 = rect.lookupMaybe(3, PDFNumber)?.asNumber() ?? 0;

    const width = Math.abs(x1 - x0);
    const height = Math.abs(y1 - y0);
    if (width <= 1 || height <= 1) continue;

    result.push({
      x: Math.min(x0, x1),
      y: Math.min(y0, y1),
      width,
      height,
      fieldDict: annot,
    });
  }

  return result.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 8) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });
}

function registerWidgetFieldsAsAcroFields(
  pdfDoc: PDFDocument,
  page: PDFPage
): void {
  const acroForm = pdfDoc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  const fields = acroForm?.lookupMaybe(PDFName.of('Fields'), PDFArray);
  const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (!fields || fields.size() > 0 || !annots) return;

  for (let i = 0; i < annots.size(); i++) {
    const annot = annots.lookupMaybe(i, PDFDict);
    if (
      annot?.lookupMaybe(PDFName.of('Subtype'), PDFName) ===
        PDFName.of('Widget') &&
      annot.has(PDFName.of('FT'))
    ) {
      fields.push(annots.get(i));
    }
  }
}

function registerCopiedPageWidgetsAsAcroFields(
  pdfDoc: PDFDocument,
  page: PDFPage
): void {
  pdfDoc.getForm();
  const acroForm = pdfDoc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  const fields = acroForm?.lookupMaybe(PDFName.of('Fields'), PDFArray);
  const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (!fields || !annots) return;

  for (let i = 0; i < annots.size(); i++) {
    const annot = annots.lookupMaybe(i, PDFDict);
    if (
      annot?.lookupMaybe(PDFName.of('Subtype'), PDFName) ===
        PDFName.of('Widget') &&
      annot.has(PDFName.of('FT'))
    ) {
      fields.push(annots.get(i));
    }
  }
}

function normalizarTituloEtapa(texto: string): string {
  const inicialMaiuscula = texto.replace(
    /^(\s*)([a-zà-ú])/,
    (_match, espacos: string, letra: string) =>
      espacos + letra.toLocaleUpperCase('pt-BR')
  );
  return inicialMaiuscula.replace(
    /([—:]\s*)([a-zà-ú])/g,
    (_match, separador: string, letra: string) =>
      separador + letra.toLocaleUpperCase('pt-BR')
  );
}

function writeIntoWidget(
  box: TextBoxRect,
  text: string,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  page: PDFPage,
  defaultFontSize = 7
) {
  text = sanitizeWinAnsi(text);
  if (box.fieldDict) {
    let fontSize = 7;
    const minFontSize = 6.5;
    const maxWidth = Math.max(10, box.width - 7);
    const lines = text.split('\n');
    const contarLinhas = (tamanho: number) => {
      let lineCount = 0;
      for (const paragraph of lines) {
        let currentLine = '';
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
          const candidate = currentLine ? currentLine + ' ' + word : word;
          if (font.widthOfTextAtSize(candidate, tamanho) <= maxWidth) {
            currentLine = candidate;
          } else {
            lineCount++;
            currentLine = word;
          }
        }
        if (currentLine) lineCount++;
      }
      return lineCount;
    };
    const maxLinesAtSize = (tamanho: number) =>
      Math.max(1, Math.floor((box.height - 4) / (tamanho * 1.22)));
    if (contarLinhas(fontSize) > maxLinesAtSize(fontSize)) {
      fontSize = minFontSize;
    }

    box.fieldDict.set(PDFName.of('V'), PDFString.of(text));
    box.fieldDict.set(
      PDFName.of('DA'),
      PDFString.of('/Helv ' + fontSize + ' Tf 8.5 TL 0 g')
    );
    const currentFlags =
      box.fieldDict.lookupMaybe(PDFName.of('Ff'), PDFNumber)?.asNumber() ?? 0;
    box.fieldDict.set(PDFName.of('Ff'), PDFNumber.of(currentFlags | 4096));
    box.fieldDict.set(PDFName.of('Q'), PDFNumber.of(0));
    return;
  }
  if (!text) return;

  const padding = 3.5;
  const maxWidth = Math.max(10, box.width - padding * 2);
  const quebrarLinhas = (fontSize: number) => {
    const lines: string[] = [];
    let currentLine = '';
    for (const word of text.replace(/\n/g, ' \n ').split(' ')) {
      if (word === '\n') {
        lines.push(currentLine.trim());
        currentLine = '';
        continue;
      }
      const testLine = currentLine ? currentLine + ' ' + word : word;
      if (font.widthOfTextAtSize(testLine, fontSize) <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine.trim());
        currentLine = word;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    return lines;
  };
  let fontSize = 7;
  let lines = quebrarLinhas(fontSize);
  const lineHeight = 8.5;
  const maxLines = Math.max(1, Math.floor((box.height - 4) / lineHeight));
  if (lines.length > maxLines) {
    fontSize = 6.5;
    lines = quebrarLinhas(fontSize);
  }

  let cursorY = box.y + box.height - fontSize - 2;
  for (const line of lines) {
    if (cursorY < box.y + 2) break;
    drawSanitizedText(page, line, {
      x: box.x + padding,
      y: cursorY,
      size: fontSize,
      font,
      color: rgb(0.08, 0.1, 0.14),
    });
    cursorY -= lineHeight;
  }
}

async function gerarPDFFallbackEstruturado(
  formData: APRFormData
): Promise<{ pdfBytes: Uint8Array; totalPages: number }> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const etapasPorPagina = 5;
  const totalPages = Math.max(
    1,
    Math.ceil(formData.etapas.length / etapasPorPagina)
  );

  for (let p = 0; p < totalPages; p++) {
    const page = pdfDoc.addPage([841.89, 595.28]); // A4 Landscape
    const { width, height } = page.getSize();
    const margin = 28;

    page.drawRectangle({
      x: margin,
      y: height - 56,
      width: width - margin * 2,
      height: 30,
      color: rgb(0.17, 0.33, 0.49),
    });

    drawSanitizedText(
      page,
      'ANÁLISE PRELIMINAR DE RISCO (' +
        formData.formulario +
        ') — Página ' +
        (p + 1) +
        ' de ' +
        totalPages,
      {
        x: margin + 10,
        y: height - 45,
        size: 11,
        font: fontBold,
        color: rgb(1, 1, 1),
      }
    );

    const infoY = height - 74;
    drawSanitizedText(
      page,
      'Prédio: ' +
        formData.predio +
        '   |   Serviço: ' +
        formData.servico +
        '   |   Data: ' +
        formatDateBR(formData.dataAtividade),
      {
        x: margin,
        y: infoY,
        size: 8.5,
        font: fontBold,
        color: rgb(0.1, 0.12, 0.16),
      }
    );

    drawSanitizedText(
      page,
      'Emergência: ' +
        formData.telefonesEmergencia +
        '   |   Preparado por: ' +
        formData.encarregado +
        '   |   DATA: ' +
        formatDateBR(formData.preparadoEm || formData.dataAtividade) +
        '   |   Revisado por (TM): ' +
        (formData.revisadoPor || '—') +
        '   |   DATA: ' +
        (formData.revisadoEm ? formatDateBR(formData.revisadoEm) : '—'),
      {
        x: margin,
        y: infoY - 14,
        size: 8,
        font: fontRegular,
        color: rgb(0.2, 0.24, 0.3),
      }
    );

    const tableTop = infoY - 28;
    const col1W = 200;
    const col2W = 220;
    const col3W = width - margin * 2 - col1W - col2W;

    page.drawRectangle({
      x: margin,
      y: tableTop - 20,
      width: width - margin * 2,
      height: 20,
      color: rgb(0.9, 0.93, 0.96),
    });

    drawSanitizedText(page, 'ETAPA DO SERVIÇO', {
      x: margin + 6,
      y: tableTop - 14,
      size: 8,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.22),
    });
    drawSanitizedText(page, 'PERIGOS IDENTIFICADOS', {
      x: margin + col1W + 6,
      y: tableTop - 14,
      size: 8,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.22),
    });
    drawSanitizedText(page, 'MEDIDAS DE CONTROLE E RESPONSÁVEL', {
      x: margin + col1W + col2W + 6,
      y: tableTop - 14,
      size: 8,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.22),
    });

    const slice = formData.etapas.slice(
      p * etapasPorPagina,
      (p + 1) * etapasPorPagina
    );
    const rowHeight = 72;

    slice.forEach((etapa, idx) => {
      const rowBottom = tableTop - 20 - (idx + 1) * rowHeight;

      page.drawRectangle({
        x: margin,
        y: rowBottom,
        width: col1W,
        height: rowHeight,
        borderColor: rgb(0.7, 0.75, 0.8),
        borderWidth: 0.7,
      });
      page.drawRectangle({
        x: margin + col1W,
        y: rowBottom,
        width: col2W,
        height: rowHeight,
        borderColor: rgb(0.7, 0.75, 0.8),
        borderWidth: 0.7,
      });
      page.drawRectangle({
        x: margin + col1W + col2W,
        y: rowBottom,
        width: col3W,
        height: rowHeight,
        borderColor: rgb(0.7, 0.75, 0.8),
        borderWidth: 0.7,
      });

      writeIntoWidget(
        { x: margin, y: rowBottom, width: col1W, height: rowHeight },
        etapa.numero + 'ª Etapa: ' + etapa.etapaServico,
        fontRegular,
        page,
        7
      );
      writeIntoWidget(
        { x: margin + col1W, y: rowBottom, width: col2W, height: rowHeight },
        etapa.perigos,
        fontRegular,
        page,
        7
      );
      writeIntoWidget(
        {
          x: margin + col1W + col2W,
          y: rowBottom,
          width: col3W,
          height: rowHeight,
        },
        formatControlsCell(etapa),
        fontRegular,
        page,
        7
      );
    });
  }

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, totalPages };
}

self.onmessage = async (event: MessageEvent<WorkerPayload>) => {
  const { pdfArrayBuffer, formData } = event.data;

  try {
    let legivelParaImpressao = true;
    formData.etapas.forEach((e) => {
      const soma = formatControlsCell(e).length;
      if (
        e.etapaServico.length > LIMITE_TEXTO_PDF.etapaServico ||
        e.perigos.length > LIMITE_TEXTO_PDF.perigos ||
        soma > LIMITE_TEXTO_PDF.controles
      ) {
        legivelParaImpressao = false;
      }
    });

    if (pdfArrayBuffer && pdfArrayBuffer.byteLength > 100) {
      const templateBytes = new Uint8Array(pdfArrayBuffer);
      const isDC83 = formData.formulario === 'DC-83';
      const rowsPerPage = 5;
      const neededPages = Math.max(
        1,
        Math.ceil(formData.etapas.length / rowsPerPage)
      );
      const finalDoc = await PDFDocument.create();

      for (let p = 0; p < neededPages; p++) {
        const pageDoc = await PDFDocument.load(templateBytes, {
          ignoreEncryption: true,
        });
        const font = await pageDoc.embedFont(StandardFonts.Helvetica);
        const page = pageDoc.getPage(0);
        registerWidgetFieldsAsAcroFields(pageDoc, page);
        const form = pageDoc.getForm();
        const boxes = getSortedPageWidgets(page);
        let cursor = 0;

        if (isDC83) {
          writeIntoWidget(boxes[cursor++], formData.nomeProjeto || formData.servico, font, page);
        }
        writeIntoWidget(boxes[cursor++], formData.servico, font, page);
        writeIntoWidget(boxes[cursor++], formData.predio, font, page);
        writeIntoWidget(
          boxes[cursor++],
          formatDateBR(formData.dataAtividade),
          font,
          page
        );
        writeIntoWidget(boxes[cursor++], formData.telefonesEmergencia, font, page);

        const footerCount = isDC83 ? 6 : 4;
        const footerStart = Math.max(cursor, boxes.length - footerCount);
        const etapasDaPagina = formData.etapas.slice(
          p * rowsPerPage,
          (p + 1) * rowsPerPage
        );

        for (let r = 0; r < rowsPerPage && cursor + 2 < footerStart; r++) {
          const etapa = etapasDaPagina[r];
          const etapaTexto = etapa
            ? etapa.numero + 'ª Etapa: ' + normalizarTituloEtapa(etapa.etapaServico)
            : '';
          writeIntoWidget(
            boxes[cursor++],
            etapaTexto,
            font,
            page,
            7
          );
          writeIntoWidget(
            boxes[cursor++],
            etapa?.perigos || '',
            font,
            page,
            7
          );
          writeIntoWidget(
            boxes[cursor++],
            etapa ? formatControlsCell(etapa) : '',
            font,
            page,
            7
          );
        }

        if (boxes[footerStart]) {
          writeIntoWidget(boxes[footerStart], formData.encarregado, font, page);
        }
        if (boxes[footerStart + 1]) {
          writeIntoWidget(
            boxes[footerStart + 1],
            formatDateBR(formData.preparadoEm || formData.dataAtividade),
            font,
            page
          );
        }
        if (boxes[footerStart + 2]) {
          writeIntoWidget(
            boxes[footerStart + 2],
            formData.revisadoPor || '',
            font,
            page
          );
        }
        if (boxes[footerStart + 3]) {
          writeIntoWidget(
            boxes[footerStart + 3],
            formData.revisadoEm ? formatDateBR(formData.revisadoEm) : '',
            font,
            page
          );
        }

        for (const field of form.getFields()) {
          if (field instanceof PDFTextField) {
            field.setText(sanitizeWinAnsi(field.getText() || ''));
          }
        }
        form.updateFieldAppearances(font);
        if (p > 0) {
          form.getFields().forEach((field, index) => {
            const partialName = field.acroField.getPartialName();
            field.acroField.setPartialName(
              (partialName || 'Campo' + (index + 1)) + '_p' + (p + 1)
            );
          });
        }
        const [copiedPage] = await finalDoc.copyPages(pageDoc, [0]);
        finalDoc.addPage(copiedPage);
        registerCopiedPageWidgetsAsAcroFields(finalDoc, copiedPage);
      }

      const pdfBytes = await finalDoc.save();
      self.postMessage({
        success: true,
        pdfBytes,
        totalPages: neededPages,
        usedOfficialTemplate: true,
        legivelParaImpressao,
      });
      return;
    }

    const fallback = await gerarPDFFallbackEstruturado(formData);
    self.postMessage({
      success: true,
      pdfBytes: fallback.pdfBytes,
      totalPages: fallback.totalPages,
      usedOfficialTemplate: false,
      legivelParaImpressao,
    });
  } catch (err) {
    self.postMessage({
      success: false,
      error: err instanceof Error ? err.message : 'Falha ao gerar PDF.',
    });
  }
};
