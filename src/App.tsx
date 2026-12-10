import React, { useState } from 'react';
import {
  ShieldAlert,
  FileEdit,
  ClipboardCheck,
  History,
  HardDrive,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TelaSelecaoAltoRisco } from './ui/components/TelaSelecaoAltoRisco';
import { FormularioAPR } from './ui/components/FormularioAPR';
import { PainelDiagnostico } from './ui/components/PainelDiagnostico';
import { HistoricoAPR } from './ui/components/HistoricoAPR';
import { APRFormData, aprFormSchema } from './core/rules/schemaZod';
import { auditarAPRCompleta } from './core/rules/altoRiscoCatalog';
import { importarAPRDePDF } from './core/services/pdfImporter';
import { db, APRRegistro } from './core/database/db';

export const App: React.FC = () => {
  const [tela, setTela] = useState<
    'inicio' | 'formulario' | 'diagnostico' | 'historico'
  >('inicio');
  const [mostrarPopUpInicial, setMostrarPopUpInicial] = useState(true);
  const [templateSelecionado, setTemplateSelecionado] =
    useState<Partial<APRFormData> | null>(null);
  const [dadosAtuais, setDadosAtuais] = useState<APRFormData | null>(null);
  const [pendencias, setPendencias] = useState<string[]>([]);
  const [pontosPositivos, setPontosPositivos] = useState<string[]>([]);
  const [avisoImportacaoCF, setAvisoImportacaoCF] = useState<
    string | undefined
  >(undefined);
  const [status, setStatus] = useState<
    'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR'
  >('LIBERADO');
  const [gerandoPDF, setGerandoPDF] = useState(false);

  const avaliarDados = (formData: APRFormData) => {
    const resultadoAuditoria = auditarAPRCompleta(formData);
    const listaErros: string[] = resultadoAuditoria.pendencias.map(
      (p) => `[${p.nivel}] ${p.mensagem}`
    );

    const validacao = aprFormSchema.safeParse(formData);
    if (!validacao.success) {
      validacao.error.issues.forEach((issue) => {
        if (!listaErros.some((e) => e.includes(issue.message))) {
          listaErros.push(issue.message);
        }
      });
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
      esbocosDC80: Array.from(
        new Set([
          ...formData.esbocosDC80,
          ...resultadoAuditoria.esbocosRecomendados,
        ])
      ),
    };

    return {
      dadosConsolidados,
      listaErros,
      pontosPositivos: resultadoAuditoria.pontosPositivos,
      statusCalculado,
    };
  };

  const handleEscolherAtividade = (template: Partial<APRFormData> | null) => {
    setAvisoImportacaoCF(undefined);
    setTemplateSelecionado(template);
    setTela('formulario');
  };

  const handleImportarArquivoCF = async (file: File) => {
    try {
      const { formData, avisoLeitura } = await importarAPRDePDF(file);
      const completo: APRFormData = {
        id: formData.id || crypto.randomUUID(),
        formulario: formData.formulario || 'DC-85',
        nomeProjeto: formData.nomeProjeto,
        predio: formData.predio || '',
        servico: formData.servico || '',
        dataAtividade:
          formData.dataAtividade || new Date().toISOString().split('T')[0],
        telefonesEmergencia:
          formData.telefonesEmergencia ||
          'SAMU 192 | Bombeiros 193 | Polícia 190',
        encarregado: formData.encarregado || '',
        revisadoPor: formData.revisadoPor || '',
        equipeQtd: formData.equipeQtd || 2,
        etapas: formData.etapas || [],
        criteriosParada: formData.criteriosParada || [
          'Chuva, vento forte, raios ou superfície escorregadia.',
          'Falta de EPI ou ausência do responsável no local.',
        ],
        esbocosDC80: formData.esbocosDC80 || [
          'A2 — Seu local de trabalho é seguro?',
        ],
        origemArquivoCF: file.name,
      };

      const {
        dadosConsolidados,
        listaErros,
        pontosPositivos: okList,
        statusCalculado,
      } = avaliarDados(completo);

      setDadosAtuais(dadosConsolidados);
      setTemplateSelecionado(dadosConsolidados);
      setPendencias(listaErros);
      setPontosPositivos(okList);
      setStatus(statusCalculado);
      setAvisoImportacaoCF(avisoLeitura);
      setTela('formulario');
    } catch (err) {
      alert(
        `Não foi possível ler o PDF anexado: ${
          err instanceof Error ? err.message : 'arquivo inválido.'
        }`
      );
    }
  };

  const executarAnalise = async (formData: APRFormData) => {
    const {
      dadosConsolidados,
      listaErros,
      pontosPositivos: okList,
      statusCalculado,
    } = avaliarDados(formData);

    setDadosAtuais(dadosConsolidados);
    setPendencias(listaErros);
    setPontosPositivos(okList);
    setStatus(statusCalculado);

    const agora = new Date().toISOString();
    await db.aprs.put({
      ...dadosConsolidados,
      id: dadosConsolidados.id!,
      dataCriacao: agora,
      dataAtualizacao: agora,
      statusLiberacao: statusCalculado,
      pendencias: listaErros,
    });

    setTela('diagnostico');
  };

  const handleAbrirHistorico = (registro: APRRegistro) => {
    setAvisoImportacaoCF(undefined);
    const {
      dadosConsolidados,
      listaErros,
      pontosPositivos: okList,
      statusCalculado,
    } = avaliarDados(registro);
    setTemplateSelecionado(dadosConsolidados);
    setDadosAtuais(dadosConsolidados);
    setPendencias(listaErros);
    setPontosPositivos(okList);
    setStatus(statusCalculado);
    setTela('formulario');
  };

  const handleDuplicarHistorico = (registro: APRRegistro) => {
    setAvisoImportacaoCF(undefined);
    const dataSugerida = new Date();
    dataSugerida.setDate(dataSugerida.getDate() + 15);

    const copia: Partial<APRFormData> = {
      ...structuredClone(registro),
      id: crypto.randomUUID(),
      dataAtividade: dataSugerida.toISOString().split('T')[0],
      revisadoPor: '',
      origemArquivoCF: undefined,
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
        // Tenta próximo padrão
      }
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
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 font-medium flex items-center gap-1.5">
          <HardDrive className="w-3 h-3 text-emerald-400" />
          <span>Offline</span>
        </span>
      </header>

      {mostrarPopUpInicial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setMostrarPopUpInicial(false)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Copiloto TM · DC-82 / DC-85
                  </span>
                  <h2 className="text-base font-bold text-white">
                    Planejamento e Revisão de APR
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarPopUpInicial(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors"
                aria-label="Fechar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p>
                • <strong className="text-white">Prazo recomendado:</strong>{' '}
                Revise e envie a APR com pelo menos{' '}
                <strong className="text-sky-300">15 dias de antecedência</strong>.
              </p>
              <p>
                • <strong className="text-white">APR da Comissão (CF):</strong>{' '}
                Você pode anexar diretamente o PDF (DC-85 ou DC-83) enviado pelos
                irmãos para auditar, corrigir e gerar o feedback de melhorias.
              </p>
              <p>
                • <strong className="text-white">Modelos prontos:</strong>{' '}
                Toque em uma atividade de alto risco para carregar etapas,
                controles e esboços do DC-80 pré-preenchidos.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMostrarPopUpInicial(false)}
              className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition-all active:scale-[0.99]"
            >
              Entendi, continuar
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 p-4 max-w-2xl mx-auto w-full pb-28">
        {tela === 'inicio' && (
          <TelaSelecaoAltoRisco
            onSelecionarTemplate={handleEscolherAtividade}
            onImportarArquivoCF={handleImportarArquivoCF}
          />
        )}

        {tela === 'formulario' && (
          <FormularioAPR
            templateInicial={templateSelecionado}
            pendenciasIniciaisCF={pendencias}
            avisoImportacaoCF={avisoImportacaoCF}
            onVerResultadoCF={
              dadosAtuais ? () => setTela('diagnostico') : undefined
            }
            onAnalisar={executarAnalise}
          />
        )}

        {tela === 'diagnostico' && dadosAtuais && (
          <PainelDiagnostico
            formData={dadosAtuais}
            statusLiberacao={status}
            pendencias={pendencias}
            pontosPositivos={pontosPositivos}
            gerandoPDF={gerandoPDF}
            onEditarAPR={() => {
              setTemplateSelecionado(dadosAtuais);
              setTela('formulario');
            }}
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

      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800/90 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] z-20">
        <div className="max-w-2xl mx-auto grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setTela('inicio')}
            className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-2xl transition-all active:scale-95 ${
              tela === 'inicio'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span>Alto Risco</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('formulario')}
            className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-2xl transition-all active:scale-95 ${
              tela === 'formulario'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <FileEdit className="w-5 h-5" />
            <span>Revisar</span>
          </button>

          <button
            type="button"
            onClick={() => dadosAtuais && setTela('diagnostico')}
            disabled={!dadosAtuais}
            className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-2xl transition-all active:scale-95 ${
              tela === 'diagnostico'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                : dadosAtuais
                ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                : 'text-slate-600/70 border border-transparent cursor-not-allowed'
            }`}
          >
            <ClipboardCheck className="w-5 h-5" />
            <span>Resultado</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('historico')}
            className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-2xl transition-all active:scale-95 ${
              tela === 'historico'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <History className="w-5 h-5" />
            <span>Histórico</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
