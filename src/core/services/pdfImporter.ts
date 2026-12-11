import {
  PDFDocument,
  PDFPage,
  PDFName,
  PDFDict,
  PDFArray,
  PDFNumber,
  PDFString,
  PDFHexString,
} from 'pdf-lib';
import { APRFormData, EtapaAPR, ControlesHierarquia } from '../rules/schemaZod';
import { identificarFichaTrabalho } from '../rules/altoRiscoCatalog';

interface ExtractedWidget {
  name: string;
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function decodePdfStringObject(obj: unknown): string {
  if (!obj) return '';
  if (obj instanceof PDFHexString) {
    try {
      return obj.decodeText().trim();
    } catch {
      return '';
    }
  }
  if (obj instanceof PDFString) {
    try {
      return obj.decodeText().trim();
    } catch {
      return '';
    }
  }
  return String(obj).replace(/^\(|\)$/g, '').trim();
}

function extractSortedPageWidgets(page: PDFPage): ExtractedWidget[] {
  const result: ExtractedWidget[] = [];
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

    const nameObj = annot.get(PDFName.of('T'));
    const valObj = annot.lookup(PDFName.of('V'));

    result.push({
      name: decodePdfStringObject(nameObj),
      value: decodePdfStringObject(valObj),
      x: Math.min(x0, x1),
      y: Math.min(y0, y1),
      width,
      height,
    });
  }

  return result.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 8) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });
}

function normalizeDateToISO(rawDate: string): string {
  const clean = rawDate.trim();
  const brMatch = clean.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (brMatch) {
    const day = brMatch[1].padStart(2, '0');
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3].length === 2 ? '20' + brMatch[3] : brMatch[3];
    return year + '-' + month + '-' + day;
  }
  const isoMatch = clean.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return isoMatch[1] + '-' + isoMatch[2] + '-' + isoMatch[3];
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 15);
  return fallback.toISOString().split('T')[0];
}

function parseControlsAndResponsavel(rawControls: string): {
  controles: ControlesHierarquia;
  responsavel: string;
} {
  const lines = rawControls
    .replace(/\s*\.\s+(?=(?:Eliminação|Substituição|Engenharia|Administrativo|EPI|Responsável)\s*:)/gi, '\n')
    .replace(/\s*\.\s+(?=(?:Responsável|Resp\.?|EPI)\s*:)/gi, '\n')
    .split(/\r?\n|;\s+(?=(?:Eliminação|Substituição|Engenharia|Administrativo|EPI|Responsável)\s*:)/i)
    .map((l) => l.trim())
    .filter(Boolean);

  const controles: ControlesHierarquia = {};
  let responsavel = '';
  const outros: string[] = [];

  const patterns: Array<[keyof ControlesHierarquia, RegExp]> = [
    ['eliminacao', /^elimina[çc][ãa]o\s*:\s*(.+)$/i],
    ['substituicao', /^substitui[çc][ãa]o\s*:\s*(.+)$/i],
    ['engenharia', /^engenharia\s*:\s*(.+)$/i],
    ['administrativo', /^administrativo\s*:\s*(.+)$/i],
    ['epi', /^epi\s*:\s*(.+)$/i],
  ];
  const respRegex = /^(?:respons[áa]vel|resp\.?)\s*:\s*(.+)$/i;

  for (const line of lines) {
    const mResp = line.match(respRegex);
    if (mResp) {
      responsavel = mResp[1].trim();
      continue;
    }

    let matched = false;
    for (const [key, regex] of patterns) {
      const m = line.match(regex);
      if (m) {
        const val = m[1].trim();
        controles[key] = controles[key] ? controles[key] + '; ' + val : val;
        matched = true;
        break;
      }
    }

    if (!matched) {
      outros.push(line);
    }
  }

  if (outros.length > 0) {
    const joined = outros.join(' ');
    controles.administrativo = controles.administrativo
      ? controles.administrativo + '; ' + joined
      : joined;
  }

  return { controles, responsavel };
}

function mergeControles(
  base: ControlesHierarquia,
  extra: ControlesHierarquia
): ControlesHierarquia {
  const merged: ControlesHierarquia = { ...base };
  (Object.keys(extra) as Array<keyof ControlesHierarquia>).forEach((k) => {
    const val = extra[k]?.trim();
    if (!val) return;
    merged[k] = merged[k]?.trim() ? merged[k]!.trim() + ' ' + val : val;
  });
  return merged;
}

function extractStepAndResp(rawTitle: string): {
  titulo: string;
  respInline: string;
} {
  let texto = rawTitle
    .replace(/^\(continua[çc][ãa]o\)\s*/i, '')
    .replace(/^\d+\s*[ªº°]?\s*(?:etapa)?\s*[-–:.]\s*/i, '')
    .trim();

  let respInline = '';
  const respMatch = texto.match(/(?:respons[áa]vel|resp\.?)\s*:\s*([^(\n]+).*$/i);
  if (respMatch) {
    respInline = respMatch[1].trim();
    texto = texto.replace(respMatch[0], '').trim();
  }

  return { titulo: texto, respInline };
}

export async function importarAPRDePDF(
  file: File
): Promise<{
  formData: APRFormData;
  camposPreenchidosCount: number;
  avisoLeitura?: string;
}> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  const fileNameUpper = file.name.toUpperCase();
  let formularioDetectado: 'DC-85' | 'DC-83' =
    fileNameUpper.includes('DC-83') || fileNameUpper.includes('DC83')
      ? 'DC-83'
      : 'DC-85';

  let nomeProjeto = '';
  let servico = '';
  let predio = '';
  let dataAtividade = '';
  let telefonesEmergencia = '';
  let encarregado = '';
  let revisadoPor = '';
  const etapasExtraidas: EtapaAPR[] = [];
  let totalCamposComTexto = 0;

  pages.forEach((page, pageIndex) => {
    const boxes = extractSortedPageWidgets(page);
    if (boxes.length < 10) return;

    const isDC83Page =
      boxes.length >= 26 || (boxes[0] && boxes[0].y > 490);
    if (pageIndex === 0 && isDC83Page) {
      formularioDetectado = 'DC-83';
    }

    let cursor = 0;
    if (pageIndex === 0) {
      if (isDC83Page) {
        nomeProjeto = boxes[cursor++]?.value || '';
      }
      servico = boxes[cursor++]?.value || '';
      predio = boxes[cursor++]?.value || '';
      dataAtividade = boxes[cursor++]?.value || '';
      telefonesEmergencia = boxes[cursor++]?.value || '';
    } else {
      cursor = isDC83Page ? 5 : 4;
    }

    const footerCount = isDC83Page ? 6 : 4;
    const footerStart = Math.max(cursor, boxes.length - footerCount);

    if (pageIndex === 0) {
      encarregado = boxes[footerStart]?.value || '';
      revisadoPor = boxes[footerStart + 2]?.value || '';
    }

    totalCamposComTexto += boxes.filter((b) => b.value.trim().length > 0).length;

    const bodyCount = footerStart - cursor;
    const rows = Math.max(1, Math.floor(bodyCount / 3));

    for (let r = 0; r < rows; r++) {
      const base = cursor + r * 3;
      const rawStep = boxes[base]?.value || '';
      const rawPerigos = boxes[base + 1]?.value || '';
      const rawControles = boxes[base + 2]?.value || '';

      if (!rawStep && !rawPerigos && !rawControles) continue;

      const { controles, responsavel } = parseControlsAndResponsavel(rawControles);
      const isContinuacao = /^\(?\s*continua[çc][ãa]o\s*\)?$/i.test(
        rawStep.trim()
      );

      if ((isContinuacao || !rawStep.trim()) && etapasExtraidas.length > 0) {
        const anterior = etapasExtraidas[etapasExtraidas.length - 1];
        if (rawPerigos.trim()) {
          anterior.perigos = anterior.perigos
            ? anterior.perigos + ' ' + rawPerigos.trim()
            : rawPerigos.trim();
        }
        anterior.controles = mergeControles(anterior.controles, controles);
        if (responsavel && anterior.responsavel === 'DEFINIR NOME') {
          anterior.responsavel = responsavel;
        }
        continue;
      }

      const { titulo, respInline } = extractStepAndResp(rawStep);
      const controlesFinal =
        Object.keys(controles).length > 0 ? controles : { administrativo: '' };

      etapasExtraidas.push({
        numero: etapasExtraidas.length + 1,
        etapaServico: titulo || rawStep,
        perigos: rawPerigos.trim(),
        controles: controlesFinal,
        responsavel:
          responsavel || respInline || encarregado || 'DEFINIR NOME',
      });
    }
  });

  let avisoLeitura: string | undefined;
  if (totalCamposComTexto === 0) {
    avisoLeitura =
      'O PDF anexado não possui campos editáveis preenchidos. Os campos foram preparados para preenchimento.';
  }

  const formData: APRFormData = {
    id: crypto.randomUUID(),
    formulario: formularioDetectado,
    nomeProjeto: nomeProjeto || undefined,
    servico:
      servico ||
      file.name
        .replace(/\.pdf$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim(),
    predio: predio || '',
    dataAtividade: normalizeDateToISO(dataAtividade),
    telefonesEmergencia:
      telefonesEmergencia || 'SAMU 192 | Bombeiros 193 | Polícia 190',
    encarregado: encarregado || '',
    revisadoPor: revisadoPor || '',
    equipeQtd: 2,
    etapas:
      etapasExtraidas.length > 0
        ? etapasExtraidas
        : [
            {
              numero: 1,
              etapaServico: '',
              perigos: '',
              controles: { administrativo: '', epi: '' },
              responsavel: encarregado || 'DEFINIR NOME',
            },
          ],
    criteriosParada: [
      'Chuva, vento forte, raios ou superfície escorregadia.',
      'Falta de EPI ou ausência do responsável no local.',
    ],
    esbocosDC80: ['A2 — Seu local de trabalho é seguro?'],
    origemArquivoCF: file.name,
  };

  const { fichaPrincipal } = identificarFichaTrabalho(formData);
  if (fichaPrincipal) {
    formData.fichaIdentificadaId = fichaPrincipal.id;
  }

  return {
    formData,
    camposPreenchidosCount: totalCamposComTexto,
    avisoLeitura,
  };
}
