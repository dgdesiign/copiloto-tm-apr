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
    try {
      const arquivoModelo = `/templates/${dadosAtuais.formulario}.pdf`;
      const resposta = await fetch(arquivoModelo);
      if (
        resposta.ok &&
        resposta.headers.get('content-type')?.includes('application/pdf')
      ) {
        pdfArrayBuffer = await resposta.arrayBuffer();
      }
    } catch {
      // Usa fallback vetorial limpo quando o template oficial não estiver na pasta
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
