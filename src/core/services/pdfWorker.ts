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
} from 'pdf-lib';
import { APRFormData, EtapaAPR } from '../rules/schemaZod';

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

function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }
  return isoDate;
}

function formatControlsCell(etapa: EtapaAPR): string {
  const lines: string[] = [];
  if (etapa.controles.eliminacao?.trim()) {
    lines.push('Eliminação: ' + etapa.controles.eliminacao.trim());
  }
  if (etapa.controles.substituicao?.trim()) {
    lines.push('Substituição: ' + etapa.controles.substituicao.trim());
  }
  if (etapa.controles.engenharia?.trim()) {
    lines.push('Engenharia: ' + etapa.controles.engenharia.trim());
  }
  if (etapa.controles.administrativo?.trim()) {
    lines.push('Administrativo: ' + etapa.controles.administrativo.trim());
  }
  if (etapa.controles.epi?.trim()) {
    lines.push('EPI: ' + etapa.controles.epi.trim());
  }
  if (etapa.responsavel?.trim()) {
    lines.push('Responsável: ' + etapa.responsavel.trim());
  }
  return lines.join('\n');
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

function writeIntoWidget(
  box: TextBoxRect,
  text: string,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  page: PDFPage,
  defaultFontSize = 8.2
) {
  if (!text) return;
  if (box.fieldDict) {
    box.fieldDict.set(PDFName.of('V'), PDFString.of(text));
    box.fieldDict.set(PDFName.of('DA'), PDFString.of('/Helv 7.5 Tf 0 g'));
    box.fieldDict.set(PDFName.of('Ff'), PDFNumber.of(4096));
    box.fieldDict.set(PDFName.of('Q'), PDFNumber.of(0));
    return;
  }

  const padding = 3.5;
  const maxWidth = Math.max(10, box.width - padding * 2);
  const words = text.replace(/\n/g, ' \n ').split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (word === '\n') {
      lines.push(currentLine.trim());
      currentLine = '';
      continue;
    }
    const testLine = currentLine ? currentLine + ' ' + word : word;
    if (font.widthOfTextAtSize(testLine, defaultFontSize) <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine.trim());
      currentLine = word;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());

  let fontSize = defaultFontSize;
  const maxLines = Math.max(1, Math.floor((box.height - 4) / (fontSize + 1.8)));
  if (lines.length > maxLines) {
    fontSize = Math.max(5.2, defaultFontSize * (maxLines / lines.length));
  }

  let cursorY = box.y + box.height - fontSize - 2;
  const finalLines = lines;
  for (const line of finalLines) {
    if (cursorY < box.y + 2) break;
    page.drawText(line, {
      x: box.x + padding,
      y: cursorY,
      size: fontSize,
      font,
      color: rgb(0.08, 0.1, 0.14),
    });
    cursorY -= fontSize + 1.4;
  }
}

async function gerarPDFFallbackEstruturado(
  formData: APRFormData
): Promise<{ pdfBytes: Uint8Array; totalPages: number }> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const etapasPorPagina = 4;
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

    page.drawText(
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
    page.drawText(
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

    page.drawText(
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

    page.drawText('ETAPA DO SERVIÇO', {
      x: margin + 6,
      y: tableTop - 14,
      size: 8,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.22),
    });
    page.drawText('PERIGOS IDENTIFICADOS', {
      x: margin + col1W + 6,
      y: tableTop - 14,
      size: 8,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.22),
    });
    page.drawText('MEDIDAS DE CONTROLE E RESPONSÁVEL', {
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
    const rowHeight = 104;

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
        8
      );
      writeIntoWidget(
        { x: margin + col1W, y: rowBottom, width: col2W, height: rowHeight },
        etapa.perigos,
        fontRegular,
        page,
        8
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
        7.8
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
      const soma = [
        e.controles.eliminacao,
        e.controles.substituicao,
        e.controles.engenharia,
        e.controles.administrativo,
        e.controles.epi,
      ]
        .filter(Boolean)
        .join(' ').length;
      if (e.etapaServico.length > 130 || e.perigos.length > 145 || soma > 280) {
        legivelParaImpressao = false;
      }
    });

    if (pdfArrayBuffer && pdfArrayBuffer.byteLength > 100) {
      const pdfDoc = await PDFDocument.load(pdfArrayBuffer, {
        ignoreEncryption: true,
      });
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const isDC83 = formData.formulario === 'DC-83';
      const rowsPerPage = isDC83 ? 5 : 4;
      const neededPages = Math.max(
        1,
        Math.ceil(formData.etapas.length / rowsPerPage)
      );

      while (pdfDoc.getPageCount() < neededPages) {
        const [copiedPage] = await pdfDoc.copyPages(pdfDoc, [0]);
        pdfDoc.addPage(copiedPage);
      }

      const pages = pdfDoc.getPages();
      let stepIdx = 0;

      for (let p = 0; p < neededPages; p++) {
        const page = pages[p];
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

        for (let r = 0; r < rowsPerPage && cursor + 2 < footerStart; r++) {
          const etapa = formData.etapas[stepIdx++];
          if (!etapa) break;
          writeIntoWidget(
            boxes[cursor++],
            etapa.numero + 'ª Etapa: ' + etapa.etapaServico,
            font,
            page,
            8
          );
          writeIntoWidget(boxes[cursor++], etapa.perigos, font, page, 8);
          writeIntoWidget(
            boxes[cursor++],
            formatControlsCell(etapa),
            font,
            page,
            7.8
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
      }

      const pdfBytes = await pdfDoc.save();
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
