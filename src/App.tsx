import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldAlert,
  FileEdit,
  ClipboardCheck,
  History,
  HardDrive,
  ShieldCheck,
  X,
  Download,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { TelaSelecaoAltoRisco } from './ui/components/TelaSelecaoAltoRisco';
import { FormularioAPR } from './ui/components/FormularioAPR';
import { PainelDiagnostico } from './ui/components/PainelDiagnostico';
import { VisualizadorImpressao } from './ui/components/VisualizadorImpressao';
import { HistoricoAPR } from './ui/components/HistoricoAPR';
import { APRFormData, aprFormSchema } from './core/rules/schemaZod';
import {
  aplicarMelhoriasAutomaticas,
  auditarAPRCompleta,
  ResultadoAuditoriaAPR,
} from './core/rules/altoRiscoCatalog';
import { importarAPRDePDF } from './core/services/pdfImporter';
import { db, APRRegistro } from './core/database/db';

interface DadosVisualizacaoPDF {
  pdfBytes: Uint8Array;
  totalPages: number;
  usedOfficialTemplate: boolean;
  legivelParaImpressao: boolean;
}

export const App: React.FC = () => {
  const [tela, setTela] = useState<
    'inicio' | 'formulario' | 'diagnostico' | 'visualizador' | 'historico'
  >('inicio');
  const [mostrarPopUpInicial, setMostrarPopUpInicial] = useState(true);
  const [mostrarModalOffline, setMostrarModalOffline] = useState(false);
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [totalSalvasLocal, setTotalSalvasLocal] = useState<number>(0);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [templateSelecionado, setTemplateSelecionado] =
    useState<Partial<APRFormData> | null>(null);
  const [dadosAtuais, setDadosAtuais] = useState<APRFormData | null>(null);
  const [auditoriaAtual, setAuditoriaAtual] =
    useState<ResultadoAuditoriaAPR | null>(null);
  const [pendencias, setPendencias] = useState<string[]>([]);
  const [alteracoesAplicadas, setAlteracoesAplicadas] = useState(false);
  const [status, setStatus] = useState<
    'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR'
  >('LIBERADO');
  const [gerandoVisualizacao, setGerandoVisualizacao] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<DadosVisualizacaoPDF | null>(
    null
  );

  useEffect(() => {
    const atualizarRede = () => setOnline(navigator.onLine);
    window.addEventListener('online', atualizarRede);
    window.addEventListener('offline', atualizarRede);
    return () => {
      window.removeEventListener('online', atualizarRede);
      window.removeEventListener('offline', atualizarRede);
    };
  }, []);

  const atualizarContagemLocal = async () => {
    const qtd = await db.aprs.count();
    setTotalSalvasLocal(qtd);
  };

  useEffect(() => {
    atualizarContagemLocal();
  }, [tela, mostrarModalOffline]);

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
      fichaIdentificadaId: resultadoAuditoria.fichaPrincipalId,
      esbocosDC80: Array.from(
        new Set([
          ...formData.esbocosDC80,
          ...resultadoAuditoria.esbocosRecomendados,
        ])
      ),
    };

    return {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    };
  };

  const salvarNoBancoLocal = async (
    dados: APRFormData,
    statusCalc: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR',
    erros: string[]
  ) => {
    const agora = new Date().toISOString();
    await db.aprs.put({
      ...dados,
      id: dados.id!,
      dataCriacao: agora,
      dataAtualizacao: agora,
      statusLiberacao: statusCalc,
      pendencias: erros,
    });
    await atualizarContagemLocal();
  };

  const handleEscolherAtividade = (template: Partial<APRFormData> | null) => {
    setAlteracoesAplicadas(false);
    setTemplateSelecionado(template);
    setTela('formulario');
  };

  // Botão "Analisar APR enviada pela CF" -> vai direto para Página de Retorno da APR
  const handleImportarArquivoCF = async (file: File) => {
    try {
      const { formData } = await importarAPRDePDF(file);
      const {
        dadosConsolidados,
        resultadoAuditoria,
        listaErros,
        statusCalculado,
      } = avaliarDados(formData);

      setDadosAtuais(dadosConsolidados);
      setTemplateSelecionado(dadosConsolidados);
      setAuditoriaAtual(resultadoAuditoria);
      setPendencias(listaErros);
      setStatus(statusCalculado);
      setAlteracoesAplicadas(false);

      await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);
      setTela('diagnostico');
    } catch (err) {
      alert(
        `Não foi possível ler o PDF anexado: ${
          err instanceof Error ? err.message : 'arquivo inválido.'
        }`
      );
    }
  };

  const handleTrocarFichaNaAnalise = async (fichaId: string) => {
    if (!dadosAtuais) return;
    const atualizado: APRFormData = {
      ...dadosAtuais,
      fichaIdentificadaId: fichaId,
    };
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(atualizado);

    setDadosAtuais(dadosConsolidados);
    setTemplateSelecionado(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);
    await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);
  };

  // Botão "Aplicar Alterações" -> transfere melhorias para a APR e abre Revisão Manual
  const handleAplicarAlteracoes = async () => {
    if (!dadosAtuais || !auditoriaAtual) return;
    const aprCorrigida = aplicarMelhoriasAutomaticas(
      dadosAtuais,
      auditoriaAtual
    );
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(aprCorrigida);

    setDadosAtuais(dadosConsolidados);
    setTemplateSelecionado(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);
    setAlteracoesAplicadas(true);

    await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);
    setTela('formulario');
  };

  const executarAnalise = async (formData: APRFormData) => {
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(formData);

    setDadosAtuais(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);

    await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);
    setTela('diagnostico');
  };

  const handleAbrirHistorico = (registro: APRRegistro) => {
    setAlteracoesAplicadas(false);
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(registro);
    setTemplateSelecionado(dadosConsolidados);
    setDadosAtuais(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);
    setTela('diagnostico');
  };

  const handleDuplicarHistorico = (registro: APRRegistro) => {
    setAlteracoesAplicadas(false);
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

  // Gera PDF em memória e abre o Visualizador de Impressão sem baixar arquivo no dispositivo
  const handleVisualizarImpressao = async (formDataRevisado: APRFormData) => {
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(formDataRevisado);

    setDadosAtuais(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);
    await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);

    setGerandoVisualizacao(true);

    let pdfArrayBuffer: ArrayBuffer | undefined;
    const candidatos = [
      `/templates/${dadosConsolidados.formulario}.pdf`,
      `/templates/${dadosConsolidados.formulario}_T.pdf`,
      `/templates/${dadosConsolidados.formulario}-T.pdf`,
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
      formData: dadosConsolidados,
      statusLiberacao: statusCalculado,
      pendencias: listaErros,
    });

    worker.onmessage = (e) => {
      setGerandoVisualizacao(false);
      if (e.data.success) {
        setPdfPreview({
          pdfBytes: e.data.pdfBytes,
          totalPages: e.data.totalPages || 1,
          usedOfficialTemplate: Boolean(e.data.usedOfficialTemplate),
          legivelParaImpressao: e.data.legivelParaImpressao !== false,
        });
        setTela('visualizador');
      } else {
        alert(`Erro ao preparar visualização: ${e.data.error}`);
      }
      worker.terminate();
    };
  };

  const handleExportarBackupJSON = async () => {
    const registros = await db.aprs.toArray();
    const conteudo = JSON.stringify(registros, null, 2);
    const blob = new Blob([conteudo], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_copiloto_tm_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestaurarBackupJSON = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const texto = await file.text();
      const lista = JSON.parse(texto) as APRRegistro[];
      if (!Array.isArray(lista)) {
        throw new Error('Formato de backup inválido.');
      }
      await db.aprs.bulkPut(lista);
      await atualizarContagemLocal();
      alert(`${lista.length} APR(s) restaurada(s) com sucesso!`);
    } catch (err) {
      alert(
        `Não foi possível restaurar o backup: ${
          err instanceof Error ? err.message : 'arquivo inválido.'
        }`
      );
    } finally {
      e.target.value = '';
    }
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

        <button
          type="button"
          onClick={() => setMostrarModalOffline(true)}
          className="text-[11px] px-2.5 py-1.5 rounded-full bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium flex items-center gap-1.5 transition-colors"
          title="Armazenamento local e backup offline"
        >
          <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          <span>{online ? 'Local · Online' : 'Offline'}</span>
        </button>
      </header>

      {/* Modal de Status Offline e Backup Local */}
      {mostrarModalOffline && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setMostrarModalOffline(false)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                {online ? (
                  <Wifi className="w-5 h-5 text-emerald-400" />
                ) : (
                  <WifiOff className="w-5 h-5 text-amber-400" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Armazenamento Offline & Backup
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {online
                      ? 'Conectado · Funcionamento 100% offline ativo'
                      : 'Sem internet · Modo offline ativo'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalOffline(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 text-xs text-slate-300 space-y-1.5">
              <p>
                • <strong className="text-white">APRs salvas no aparelho:</strong>{' '}
                {totalSalvasLocal} registro(s)
              </p>
              <p className="text-slate-400 leading-relaxed">
                Todas as análises ficam gravadas apenas neste navegador. Use o
                backup abaixo se quiser transferir seu histórico para outro
                dispositivo.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportarBackupJSON}
                className="py-3 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Exportar Backup</span>
              </button>

              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestaurarBackupJSON}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Restaurar Backup</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Inicial */}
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
                • <strong className="text-white">Análise de APR (CF):</strong>{' '}
                Anexe o PDF da Comissão para abrir o Retorno completo, aplicar
                as melhorias automaticamente e revisar antes de imprimir ou
                compartilhar.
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

        {tela === 'diagnostico' && dadosAtuais && auditoriaAtual && (
          <PainelDiagnostico
            formData={dadosAtuais}
            auditoria={auditoriaAtual}
            statusLiberacao={status}
            pendencias={pendencias}
            onAplicarAlteracoes={handleAplicarAlteracoes}
            onRevisaoManualSemAlterar={() => {
              setAlteracoesAplicadas(false);
              setTemplateSelecionado(dadosAtuais);
              setTela('formulario');
            }}
            onTrocarFicha={handleTrocarFichaNaAnalise}
          />
        )}

        {tela === 'formulario' && (
          <FormularioAPR
            templateInicial={templateSelecionado}
            alteracoesAplicadas={alteracoesAplicadas}
            gerandoVisualizacao={gerandoVisualizacao}
            onAnalisar={executarAnalise}
            onVisualizarImpressao={handleVisualizarImpressao}
          />
        )}

        {tela === 'visualizador' && dadosAtuais && pdfPreview && (
          <VisualizadorImpressao
            formData={dadosAtuais}
            pdfBytes={pdfPreview.pdfBytes}
            totalPages={pdfPreview.totalPages}
            usedOfficialTemplate={pdfPreview.usedOfficialTemplate}
            legivelParaImpressao={pdfPreview.legivelParaImpressao}
            onVoltarRevisao={() => {
              setTemplateSelecionado(dadosAtuais);
              setTela('formulario');
            }}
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
            <span>Retorno APR</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('formulario')}
            className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold rounded-2xl transition-all active:scale-95 ${
              tela === 'formulario' || tela === 'visualizador'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <FileEdit className="w-5 h-5" />
            <span>Revisão</span>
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
