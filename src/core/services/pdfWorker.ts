import { PDFDocument, StandardFonts, rgb, PDFForm } from 'pdf-lib';
import { APRFormData, EtapaAPR } from '../rules/schemaZod';
import { extractSortedTextFields } from './pdfInspector';

export interface PDFWorkerInput {
  pdfArrayBuffer?: ArrayBuffer;
  formData: APRFormData;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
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

function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function fillOfficialTemplateBatch(
  pdfDoc: PDFDocument,
  apr: APRFormData,
  stepsBatch: EtapaAPR[],
  isContinuation: boolean
): number {
  const form: PDFForm = pdfDoc.getForm();
  const sortedFields = extractSortedTextFields(pdfDoc);

  if (sortedFields.length === 0) {
    throw new Error('O PDF template não possui campos AcroForm editáveis.');
  }

  const isDC83 = apr.formulario === 'DC-83';
  const startDateFormatted = formatDateBR(apr.scheduledDate || apr.dataAtividade);
  const prepDateFormatted = formatDateBR(new Date().toISOString().slice(0, 10));

  let cursor = 0;

  const setFieldSafe = (index: number, value: string, fontSize = 8.5) => {
    const meta = sortedFields[index];
    if (!meta) return;
    try {
      const field = form.getTextField(meta.name);
      field.setFontSize(fontSize);
      field.setText(value);
    } catch {
      // Ignora campo protegido
    }
  };

  if (isDC83) {
    setFieldSafe(cursor++, apr.nomeProjeto || 'Manutenção Salão do Reino', 9);
  }
  setFieldSafe(cursor++, apr.servico, 9);
  setFieldSafe(cursor++, apr.predio, 9);
  setFieldSafe(cursor++, startDateFormatted, 9);
  setFieldSafe(
    cursor++,
    apr.telefonesEmergencia || 'SAMU 192 | Bombeiros 193 | Polícia 190',
    8.5
  );

  const footerCount = isDC83 ? 6 : 4;
  const footerStartIndex = Math.max(cursor, sortedFields.length - footerCount);

  setFieldSafe(footerStartIndex, apr.encarregado, 8.5);
  setFieldSafe(footerStartIndex + 1, prepDateFormatted, 8.5);
  setFieldSafe(footerStartIndex + 2, apr.revisadoPor || '', 8.5);
  setFieldSafe(footerStartIndex + 3, apr.revisadoPor ? prepDateFormatted : '', 8.5);

  const bodyFieldCount = footerStartIndex - cursor;
  const rowsAvailable = Math.max(1, Math.floor(bodyFieldCount / 3));

  for (let row = 0; row < rowsAvailable; row++) {
    const step = stepsBatch[row];
    const baseIdx = cursor + row * 3;

    if (!step) {
      setFieldSafe(baseIdx, '');
      setFieldSafe(baseIdx + 1, '');
      setFieldSafe(baseIdx + 2, '');
      continue;
    }

    const prefix = isContinuation && row === 0 ? '(continuação) ' : '';
    const stepTitle = `${prefix}${step.numero}ª Etapa - ${step.etapaServico}`;
    const controlsText = formatarControlesHierarquia(step);

    setFieldSafe(baseIdx, stepTitle, 8);
    setFieldSafe(baseIdx + 1, step.perigos, 8);
    setFieldSafe(baseIdx + 2, controlsText, 7.5);
  }

  return rowsAvailable;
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
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const stepsPerPage = 4;
  const totalPages = Math.max(1, Math.ceil(apr.etapas.length / stepsPerPage));

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdfDoc.addPage([841.89, 595.28]); // A4 Landscape
    const tituloDoc =
      apr.formulario === 'DC-83'
        ? 'Análise Preliminar de Risco (DC-83)'
        : 'Análise de Risco em Serviços no Salão do Reino (DC-85)';

    page.drawText(`${tituloDoc} — Página ${pageIdx + 1} de ${totalPages}`, {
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

    // Cabeçalho da Tabela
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
          size: 7.5,
          font: idx === 0 ? fontBold : fontRegular,
        });
      });

      const col2Lines = wrapText(etapa.perigos, 39);
      col2Lines.slice(0, 8).forEach((ln, idx) => {
        page.drawText(ln, {
          x: 266,
          y: currentTopY - 12 - idx * 10,
          size: 7.5,
          font: fontRegular,
        });
      });

      const rawControls = formatarControlesHierarquia(etapa).split('\n');
      const col3Lines: string[] = [];
      for (const rc of rawControls) {
        col3Lines.push(...wrapText(rc, 64));
      }
      col3Lines.slice(0, 8).forEach((ln, idx) => {
        page.drawText(ln, {
          x: 476,
          y: currentTopY - 12 - idx * 10,
          size: 7.3,
          font: ln.startsWith('Responsável:') ? fontBold : fontRegular,
        });
      });

      currentTopY = rowBottomY;
    }

    // Rodapé de Assinaturas e Parada Obrigatória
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
        .map((e) => e.split('—')[0].trim())
        .join(', ')}`,
      { x: 36, y: 42, size: 8.5, font: fontBold }
    );
  }

  return pdfDoc.save();
}

self.onmessage = async (event: MessageEvent<PDFWorkerInput>) => {
  try {
    const { pdfArrayBuffer, formData, statusLiberacao } = event.data;

    if (!pdfArrayBuffer || pdfArrayBuffer.byteLength === 0) {
      const fallbackBytes = await buildFallbackVectorPdf(formData, statusLiberacao);
      self.postMessage({
        success: true,
        pdfBytes: fallbackBytes,
        usedOfficialTemplate: false,
      });
      return;
    }

    const probeDoc = await PDFDocument.load(pdfArrayBuffer);
    const rowsPerPage = fillOfficialTemplateBatch(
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
      fillOfficialTemplateBatch(pageDoc, formData, stepsSlice, batchIdx > 0);
      pageDoc.getForm().flatten();

      const [copiedPage] = await finalDoc.copyPages(pageDoc, [0]);
      finalDoc.addPage(copiedPage);
    }

    const pdfBytes = await finalDoc.save();
    self.postMessage({
      success: true,
      pdfBytes,
      usedOfficialTemplate: true,
    });
  } catch (error) {
    // Se o template oficial falhar, aciona fallback vetorial automaticamente
    try {
      const fallbackBytes = await buildFallbackVectorPdf(
        event.data.formData,
        event.data.statusLiberacao
      );
      self.postMessage({
        success: true,
        pdfBytes: fallbackBytes,
        usedOfficialTemplate: false,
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
