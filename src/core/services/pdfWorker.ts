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
  PDFHexString,
  PDFBool,
  PDFRef,
} from 'pdf-lib';
import { APRFormData, EtapaAPR } from '../rules/schemaZod';

export interface PDFWorkerInput {
  pdfArrayBuffer?: ArrayBuffer;
  formData: APRFormData;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
}

interface WidgetEntry {
  dict: PDFDict;
  x: number;
  y: number;
  width: number;
  height: number;
}

function cleanPdfText(text: string): string {
  return (text || '')
    .replace(/→/g, '->')
    .replace(/•/g, '-')
    .trim();
}

function formatarControlesHierarquia(etapa: EtapaAPR): string {
  const linhas: string[] = [];
  const { controles } = etapa;

  if (controles.eliminacao?.trim()) {
    linhas.push(`Eliminação: ${controles.eliminacao.trim()}`);
  }
  if (controles.substituicao?.trim()) {
    linhas.push(`Substituição: ${controles.substituicao.trim()}`);
  }
  if (controles.engenharia?.trim()) {
    linhas.push(`Engenharia: ${controles.engenharia.trim()}`);
  }
  if (controles.administrativo?.trim()) {
    linhas.push(`Administrativo: ${controles.administrativo.trim()}`);
  }
  if (controles.epi?.trim()) {
    linhas.push(`EPI: ${controles.epi.trim()}`);
  }
  if (etapa.responsavel?.trim()) {
    linhas.push(`Responsável: ${etapa.responsavel.trim()}`);
  }

  return linhas.join('\n');
}

function calcularMetricasLegibilidade(apr: APRFormData): {
  maxCharsCelula: number;
  legivelParaImpressao: boolean;
} {
  let maxCharsCelula = 0;
  apr.etapas.forEach((etapa) => {
    const c1 = `${etapa.numero}ª Etapa - ${etapa.etapaServico}`.length;
    const c2 = etapa.perigos.length;
    const c3 = formatarControlesHierarquia(etapa).length;
    maxCharsCelula = Math.max(maxCharsCelula, c1, c2, c3);
  });

  return {
    maxCharsCelula,
    legivelParaImpressao: maxCharsCelula <= 420,
  };
}

function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function extractSortedWidgets(page: PDFPage): WidgetEntry[] {
  const widgets: WidgetEntry[] = [];
  const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);

  if (annots) {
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

      if (width > 1 && height > 1) {
        widgets.push({
          dict: annot,
          x: Math.min(x0, x1),
          y: Math.min(y0, y1),
          width,
          height,
        });
      }
    }
  }

  return widgets.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 8) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });
}

function setEditableWidgetValue(
  widget: WidgetEntry | undefined,
  value: string,
  fontSize: number
): void {
  if (!widget) return;
  const safe = cleanPdfText(value);

  widget.dict.set(PDFName.of('V'), PDFHexString.fromText(safe));
  widget.dict.set(PDFName.of('DA'), PDFString.of(`/Helv ${fontSize} Tf 0 g`));
  widget.dict.delete(PDFName.of('AP'));
}

async function fillEditableOfficialTemplateBatch(
  pdfDoc: PDFDocument,
  apr: APRFormData,
  stepsBatch: EtapaAPR[],
  isContinuation: boolean
): Promise<number> {
  const page = pdfDoc.getPages()[0];
  const widgets = extractSortedWidgets(page);

  if (widgets.length < 10) {
    throw new Error('O PDF template não possui caixas de formulário mapeáveis.');
  }

  const isDC83 = apr.formulario === 'DC-83' || widgets.length >= 26;
  const startDateFormatted = formatDateBR(apr.dataAtividade);
  const prepDateFormatted = formatDateBR(new Date().toISOString().slice(0, 10));

  let cursor = 0;

  if (isDC83) {
    setEditableWidgetValue(
      widgets[cursor++],
      apr.nomeProjeto || 'Manutenção Salão do Reino',
      8.5
    );
  }

  setEditableWidgetValue(widgets[cursor++], apr.servico, 8.5);
  setEditableWidgetValue(widgets[cursor++], apr.predio, 8.5);
  setEditableWidgetValue(widgets[cursor++], startDateFormatted, 8.5);
  setEditableWidgetValue(
    widgets[cursor++],
    apr.telefonesEmergencia || 'SAMU 192 | Bombeiros 193 | Polícia 190',
    8.0
  );

  const footerCount = isDC83 ? 6 : 4;
  const footerStartIndex = Math.max(cursor, widgets.length - footerCount);

  setEditableWidgetValue(widgets[footerStartIndex], apr.encarregado, 8.0);
  setEditableWidgetValue(widgets[footerStartIndex + 1], prepDateFormatted, 8.0);
  setEditableWidgetValue(
    widgets[footerStartIndex + 2],
    apr.revisadoPor || '',
    8.0
  );
  setEditableWidgetValue(
    widgets[footerStartIndex + 3],
    apr.revisadoPor ? prepDateFormatted : '',
    8.0
  );

  if (isDC83) {
    setEditableWidgetValue(widgets[footerStartIndex + 4], '', 8.0);
    setEditableWidgetValue(widgets[footerStartIndex + 5], '', 8.0);
  }

  const bodyFieldCount = footerStartIndex - cursor;
  const rowsAvailable = Math.max(1, Math.floor(bodyFieldCount / 3));

  for (let row = 0; row < rowsAvailable; row++) {
    const step = stepsBatch[row];
    const baseIdx = cursor + row * 3;

    if (!step) {
      setEditableWidgetValue(widgets[baseIdx], '', 7.5);
      setEditableWidgetValue(widgets[baseIdx + 1], '', 7.5);
      setEditableWidgetValue(widgets[baseIdx + 2], '', 7.0);
      continue;
    }

    const prefix = isContinuation && row === 0 ? '(continuação) ' : '';
    const stepTitle = `${prefix}${step.numero}ª Etapa - ${step.etapaServico}`;
    const controlsText = formatarControlesHierarquia(step);

    setEditableWidgetValue(widgets[baseIdx], stepTitle, 7.5);
    setEditableWidgetValue(widgets[baseIdx + 1], step.perigos, 7.5);
    setEditableWidgetValue(widgets[baseIdx + 2], controlsText, 7.0);
  }

  return rowsAvailable;
}

function finalizeEditableAcroForm(finalDoc: PDFDocument): void {
  const allFieldRefs: PDFRef[] = [];

  finalDoc.getPages().forEach((page, pageIdx) => {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) return;

    for (let i = 0; i < annots.size(); i++) {
      const rawEntry = annots.get(i);
      const annot = annots.lookupMaybe(i, PDFDict);
      if (!annot) continue;

      const subtype = annot.lookupMaybe(PDFName.of('Subtype'), PDFName);
      if (subtype !== PDFName.of('Widget')) continue;

      const oldNameObj = annot.get(PDFName.of('T'));
      const oldName =
        oldNameObj instanceof PDFString || oldNameObj instanceof PDFHexString
          ? oldNameObj.decodeText()
          : `campo_${i}`;
      annot.set(PDFName.of('T'), PDFString.of(`p${pageIdx + 1}_${oldName}`));

      if (rawEntry instanceof PDFRef) {
        allFieldRefs.push(rawEntry);
      } else {
        const ref = finalDoc.context.register(annot);
        annots.set(i, ref);
        allFieldRefs.push(ref);
      }
    }
  });

  const helvFont = finalDoc.context.register(
    finalDoc.context.obj({
      Type: 'Font',
      Subtype: 'Type1',
      BaseFont: 'Helvetica',
      Encoding: 'WinAnsiEncoding',
    })
  );

  const drDict = finalDoc.context.obj({
    Font: finalDoc.context.obj({
      Helv: helvFont,
    }),
  });

  const acroForm = finalDoc.context.register(
    finalDoc.context.obj({
      Fields: finalDoc.context.obj(allFieldRefs),
      NeedAppearances: PDFBool.True,
      DR: drDict,
      DA: PDFString.of('/Helv 8.5 Tf 0 g'),
    })
  );

  finalDoc.catalog.set(PDFName.of('AcroForm'), acroForm);
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function buildFallbackVectorPdf(
  apr: APRFormData,
  statusLiberacao: string
): Promise<{ bytes: Uint8Array; totalPages: number }> {
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const stepsPerPage = 4;
  const totalPages = Math.max(1, Math.ceil(apr.etapas.length / stepsPerPage));

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdfDoc.addPage([841.89, 595.28]);
    const tituloDoc =
      apr.formulario === 'DC-83'
        ? 'Análise Preliminar de Risco (DC-83)'
        : 'Análise de Risco em Serviços no Salão do Reino (DC-85)';

    page.drawText(`${tituloDoc} - Página ${pageIdx + 1} de ${totalPages}`, {
      x: 36,
      y: 556,
      size: 13,
      font: fontBold,
      color: rgb(0.08, 0.12, 0.2),
    });

    page.drawText(
      `Prédio/Local: ${apr.predio}   |   Início Previsto: ${formatDateBR(
        apr.dataAtividade
      )}   |   Equipe: ${apr.equipeQtd} voluntário(s)`,
      { x: 36, y: 538, size: 8.5, font: fontRegular }
    );

    page.drawText(`Serviço: ${apr.servico}`, {
      x: 36,
      y: 524,
      size: 8.5,
      font: fontBold,
    });

    page.drawText(
      `Emergência: ${
        apr.telefonesEmergencia || 'SAMU 192 | Bombeiros 193 | Polícia 190'
      }   |   Status Revisão: ${statusLiberacao}`,
      { x: 36, y: 510, size: 8, font: fontRegular, color: rgb(0.25, 0.28, 0.35) }
    );

    const headerY = 486;
    page.drawRectangle({
      x: 36,
      y: headerY,
      width: 770,
      height: 18,
      color: rgb(0.91, 0.94, 0.98),
      borderColor: rgb(0.65, 0.7, 0.78),
      borderWidth: 0.8,
    });
    page.drawText('Etapas do Serviço', { x: 42, y: headerY + 5, size: 8.5, font: fontBold });
    page.drawText('Perigos / Riscos', { x: 266, y: headerY + 5, size: 8.5, font: fontBold });
    page.drawText('Medidas de Controle (Hierarquia) e Responsável', {
      x: 476,
      y: headerY + 5,
      size: 8.5,
      font: fontBold,
    });

    const slice = apr.etapas.slice(
      pageIdx * stepsPerPage,
      (pageIdx + 1) * stepsPerPage
    );
    let currentTopY = headerY;

    for (const etapa of slice) {
      const rowHeight = 96;
      const rowBottomY = currentTopY - rowHeight;

      page.drawRectangle({
        x: 36,
        y: rowBottomY,
        width: 224,
        height: rowHeight,
        borderColor: rgb(0.75, 0.78, 0.83),
        borderWidth: 0.7,
      });
      page.drawRectangle({
        x: 260,
        y: rowBottomY,
        width: 210,
        height: rowHeight,
        borderColor: rgb(0.75, 0.78, 0.83),
        borderWidth: 0.7,
      });
      page.drawRectangle({
        x: 470,
        y: rowBottomY,
        width: 336,
        height: rowHeight,
        borderColor: rgb(0.75, 0.78, 0.83),
        borderWidth: 0.7,
      });

      const col1Lines = wrapText(`${etapa.numero}ª Etapa: ${etapa.etapaServico}`, 42);
      col1Lines.slice(0, 8).forEach((ln, idx) => {
        page.drawText(ln, {
          x: 42,
          y: currentTopY - 12 - idx * 10,
          size: 8,
          font: idx === 0 ? fontBold : fontRegular,
        });
      });

      const col2Lines = wrapText(etapa.perigos, 39);
      col2Lines.slice(0, 8).forEach((ln, idx) => {
        page.drawText(ln, {
          x: 266,
          y: currentTopY - 12 - idx * 10,
          size: 8,
          font: fontRegular,
        });
      });

      const rawControls = formatarControlesHierarquia(etapa).split('\n');
      const col3Lines: string[] = [];
      for (const rc of rawControls) {
        col3Lines.push(...wrapText(rc, 62));
      }
      col3Lines.slice(0, 8).forEach((ln, idx) => {
        page.drawText(ln, {
          x: 476,
          y: currentTopY - 12 - idx * 10,
          size: 7.8,
          font: ln.startsWith('Responsável:') ? fontBold : fontRegular,
        });
      });

      currentTopY = rowBottomY;
    }

    page.drawText(
      `Critérios de Parada: ${apr.criteriosParada.join(' | ').slice(0, 135)}`,
      { x: 36, y: 68, size: 7.5, font: fontRegular, color: rgb(0.3, 0.3, 0.35) }
    );

    page.drawText(
      `Preparado por: ${apr.encarregado} (${formatDateBR(
        new Date().toISOString().slice(0, 10)
      )})      |      Revisado por: ${
        apr.revisadoPor || '____________________________'
      }      |      Esboços DC-80: ${apr.esbocosDC80
        .map((e) => e.split('—')[0].split('-')[0].trim())
        .join(', ')}`,
      { x: 36, y: 42, size: 8.5, font: fontBold }
    );
  }

  return { bytes: await pdfDoc.save(), totalPages };
}

self.onmessage = async (event: MessageEvent<PDFWorkerInput>) => {
  const { pdfArrayBuffer, formData, statusLiberacao } = event.data;
  const metricas = calcularMetricasLegibilidade(formData);

  try {
    if (!pdfArrayBuffer || pdfArrayBuffer.byteLength === 0) {
      const { bytes, totalPages } = await buildFallbackVectorPdf(
        formData,
        statusLiberacao
      );
      self.postMessage({
        success: true,
        pdfBytes: bytes,
        usedOfficialTemplate: false,
        totalPages,
        ...metricas,
      });
      return;
    }

    const probeDoc = await PDFDocument.load(pdfArrayBuffer);
    const rowsPerPage = await fillEditableOfficialTemplateBatch(
      probeDoc,
      formData,
      formData.etapas.slice(0, 1),
      false
    );

    const finalDoc = await PDFDocument.create();
    const totalBatches = Math.max(
      1,
      Math.ceil(formData.etapas.length / rowsPerPage)
    );

    for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
      const sliceStart = batchIdx * rowsPerPage;
      const stepsSlice = formData.etapas.slice(
        sliceStart,
        sliceStart + rowsPerPage
      );

      const pageDoc = await PDFDocument.load(pdfArrayBuffer);
      await fillEditableOfficialTemplateBatch(
        pageDoc,
        formData,
        stepsSlice,
        batchIdx > 0
      );

      const [copiedPage] = await finalDoc.copyPages(pageDoc, [0]);
      finalDoc.addPage(copiedPage);
    }

    finalizeEditableAcroForm(finalDoc);

    const pdfBytes = await finalDoc.save();
    self.postMessage({
      success: true,
      pdfBytes,
      usedOfficialTemplate: true,
      totalPages: totalBatches,
      ...metricas,
    });
  } catch {
    try {
      const { bytes, totalPages } = await buildFallbackVectorPdf(
        formData,
        statusLiberacao
      );
      self.postMessage({
        success: true,
        pdfBytes: bytes,
        usedOfficialTemplate: false,
        totalPages,
        ...metricas,
      });
    } catch (innerErr) {
      self.postMessage({
        success: false,
        error:
          innerErr instanceof Error
            ? innerErr.message
            : 'Erro ao gerar PDF da APR.',
      });
    }
  }
};
