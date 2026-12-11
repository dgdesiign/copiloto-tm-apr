import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldAlert,
  FileEdit,
  Eye,
  History,
  HardDrive,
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
  HelpCircle,
} from 'lucide-react';
import { TelaSelecaoAltoRisco } from './ui/components/TelaSelecaoAltoRisco';
import { FormularioAPR } from './ui/components/FormularioAPR';
import { PainelDiagnostico } from './ui/components/PainelDiagnostico';
import { VisualizadorImpressao } from './ui/components/VisualizadorImpressao';
import { HistoricoAPR } from './ui/components/HistoricoAPR';
import { ModalAjuda } from './ui/components/ModalAjuda';
import { APRFormData, aprFormSchema } from './core/rules/schemaZod';
import {
  aplicarMelhoriasAutomaticas,
  auditarAPRCompleta,
  ResultadoAuditoriaAPR,
} from './core/rules/altoRiscoCatalog';
import { importarAPRDePDF } from './core/services/pdfImporter';
import {
  carregarRascunhoAPR,
  limparRascunhoAPR,
  salvarRascunhoAPR,
} from './core/services/aprDraft';
import { db, APRRegistro } from './core/database/db';

interface DadosVisualizacaoPDF {
  pdfBytes: Uint8Array;
  totalPages: number;
  usedOfficialTemplate: boolean;
  legivelParaImpressao: boolean;
}

type TemaVisual = 'ldc' | 'escuro' | 'contraste';
type FrequenciaLembrete = 'desativado' | 'semanal' | 'mensal';

function converterAPRImportada(valor: unknown): APRFormData {
  const candidato = Array.isArray(valor)
    ? valor.find((item) => item && typeof item === 'object')
    : valor;
  if (!candidato || typeof candidato !== 'object') {
    throw new Error('O conteúdo não contém uma APR válida.');
  }

  const registro = candidato as Record<string, unknown>;
  const formData = {
    ...registro,
    servico:
      registro.servico ?? registro.descricaoServico ?? registro.servicoDescricao,
    predio: registro.predio ?? registro.localServico ?? registro.local,
    dataAtividade:
      registro.dataAtividade ?? registro.dataInicio ?? registro.data,
    telefonesEmergencia:
      registro.telefonesEmergencia ?? registro.emergencia,
    encarregado: registro.encarregado ?? registro.preparadoPor,
    revisadoPor: registro.revisadoPor ?? registro.revisor,
    preparadoEm: registro.preparadoEm ?? registro.dataPreparacao,
    revisadoEm: registro.revisadoEm ?? registro.dataRevisao,
    equipeQtd: registro.equipeQtd ?? registro.equipe ?? 2,
    observacoesTM: registro.observacoesTM ?? registro.observacoes,
    etapas: Array.isArray(registro.etapas) ? registro.etapas : [],
  };
  const validacao = aprFormSchema.safeParse(formData);
  if (!validacao.success) {
    throw new Error(
      validacao.error.issues[0]?.message || 'Campos da APR incompletos.'
    );
  }
  return validacao.data;
}

export const App: React.FC = () => {
  const [tela, setTela] = useState<
    'inicio' | 'formulario' | 'diagnostico' | 'visualizador' | 'historico'
  >('inicio');
  const [menuAcessibilidadeAberto, setMenuAcessibilidadeAberto] =
    useState(false);
  const [mostrarModalOffline, setMostrarModalOffline] = useState(false);
  const [mostrarModalAjuda, setMostrarModalAjuda] = useState(false);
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

  const handleIniciarNovaAPR = () => {
    limparRascunhoAPR();
    setAlteracoesAplicadas(false);
    setTemplateSelecionado(null);
    setDadosAtuais(null);
    setAuditoriaAtual(null);
    setPendencias([]);
    setTela('formulario');
  };

  const handleContinuarRascunho = () => {
    const rascunho = carregarRascunhoAPR();
    if (!rascunho) return;
    setTemplateSelecionado(rascunho);
    setTela('formulario');
  };

  const [erroImportacao, setErroImportacao] = useState<string>('');

  const ativarAPRImportada = async (formData: APRFormData) => {
    const {
      dadosConsolidados,
      resultadoAuditoria,
      listaErros,
      statusCalculado,
    } = avaliarDados(formData);

    limparRascunhoAPR();
    salvarRascunhoAPR(dadosConsolidados);
    setDadosAtuais(dadosConsolidados);
    setTemplateSelecionado(dadosConsolidados);
    setAuditoriaAtual(resultadoAuditoria);
    setPendencias(listaErros);
    setStatus(statusCalculado);
    setAlteracoesAplicadas(false);
    setErroImportacao('');

    await salvarNoBancoLocal(dadosConsolidados, statusCalculado, listaErros);
    setTela('formulario');
  };

  const handleImportarArquivoCF = async (file: File) => {
    try {
      if (/\.json$/i.test(file.name) || file.type === 'application/json') {
        const parsed: unknown = JSON.parse(await file.text());
        await ativarAPRImportada(converterAPRImportada(parsed));
        return;
      }

      const { formData } = await importarAPRDePDF(file);
      await ativarAPRImportada(formData);
    } catch (err) {
      const mensagem =
        'Não foi possível importar a APR: ' +
        (err instanceof Error ? err.message : 'arquivo inválido.');
      setErroImportacao(mensagem);
    }
  };

  const handleImportarTextoCF = async (texto: string) => {
    try {
      const parsed: unknown = JSON.parse(texto);
      await ativarAPRImportada(converterAPRImportada(parsed));
    } catch (err) {
      setErroImportacao(
        'Não foi possível importar o conteúdo colado: ' +
          (err instanceof Error ? err.message : 'JSON inválido.')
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

    worker.onerror = (e) => {
      setGerandoVisualizacao(false);
      worker.terminate();
      alert('Erro ao preparar o PDF: ' + (e.message || 'falha no processamento.'));
    };

    worker.postMessage({
      pdfArrayBuffer,
      formData: dadosConsolidados,
      statusLiberacao: statusCalculado,
      pendencias: listaErros,
    });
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
          title: 'Backup Risco Zero',
          text: 'Cópia de segurança das APRs do Risco Zero',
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
      '--text-secondary': '#475569',
      '--brand-primary': '#2B547E',
      '--accent-primary': '#2B547E',
      '--bg-page': '#F1F5F9',
    } as React.CSSProperties,
    escuro: {
      '--bg-app': '#020617',
      '--bg-card': '#0F172A',
      '--bg-subtle': '#1E293B',
      '--border-color': '#334155',
      '--text-primary': '#F1F5F9',
      '--text-secondary': '#CBD5E1',
      '--brand-primary': '#0284C7',
      '--accent-primary': '#0284C7',
      '--bg-page': '#020617',
    } as React.CSSProperties,
    contraste: {
      '--bg-app': '#FFFFFF',
      '--bg-card': '#FFFFFF',
      '--bg-subtle': '#F1F5F9',
      '--border-color': '#000000',
      '--text-primary': '#000000',
      '--text-secondary': '#1F2937',
      '--brand-primary': '#1E3A8A',
      '--accent-primary': '#1E3A8A',
      '--bg-page': '#FFFFFF',
    } as React.CSSProperties,
  };

  const rascunhoAtivo = carregarRascunhoAPR() !== null;

  return (
    <div
      className="min-h-screen flex flex-col font-sans antialiased transition-colors"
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

      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 px-3.5 py-3 text-white shadow-md md:px-6"
        style={{ backgroundColor: 'var(--brand-primary)' }}
      >
        <div className="flex min-w-0 items-center gap-5">
          <h1 className="shrink-0 truncate text-lg font-bold tracking-tight">
            Risco Zero
          </h1>
          <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
            <button type="button" onClick={() => setTela('inicio')} aria-current={tela === 'inicio' ? 'page' : undefined} className={'rz-nav-link ' + (tela === 'inicio' ? 'rz-nav-link-active' : '')}>
              Início
            </button>
            <button type="button" onClick={() => setTela('formulario')} aria-current={tela === 'formulario' ? 'page' : undefined} className={'rz-nav-link ' + (tela === 'formulario' ? 'rz-nav-link-active' : '')}>
              Editor
            </button>
            <button type="button" onClick={() => pdfPreview && setTela('visualizador')} disabled={!pdfPreview} aria-current={tela === 'visualizador' ? 'page' : undefined} className={'rz-nav-link ' + (tela === 'visualizador' ? 'rz-nav-link-active' : '')}>
              Pré-visualização
            </button>
            <button type="button" onClick={() => setTela('historico')} aria-current={tela === 'historico' ? 'page' : undefined} className={'rz-nav-link ' + (tela === 'historico' ? 'rz-nav-link-active' : '')}>
              Histórico
            </button>
          </nav>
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

              <div className="border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuAcessibilidadeAberto(false);
                    setMostrarModalAjuda(true);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border flex items-center gap-2.5 text-left hover:bg-[var(--bg-subtle)] transition-colors"
                  style={{
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <HelpCircle className="w-5 h-5 shrink-0" />
                  <span className="text-sm font-semibold">Ajuda · Como usar o app</span>
                </button>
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

      <ModalAjuda
        aberto={mostrarModalAjuda}
        onFechar={() => setMostrarModalAjuda(false)}
      />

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

      <main
        className={
          'mx-auto w-full flex-1 pb-28 md:pb-6 ' +
          (tela === 'formulario' || tela === 'visualizador'
            ? 'max-w-6xl px-4 py-4 md:px-6'
            : 'max-w-5xl p-4')
        }
      >
        {tela === 'inicio' && (
          <TelaSelecaoAltoRisco
            rascunhoAtivo={rascunhoAtivo}
            onContinuarRascunho={handleContinuarRascunho}
            onIniciarNova={handleIniciarNovaAPR}
            onImportarArquivoCF={handleImportarArquivoCF}
            onImportarTextoCF={handleImportarTextoCF}
            erroImportacao={erroImportacao}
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
            onVoltarInicio={() => setTela('inicio')}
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
        aria-label="Navegação móvel"
        className="fixed bottom-0 left-0 right-0 z-20 border-t px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-lg md:hidden"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5">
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
            <span>Início</span>
          </button>

          <button
            type="button"
            onClick={() => setTela('formulario')}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'formulario'
                ? 'text-white shadow-sm'
                : 'opacity-70')
            }
            style={
              tela === 'formulario'
                ? { backgroundColor: 'var(--brand-primary)' }
                : undefined
            }
          >
            <FileEdit className="w-5 h-5" />
            <span>Editor</span>
          </button>

          <button
            type="button"
            onClick={() => pdfPreview && setTela('visualizador')}
            disabled={!pdfPreview}
            className={
              'py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold rounded-2xl transition-all ' +
              (tela === 'visualizador'
                ? 'text-white shadow-sm'
                : pdfPreview
                ? 'opacity-70'
                : 'opacity-30 cursor-not-allowed')
            }
            style={tela === 'visualizador' ? { backgroundColor: 'var(--brand-primary)' } : undefined}
          >
            <Eye className="w-5 h-5" />
            <span>Prévia</span>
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
