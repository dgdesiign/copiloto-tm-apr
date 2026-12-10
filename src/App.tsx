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
  Sun,
  Moon,
  Contrast,
  Share2,
  Menu,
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

type TemaVisual = 'ldc' | 'escuro' | 'contraste';
type FrequenciaLembrete = 'desativado' | 'semanal' | 'mensal';

export const App: React.FC = () => {
  const [tela, setTela] = useState<
    'inicio' | 'formulario' | 'diagnostico' | 'visualizador' | 'historico'
  >('inicio');
  const [mostrarPopUpInicial, setMostrarPopUpInicial] = useState(
    () => localStorage.getItem('copiloto_nao_mostrar_boas_vindas') !== 'true'
  );
  const [menuAcessibilidadeAberto, setMenuAcessibilidadeAberto] =
    useState(false);
  const [naoMostrarNovamente, setNaoMostrarNovamente] = useState(false);
  const [mostrarModalOffline, setMostrarModalOffline] = useState(false);
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [totalSalvasLocal, setTotalSalvasLocal] = useState<number>(0);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Acessibilidade: -3 a +3 apenas nas áreas de leitura (.texto-leitura)
  const [nivelFonte, setNivelFonte] = useState<number>(() => {
    const salvo = Number(localStorage.getItem('copiloto_nivel_fonte') || '0');
    return Math.max(-3, Math.min(3, isNaN(salvo) ? 0 : salvo));
  });

  const [tema, setTema] = useState<TemaVisual>(() => {
    const salvo = localStorage.getItem('copiloto_tema') as TemaVisual;
    return salvo === 'escuro' || salvo === 'contraste' ? salvo : 'ldc';
  });

  const [freqBackup, setFreqBackup] = useState<FrequenciaLembrete>(() => {
    const salvo = localStorage.getItem(
      'copiloto_freq_backup'
    ) as FrequenciaLembrete;
    return salvo === 'semanal' || salvo === 'mensal' ? salvo : 'desativado';
  });

  const [ultimoBackupIso, setUltimoBackupIso] = useState<string>(
    () => localStorage.getItem('copiloto_ultimo_backup') || ''
  );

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
  const [formDataPendentePdf, setFormDataPendentePdf] =
    useState<APRFormData | null>(null);
  const [dadosPendentesStatus, setDadosPendentesStatus] = useState<{
    status: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
    erros: string[];
  } | null>(null);
  const [alertasPreImpressao, setAlertasPreImpressao] = useState<string[]>([]);
  const [alertasComplementares, setAlertasComplementares] = useState<string[]>(
    []
  );

  useEffect(() => {
    localStorage.setItem('copiloto_nivel_fonte', String(nivelFonte));
  }, [nivelFonte]);

  useEffect(() => {
    localStorage.setItem('copiloto_tema', tema);
  }, [tema]);

  useEffect(() => {
    localStorage.setItem('copiloto_freq_backup', freqBackup);
  }, [freqBackup]);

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

  const lembreteBackupVencido = (() => {
    if (freqBackup === 'desativado' || totalSalvasLocal === 0) return false;
    if (!ultimoBackupIso) return true;
    const dias =
      (Date.now() - new Date(ultimoBackupIso).getTime()) /
      (1000 * 60 * 60 * 24);
    return freqBackup === 'semanal' ? dias >= 7 : dias >= 30;
  })();

  const alternarTema = () => {
    setTema((prev) =>
      prev === 'ldc' ? 'escuro' : prev === 'escuro' ? 'contraste' : 'ldc'
    );
  };

  const fecharBoasVindas = () => {
    if (naoMostrarNovamente) {
      localStorage.setItem('copiloto_nao_mostrar_boas_vindas', 'true');
    }
    setMostrarPopUpInicial(false);
  };

  const avaliarDados = (formData: APRFormData) => {
    const resultadoAuditoria = auditarAPRCompleta(formData);
    const listaErros: string[] = resultadoAuditoria.pendencias.map(
      (p) => '[' + p.nivel + '] ' + p.mensagem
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
    if (resultadoAuditoria.pendencias.some((p) => p.nivel === 'CRITICA')) {
      statusCalculado = 'NAO_LIBERAR';
    } else if (resultadoAuditoria.pendencias.length > 0) {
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
        'Não foi possível ler o PDF anexado: ' +
          (err instanceof Error ? err.message : 'arquivo inválido.')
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
      originaisCF: {},
    };
    setTemplateSelecionado(copia);
    setTela('formulario');
  };

  const gerarVisualizacaoPdf = async (
    dadosConsolidados: APRFormData,
    statusCalculado: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR',
    listaErros: string[]
  ) => {
    setGerandoVisualizacao(true);

    let pdfArrayBuffer: ArrayBuffer | undefined;
    const candidatos = [
      '/templates/' + dadosConsolidados.formulario + '.pdf',
      '/templates/' + dadosConsolidados.formulario + '_T.pdf',
      '/templates/' + dadosConsolidados.formulario + '-T.pdf',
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
        // Ignora e usa próximo candidato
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
        alert('Erro ao preparar visualização: ' + e.data.error);
      }
      worker.terminate();
    };
  };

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

    const texto = [
      dadosConsolidados.servico,
      dadosConsolidados.predio,
      ...dadosConsolidados.etapas.flatMap((e) => [
        e.etapaServico,
        e.perigos,
        ...Object.values(e.controles),
      ]),
    ].join(' ');
    const complementares: string[] = [];
    if (/espaco confinado|caixa dagua|reservatorio|cisterna|valas profundas|forro fechado/i.test(texto)) {
      complementares.push('Espaço Confinado — Permissão de Entrada em Espaço Confinado (DC-80-T G4): essencial para controlar atmosfera, vigia externo, ventilação e resgate.');
    }
    if (/solda|corte|esmerilhamento|trabalho a quente/i.test(texto)) {
      complementares.push('Trabalho a Quente — Autorização para Trabalho a Quente e Relatório do Brigadista (DC-80-T G9 e G3): essenciais para controlar ignição, extintores e brigada.');
    }
    if (/altura|spq|telhado|queda/i.test(texto)) {
      complementares.push('Trabalho em Altura com SPQ — Plano de Resgate para Sistema de Proteção contra Quedas (DC-80-T E5): essencial para retirar uma pessoa suspensa com rapidez.');
    }
    if (/cloro|produto quimico|solvente|tinta|thinner|agua sanitaria/i.test(texto)) {
      complementares.push('Produtos Químicos — mantenha a Ficha de Dados de Segurança (FDS) disponível no local (DC-80-T D4): essencial para EPI, exposição e primeiros socorros.');
    }
    setAlertasComplementares(complementares);

    const pre: string[] = [];
    if (/altura|telhado|spq/i.test(texto) && !/(ancoragem|linha de vida|guarda-corpo)/i.test(texto)) {
      pre.push('Altura acima de 1,80 m: definir linha de vida/ancoragem ou plano de resgate.');
    }
    if (/espaco confinado|reservatorio|caixa dagua|cisterna/i.test(texto) && !/vigia externo/i.test(texto)) {
      pre.push('Espaço confinado: indicar vigia externo permanente e plano de resgate.');
    }
    if (/sol|calor|telhado|externo/i.test(texto) && !/(pausa|hidratacao|agua potavel|protetor solar)/i.test(texto)) {
      pre.push('Exposição ao calor ou sol: incluir pausas de hidratação e protetor solar.');
    }
    dadosConsolidados.etapas.forEach((etapa, index) => {
      if (!etapa.responsavel?.trim() || /definir nome/i.test(etapa.responsavel)) {
        pre.push(`Etapa ${index + 1}: definir responsável nominal.`);
      }
    });

    if (pre.length > 0) {
      setAlertasPreImpressao(pre);
      setFormDataPendentePdf(dadosConsolidados);
      setDadosPendentesStatus({ status: statusCalculado, erros: listaErros });
    } else {
      await gerarVisualizacaoPdf(dadosConsolidados, statusCalculado, listaErros);
    }
  };

  const registrarDataBackup = () => {
    const agora = new Date().toISOString();
    localStorage.setItem('copiloto_ultimo_backup', agora);
    setUltimoBackupIso(agora);
  };

  const handleExportarBackupJSON = async () => {
    const registros = await db.aprs.toArray();
    const conteudo = JSON.stringify(registros, null, 2);
    const blob = new Blob([conteudo], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      'backup_copiloto_tm_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    registrarDataBackup();
  };

  const handleEnviarBackupGoogleDrive = async () => {
    const registros = await db.aprs.toArray();
    const nome =
      'backup_copiloto_tm_' + new Date().toISOString().slice(0, 10) + '.json';
    const arquivo = new File([JSON.stringify(registros, null, 2)], nome, {
      type: 'application/json',
    });

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [arquivo] })
    ) {
      try {
        await navigator.share({
          title: 'Backup Copiloto TM',
          text: 'Cópia de segurança das APRs do Copiloto TM',
          files: [arquivo],
        });
        registrarDataBackup();
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    await handleExportarBackupJSON();
    alert(
      'Arquivo baixado. No celular, use a opção Compartilhar para enviar direto ao Google Drive.'
    );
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
      alert(lista.length + ' APR(s) restaurada(s) com sucesso!');
    } catch (err) {
      alert(
        'Não foi possível restaurar o backup: ' +
          (err instanceof Error ? err.message : 'arquivo inválido.')
      );
    } finally {
      e.target.value = '';
    }
  };

  const fontSizeLeituraPx = 13 + nivelFonte * 1.5;

  const variaveisTema: Record<TemaVisual, React.CSSProperties> = {
    ldc: {
      '--bg-app': '#F1F5F9',
      '--bg-card': '#FFFFFF',
      '--bg-subtle': '#F8FAFC',
      '--border-color': '#CBD5E1',
      '--text-primary': '#0F172A',
      '--brand-primary': '#2B547E',
    } as React.CSSProperties,
    escuro: {
      '--bg-app': '#020617',
      '--bg-card': '#0F172A',
      '--bg-subtle': '#1E293B',
      '--border-color': '#334155',
      '--text-primary': '#F1F5F9',
      '--brand-primary': '#0284C7',
    } as React.CSSProperties,
    contraste: {
      '--bg-app': '#FFFFFF',
      '--bg-card': '#FFFFFF',
      '--bg-subtle': '#F1F5F9',
      '--border-color': '#000000',
      '--text-primary': '#000000',
      '--brand-primary': '#1E3A8A',
    } as React.CSSProperties,
  };

  return (
    <div
      className="min-h-screen flex flex-col font-sans transition-colors"
      style={{
        ...variaveisTema[tema],
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
      }}
    >
      <style>{
        '.texto-leitura { font-size: ' +
        fontSizeLeituraPx +
        'px !important; line-height: 1.5 !important; }'
      }</style>

      {/* Cabeçalho Institucional Estilo LDC Brasil */}
      <header
        className="px-3.5 py-3 sticky top-0 z-30 flex justify-between items-center gap-2 text-white shadow-md"
        style={{ backgroundColor: 'var(--brand-primary)' }}
      >
        <div className="min-w-0">
          <h1 className="font-bold text-base tracking-tight truncate">
            Copiloto TM
          </h1>
          <p className="text-[11px] opacity-85 truncate">
            APR · DC-82 / DC-85
          </p>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuAcessibilidadeAberto((aberto) => !aberto)}
            className="p-2 rounded-lg bg-white/15 hover:bg-white/25"
            aria-label="Opções de visualização e backup"
            aria-expanded={menuAcessibilidadeAberto}
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>

          {menuAcessibilidadeAberto && (
            <div
              className="absolute right-0 top-12 w-72 rounded-2xl border p-3 shadow-2xl space-y-3 text-left"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="space-y-2 border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-xs font-bold">Tamanho da fonte</p>
                <div className="grid grid-cols-3 gap-2 items-center">
                  <button type="button" onClick={() => setNivelFonte((n) => Math.max(-3, n - 1))} disabled={nivelFonte <= -3} className="py-2 rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>-A</button>
                  <span className="text-center text-xs font-bold">{100 + nivelFonte * 10}%</span>
                  <button type="button" onClick={() => setNivelFonte((n) => Math.min(3, n + 1))} disabled={nivelFonte >= 3} className="py-2 rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>+A</button>
                </div>
                <button type="button" onClick={() => setNivelFonte(0)} className="w-full py-2 rounded-lg border text-xs" style={{ borderColor: 'var(--border-color)' }}>Restaurar padrão</button>
              </div>

              <div className="space-y-2 border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-xs font-bold">Tema</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {([
                    ['ldc', 'Tradicional (Organização)'],
                    ['escuro', 'Escuro'],
                    ['contraste', 'Alto Contraste'],
                  ] as [TemaVisual, string][]).map(([valor, label]) => (
                    <button key={valor} type="button" onClick={() => setTema(valor)} className="py-2 px-2 rounded-lg border text-xs text-left font-semibold" style={{ borderColor: valor === tema ? 'var(--brand-primary)' : 'var(--border-color)', backgroundColor: valor === tema ? 'var(--bg-subtle)' : 'transparent' }}>{label}</button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold">Backup</p>
                <button type="button" onClick={handleExportarBackupJSON} className="w-full py-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2" style={{ borderColor: 'var(--border-color)' }}><Download className="w-3.5 h-3.5" />Exportar backup (JSON)</button>
                <button type="button" onClick={() => { setMenuAcessibilidadeAberto(false); setMostrarModalOffline(true); }} className="w-full py-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2" style={{ borderColor: 'var(--border-color)' }}><Upload className="w-3.5 h-3.5" />Importar backup</button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Banner de Lembrete Periódico de Backup */}
      {lembreteBackupVencido && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between gap-2">
          <span>
            Lembrete de backup ({freqBackup}): salve uma cópia das suas APRs.
          </span>
          <button
            type="button"
            onClick={() => setMostrarModalOffline(true)}
            className="underline shrink-0"
          >
            Fazer agora
          </button>
        </div>
      )}

      {/* Modal Offline & Backup / Google Drive */}
      {mostrarModalOffline && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setMostrarModalOffline(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between gap-3 border-b pb-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center gap-2.5">
                {online ? (
                  <Wifi className="w-5 h-5 text-emerald-600" />
                ) : (
                  <WifiOff className="w-5 h-5 text-amber-500" />
                )}
                <div>
                  <h3 className="text-sm font-bold">
                    Armazenamento Offline & Backup
                  </h3>
                  <p className="text-[11px] opacity-75">
                    {online
                      ? 'Online · Gravação local automática ativa'
                      : 'Sem internet · Funcionamento 100% offline ativo'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalOffline(false)}
                className="p-2 rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="border rounded-2xl p-3.5 texto-leitura space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
              }}
            >
              <p>
                • <strong>APRs salvas automaticamente:</strong>{' '}
                {totalSalvasLocal} registro(s)
              </p>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Lembrete periódico de backup:
                </label>
                <select
                  value={freqBackup}
                  onChange={(e) =>
                    setFreqBackup(e.target.value as FrequenciaLembrete)
                  }
                  className="w-full rounded-xl p-2 text-xs font-semibold border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="desativado">Desativado</option>
                  <option value="semanal">1 vez por semana</option>
                  <option value="mensal">1 vez por mês</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleEnviarBackupGoogleDrive}
                className="w-full py-3 px-3 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Share2 className="w-4 h-4" />
                <span>Enviar Backup para Google Drive / Compartilhar</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportarBackupJSON}
                  className="py-3 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar (.json)</span>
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
                  className="py-3 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <Upload className="w-4 h-4" />
                  <span>Restaurar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {alertasComplementares.length > 0 && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <h3 className="text-base font-bold">Formulários complementares obrigatórios</h3>
            <ul className="space-y-2 texto-leitura">
              {alertasComplementares.map((item) => (
                <li key={item} className="border-l-4 border-amber-500 pl-3">{item}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setAlertasComplementares([])}
              className="w-full py-3 rounded-2xl text-white font-bold text-sm"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Entendi, continuar com a APR
            </button>
          </div>
        </div>
      )}

      {alertasPreImpressao.length > 0 && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <h3 className="text-base font-bold">Pontos de atenção antes da impressão</h3>
            <ul className="space-y-2 texto-leitura list-disc pl-5">
              {alertasPreImpressao.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAlertasPreImpressao([]);
                  setFormDataPendentePdf(null);
                  setDadosPendentesStatus(null);
                }}
                className="py-3 rounded-xl border font-bold text-xs"
                style={{ borderColor: 'var(--border-color)' }}
              >
                Revisar APR
              </button>
              <button
                type="button"
                onClick={async () => {
                  const dados = formDataPendentePdf;
                  const pendente = dadosPendentesStatus;
                  setAlertasPreImpressao([]);
                  setFormDataPendentePdf(null);
                  setDadosPendentesStatus(null);
                  if (dados && pendente) {
                    await gerarVisualizacaoPdf(dados, pendente.status, pendente.erros);
                  }
                }}
                className="py-3 rounded-xl text-white font-bold text-xs"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Exportar mesmo assim
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarPopUpInicial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={fecharBoasVindas}
        >
          <div
            className="w-full max-w-md rounded-3xl border p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between gap-3 border-b pb-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="p-2.5 rounded-2xl text-white shrink-0"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    Copiloto TM · LDC Brasil
                  </span>
                  <h2 className="text-base font-bold">
                    Planejamento e Revisão de APR
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={fecharBoasVindas}
                className="p-2 rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 texto-leitura leading-relaxed">
              <p>
                • <strong>Prazo recomendado:</strong> Revise e envie a APR com
                pelo menos <strong>15 dias de antecedência</strong>.
              </p>
              <p>
                • <strong>Fluxo em camadas:</strong> Importe o PDF da Comissão,
                aplique as melhorias automáticas, revise cada camada e confira
                o Visualizador antes de baixar.
              </p>
              <p>
                • <strong>Leitura confortável:</strong> Use <strong>-A</strong> e{' '}
                <strong>+A</strong> no topo para ajustar o tamanho das letras
                de leitura.
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={naoMostrarNovamente}
                onChange={(e) => setNaoMostrarNovamente(e.target.checked)}
                className="rounded"
              />
              <span>Não mostrar novamente</span>
            </label>

            <button
              type="button"
              onClick={fecharBoasVindas}
              className="w-full py-3.5 rounded-2xl text-white font-bold text-sm"
              style={{ backgroundColor: 'var(--brand-primary)' }}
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

      {/* Navegação Inferior Fixa */}
      <nav
        className="fixed bottom-0 left-0 right-0 border-t px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 shadow-lg"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setTela('inicio')}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'inicio' ? 'text-white shadow-sm' : 'opacity-70')
            }
            style={
              tela === 'inicio'
                ? { backgroundColor: 'var(--brand-primary)' }
                : undefined
            }
          >
            <ShieldAlert className="w-5 h-5" />
            <span>Alto Risco</span>
          </button>

          <button
            type="button"
            onClick={() => dadosAtuais && setTela('diagnostico')}
            disabled={!dadosAtuais}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'diagnostico'
                ? 'text-white shadow-sm'
                : dadosAtuais
                ? 'opacity-70'
                : 'opacity-30 cursor-not-allowed')
            }
            style={
              tela === 'diagnostico'
                ? { backgroundColor: 'var(--brand-primary)' }
                : undefined
            }
          >
            <ClipboardCheck className="w-5 h-5" />
            <span>Retorno APR</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('formulario')}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'formulario' || tela === 'visualizador'
                ? 'text-white shadow-sm'
                : 'opacity-70')
            }
            style={
              tela === 'formulario' || tela === 'visualizador'
                ? { backgroundColor: 'var(--brand-primary)' }
                : undefined
            }
          >
            <FileEdit className="w-5 h-5" />
            <span>Revisão</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('historico')}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'historico' ? 'text-white shadow-sm' : 'opacity-70')
            }
            style={
              tela === 'historico'
                ? { backgroundColor: 'var(--brand-primary)' }
                : undefined
            }
          >
            <History className="w-5 h-5" />
            <span>Histórico</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
