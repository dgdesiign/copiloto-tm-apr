cat << 'EOF' > src/App.tsx
import React, { useState } from 'react';
import {
  ShieldAlert,
  FileEdit,
  ClipboardCheck,
  History,
  HardDrive,
} from 'lucide-react';
import { TelaSelecaoAltoRisco } from './ui/components/TelaSelecaoAltoRisco';
import { FormularioAPR } from './ui/components/FormularioAPR';
import { PainelDiagnostico } from './ui/components/PainelDiagnostico';
import { HistoricoAPR } from './ui/components/HistoricoAPR';
import { APRFormData, aprFormSchema } from './core/rules/schemaZod';
import { auditarAPR } from './core/rules/altoRiscoCatalog';
import { db, APRRegistro } from './core/database/db';

export const App: React.FC = () => {
  const [tela, setTela] = useState<
    'inicio' | 'formulario' | 'diagnostico' | 'historico'
  >('inicio');
  const [templateSelecionado, setTemplateSelecionado] =
    useState<Partial<APRFormData> | null>(null);
  const [dadosAtuais, setDadosAtuais] = useState<APRFormData | null>(null);
  const [pendencias, setPendencias] = useState<string[]>([]);
  const [status, setStatus] = useState<
    'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR'
  >('LIBERADO');
  const [gerandoPDF, setGerandoPDF] = useState(false);

  const handleEscolherAtividade = (template: Partial<APRFormData> | null) => {
    setTemplateSelecionado(template);
    setTela('formulario');
  };

  const executarAnalise = async (formData: APRFormData) => {
    const listaErros: string[] = [];

    formData.etapas.forEach((etapa) => {
      if (
        !etapa.responsavel.trim() ||
        etapa.responsavel.trim().toUpperCase() === 'DEFINIR NOME'
      ) {
        listaErros.push(
          `[Crítica] Definir o nome do irmão responsável na Etapa ${etapa.numero}.`
        );
      }
    });

    const textoCompleto = formData.etapas
      .map(
        (e) =>
          `${e.etapaServico} ${e.perigos} ${Object.values(e.controles).join(' ')}`
      )
      .join(' ');

    const resultadoAuditoria = auditarAPR(formData.servico, textoCompleto);

    resultadoAuditoria.pendencias.forEach((p) => {
      listaErros.push(`[${p.nivel}] ${p.mensagem}`);
    });

    const validacao = aprFormSchema.safeParse(formData);
    if (!validacao.success) {
      validacao.error.issues.forEach((issue) => listaErros.push(issue.message));
    }

    let statusCalculado: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR' =
      'LIBERADO';
    if (
      listaErros.some((e) => e.includes('[Crítica]') || e.includes('[CRITICA]'))
    ) {
      statusCalculado = 'NAO_LIBERAR';
    } else if (listaErros.length > 0) {
      statusCalculado = 'LIBERADO_RESSALVAS';
    }

    const registroId = formData.id || crypto.randomUUID();
    const dadosConsolidados: APRFormData = {
      ...formData,
      id: registroId,
      esbocosDC80:
        formData.esbocosDC80.length > 0
          ? formData.esbocosDC80
          : resultadoAuditoria.esbocosRecomendados,
    };

    setDadosAtuais(dadosConsolidados);
    setPendencias(listaErros);
    setStatus(statusCalculado);

    const agora = new Date().toISOString();
    await db.aprs.put({
      ...dadosConsolidados,
      id: registroId,
      dataCriacao: agora,
      dataAtualizacao: agora,
      statusLiberacao: statusCalculado,
      pendencias: listaErros,
    });

    setTela('diagnostico');
  };

  const handleAbrirHistorico = (registro: APRRegistro) => {
    setTemplateSelecionado(registro);
    setDadosAtuais(registro);
    setPendencias(registro.pendencias);
    setStatus(registro.statusLiberacao);
    setTela('formulario');
  };

  const handleDuplicarHistorico = (registro: APRRegistro) => {
    const dataSugerida = new Date();
    dataSugerida.setDate(dataSugerida.getDate() + 15);

    const copia: Partial<APRFormData> = {
      ...structuredClone(registro),
      id: crypto.randomUUID(),
      dataAtividade: dataSugerida.toISOString().split('T')[0],
      revisadoPor: '',
    };
    setTemplateSelecionado(copia);
    setTela('formulario');
  };

  const handleExportarPDF = async () => {
    if (!dadosAtuais) return;
    setGerandoPDF(true);

    let pdfArrayBuffer: ArrayBuffer | undefined;
    const candidatos = [
      `/templates/${dadosAtuais.formulario}.pdf`,
      `/templates/${dadosAtuais.formulario}_T.pdf`,
      `/templates/${dadosAtuais.formulario}-T.pdf`,
    ];

    for (const urlModelo of candidatos) {
      try {
        const resposta = await fetch(urlModelo, { cache: 'no-store' });
        if (!resposta.ok) continue;
        const buf = await resposta.arrayBuffer();
        const header = new TextDecoder().decode(buf.slice(0, 5));
        if (header === '%PDF-') {
          pdfArrayBuffer = buf;
          break;
        }
      } catch {
        // Tenta o próximo padrão de nome
      }
    }

    if (!pdfArrayBuffer) {
      alert(
        `Aviso: O arquivo oficial ${dadosAtuais.formulario}.pdf não foi encontrado na pasta public/templates/ desta publicação. Será gerado o layout alternativo.`
      );
    }

    const worker = new Worker(
      new URL('./core/services/pdfWorker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.postMessage({
      pdfArrayBuffer,
      formData: dadosAtuais,
      statusLiberacao: status,
      pendencias,
    });

    worker.onmessage = (e) => {
      setGerandoPDF(false);
      if (e.data.success) {
        if (pdfArrayBuffer && e.data.usedOfficialTemplate === false) {
          alert(
            `Aviso: Falha ao preencher o template oficial (${
              e.data.templateError || 'erro interno'
            }). Gerado layout alternativo.`
          );
        }
        const blob = new Blob([e.data.pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `APR_${dadosAtuais.formulario}_${dadosAtuais.predio
          .trim()
          .replace(/\s+/g, '_')}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        alert(`Erro ao gerar PDF: ${e.data.error}`);
      }
      worker.terminate();
    };
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3.5 sticky top-0 z-20 flex justify-between items-center">
        <div>
          <h1 className="font-bold text-base text-white tracking-tight">
            Copiloto TM
          </h1>
          <p className="text-[11px] text-slate-400">
            Análise Preliminar de Risco · DC-82 / DC-85
          </p>
        </div>
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium flex items-center gap-1.5">
          <HardDrive className="w-3 h-3 text-emerald-400" />
          <span>Offline</span>
        </span>
      </header>

      <main className="flex-1 p-4 max-w-2xl mx-auto w-full pb-24">
        {tela === 'inicio' && (
          <TelaSelecaoAltoRisco
            onSelecionarTemplate={handleEscolherAtividade}
          />
        )}

        {tela === 'formulario' && (
          <FormularioAPR
            templateInicial={templateSelecionado}
            onAnalisar={executarAnalise}
          />
        )}

        {tela === 'diagnostico' && dadosAtuais && (
          <PainelDiagnostico
            formData={dadosAtuais}
            statusLiberacao={status}
            pendencias={pendencias}
            gerandoPDF={gerandoPDF}
            onExportarPDF={handleExportarPDF}
          />
        )}

        {tela === 'historico' && (
          <HistoricoAPR
            onAbrirAPR={handleAbrirHistorico}
            onDuplicarAPR={handleDuplicarHistorico}
          />
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-4 p-2 z-20 max-w-2xl mx-auto">
        <button
          onClick={() => setTela('inicio')}
          className={`py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-xl transition-colors ${
            tela === 'inicio'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Alto Risco</span>
        </button>

        <button
          onClick={() => setTela('formulario')}
          className={`py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-xl transition-colors ${
            tela === 'formulario'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <FileEdit className="w-4 h-4" />
          <span>Revisar</span>
        </button>

        <button
          onClick={() => dadosAtuais && setTela('diagnostico')}
          disabled={!dadosAtuais}
          className={`py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-xl transition-colors ${
            tela === 'diagnostico'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-600'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Resultado</span>
        </button>

        <button
          onClick={() => setTela('historico')}
          className={`py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-xl transition-colors ${
            tela === 'historico'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Histórico</span>
        </button>
      </nav>
    </div>
  );
};
EOF

cat << 'EOF' > src/core/services/pdfWorker.ts
import {
  PDFDocument,
  StandardFonts,
  rgb,
  PDFPage,
  PDFFont,
  PDFName,
  PDFDict,
  PDFArray,
  PDFNumber,
} from 'pdf-lib';
import { APRFormData, EtapaAPR } from '../rules/schemaZod';
import { extractSortedTextFields } from './pdfInspector';

export interface PDFWorkerInput {
  pdfArrayBuffer?: ArrayBuffer;
  formData: APRFormData;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
}

interface FieldBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function sanitizeWinAnsi(text: string): string {
  return (text || '')
    .replace(/→/g, '->')
    .replace(/•/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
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

function extractPageWidgetBoxes(pdfDoc: PDFDocument, page: PDFPage): FieldBox[] {
  const boxes: FieldBox[] = [];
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
        boxes.push({
          x: Math.min(x0, x1),
          y: Math.min(y0, y1),
          width,
          height,
        });
      }
    }
  }

  if (boxes.length === 0) {
    const fallbackFields = extractSortedTextFields(pdfDoc);
    for (const f of fallbackFields) {
      boxes.push({ x: f.x, y: f.y, width: f.width, height: f.height });
    }
  }

  return boxes.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 8) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });
}

function wrapTextByWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = sanitizeWinAnsi(text);
  const paragraphs = safe.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function drawSingleLineInBox(
  page: PDFPage,
  box: FieldBox,
  text: string,
  font: PDFFont,
  baseFontSize = 8.5
): void {
  const safe = sanitizeWinAnsi(text).replace(/\s+/g, ' ').trim();
  if (!safe) return;

  const maxWidth = Math.max(10, box.width - 6);
  let fontSize = baseFontSize;

  while (fontSize > 6.0 && font.widthOfTextAtSize(safe, fontSize) > maxWidth) {
    fontSize -= 0.4;
  }

  let output = safe;
  if (font.widthOfTextAtSize(output, fontSize) > maxWidth) {
    while (
      output.length > 3 &&
      font.widthOfTextAtSize(`${output}...`, fontSize) > maxWidth
    ) {
      output = output.slice(0, -1);
    }
    output = `${output}...`;
  }

  const textY = box.y + Math.max(3, (box.height - fontSize) / 2 + 1);
  page.drawText(output, {
    x: box.x + 3,
    y: textY,
    size: fontSize,
    font,
    color: rgb(0.08, 0.1, 0.14),
  });
}

function drawMultiLineInBox(
  page: PDFPage,
  box: FieldBox,
  text: string,
  fontRegular: PDFFont,
  fontBold: PDFFont
): void {
  const safe = sanitizeWinAnsi(text).trim();
  if (!safe) return;

  const maxWidth = Math.max(20, box.width - 6);
  const maxHeight = Math.max(12, box.height - 4);
  const candidateSizes = [6.4, 5.9, 5.4, 5.0];

  let chosenSize = 5.0;
  let chosenLines: string[] = [];

  for (const size of candidateSizes) {
    const lineHeight = size * 1.15;
    const lines = wrapTextByWidth(safe, fontRegular, size, maxWidth);
    if (lines.length * lineHeight <= maxHeight) {
      chosenSize = size;
      chosenLines = lines;
      break;
    }
    if (size === 5.0) {
      chosenSize = size;
      const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
      chosenLines = lines.slice(0, maxLines);
    }
  }

  const lineHeight = chosenSize * 1.15;
  chosenLines.forEach((line, idx) => {
    const y = box.y + box.height - 2.5 - chosenSize - idx * lineHeight;
    if (y < box.y + 1.5) return;

    const isBoldLine =
      line.startsWith('Responsável:') || /^\d+ª Etapa\b/.test(line);

    page.drawText(line, {
      x: box.x + 3,
      y,
      size: chosenSize,
      font: isBoldLine ? fontBold : fontRegular,
      color: rgb(0.08, 0.1, 0.14),
    });
  });
}

async function fillOfficialTemplateBatch(
  pdfDoc: PDFDocument,
  apr: APRFormData,
  stepsBatch: EtapaAPR[],
  isContinuation: boolean
): Promise<number> {
  const page = pdfDoc.getPages()[0];
  const boxes = extractPageWidgetBoxes(pdfDoc, page);

  if (boxes.length < 10) {
    throw new Error('O PDF template não possui caixas de formulário mapeáveis.');
  }

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  page.node.delete(PDFName.of('Annots'));

  const isDC83 = apr.formulario === 'DC-83' || boxes.length >= 26;
  const startDateFormatted = formatDateBR(apr.dataAtividade);
  const prepDateFormatted = formatDateBR(new Date().toISOString().slice(0, 10));

  let cursor = 0;

  if (isDC83) {
    drawSingleLineInBox(
      page,
      boxes[cursor++],
      apr.nomeProjeto || 'Manutenção Salão do Reino',
      fontBold,
      8.8
    );
  }

  drawSingleLineInBox(page, boxes[cursor++], apr.servico, fontBold, 8.8);
  drawSingleLineInBox(page, boxes[cursor++], apr.predio, fontRegular, 8.8);
  drawSingleLineInBox(page, boxes[cursor++], startDateFormatted, fontRegular, 8.8);
  drawSingleLineInBox(
    page,
    boxes[cursor++],
    apr.telefonesEmergencia || 'SAMU 192 | Bombeiros 193 | Polícia 190',
    fontRegular,
    8.3
  );

  const footerCount = isDC83 ? 6 : 4;
  const footerStartIndex = Math.max(cursor, boxes.length - footerCount);

  if (boxes[footerStartIndex]) {
    drawSingleLineInBox(
      page,
      boxes[footerStartIndex],
      apr.encarregado,
      fontBold,
      8.3
    );
  }
  if (boxes[footerStartIndex + 1]) {
    drawSingleLineInBox(
      page,
      boxes[footerStartIndex + 1],
      prepDateFormatted,
      fontRegular,
      8.3
    );
  }
  if (boxes[footerStartIndex + 2]) {
    drawSingleLineInBox(
      page,
      boxes[footerStartIndex + 2],
      apr.revisadoPor || '',
      fontBold,
      8.3
    );
  }
  if (boxes[footerStartIndex + 3]) {
    drawSingleLineInBox(
      page,
      boxes[footerStartIndex + 3],
      apr.revisadoPor ? prepDateFormatted : '',
      fontRegular,
      8.3
    );
  }

  const bodyFieldCount = footerStartIndex - cursor;
  const rowsAvailable = Math.max(1, Math.floor(bodyFieldCount / 3));

  for (let row = 0; row < rowsAvailable; row++) {
    const step = stepsBatch[row];
    if (!step) continue;

    const baseIdx = cursor + row * 3;
    const prefix = isContinuation && row === 0 ? '(continuação) ' : '';
    const stepTitle = `${prefix}${step.numero}ª Etapa - ${step.etapaServico}`;
    const controlsText = formatarControlesHierarquia(step);

    if (boxes[baseIdx]) {
      drawMultiLineInBox(page, boxes[baseIdx], stepTitle, fontRegular, fontBold);
    }
    if (boxes[baseIdx + 1]) {
      drawMultiLineInBox(page, boxes[baseIdx + 1], step.perigos, fontRegular, fontBold);
    }
    if (boxes[baseIdx + 2]) {
      drawMultiLineInBox(page, boxes[baseIdx + 2], controlsText, fontRegular, fontBold);
    }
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
        .map((e) => e.split('-')[0].trim())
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
    const rowsPerPage = await fillOfficialTemplateBatch(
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
      await fillOfficialTemplateBatch(pageDoc, formData, stepsSlice, batchIdx > 0);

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
    try {
      const fallbackBytes = await buildFallbackVectorPdf(
        event.data.formData,
        event.data.statusLiberacao
      );
      self.postMessage({
        success: true,
        pdfBytes: fallbackBytes,
        usedOfficialTemplate: false,
        templateError:
          error instanceof Error ? error.message : String(error),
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
EOF

npm run build && git add public/templates src/App.tsx src/core/services/pdfWorker.ts && git commit -m "Carrega templates oficiais DC-85 e DC-83 sem fallback silencioso" && git push
