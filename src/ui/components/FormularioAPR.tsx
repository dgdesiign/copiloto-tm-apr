import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileText,
  History,
  Layers,
  Loader2,
  MessageSquarePlus,
  Minimize2,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { APRFormData, EtapaAPR } from '../../core/rules/schemaZod';
import {
  carregarRascunhoAPR,
  limparRascunhoAPR,
  salvarRascunhoAPR,
} from '../../core/services/aprDraft';
import {
  aplicarMelhoriasAutomaticas,
  auditarAPRCompleta,
  CATALOGO_ALTO_RISCO,
  CENARIOS_ASSISTENTE_APR,
  CenarioAssistenteAPR,
  enxugarTextosParaImpressao,
  MODELOS_APR_INICIAIS,
  montarAPRBaseComSelecionados,
} from '../../core/rules/altoRiscoCatalog';
import { LIMITE_TEXTO_PDF } from '../../core/rules/pdfTextLimits';
import { CATALOGO_DC80, EsbocoDC80 } from '../../core/rules/dc80Catalog';
import { ModalDC80 } from './ModalDC80';

interface FormProps {
  templateInicial: Partial<APRFormData> | null;
  alteracoesAplicadas?: boolean;
  gerandoVisualizacao?: boolean;
  onVoltarInicio: () => void;
  onAnalisar: (data: APRFormData) => void;
  onVisualizarImpressao: (data: APRFormData) => void;
}

type NivelHierarquia =
  | 'eliminacao'
  | 'substituicao'
  | 'engenharia'
  | 'administrativo'
  | 'epi';

const LABELS_HIERARQUIA: Record<NivelHierarquia, string> = {
  eliminacao: 'Eliminação',
  substituicao: 'Substituição',
  engenharia: 'Engenharia',
  administrativo: 'Administrativo',
  epi: 'EPI',
};

function comprimentoControles(etapa: EtapaAPR): number {
  const controles = Object.entries(etapa.controles)
    .filter((entry): entry is [NivelHierarquia, string] => Boolean(entry[1]))
    .map(([nivel, texto]) => LABELS_HIERARQUIA[nivel] + ': ' + texto);
  if (etapa.responsavel.trim()) {
    controles.push('Responsável: ' + etapa.responsavel);
  }
  return controles.join('\n').length;
}

function autoExpandirTextarea(
  event: React.FormEvent<HTMLTextAreaElement>
): void {
  const textarea = event.currentTarget;
  textarea.style.height = 'auto';
  textarea.style.height = Math.max(120, textarea.scrollHeight) + 'px';
}

export const FormularioAPR: React.FC<FormProps> = ({
  templateInicial,
  alteracoesAplicadas = false,
  gerandoVisualizacao = false,
  onVoltarInicio,
  onAnalisar,
  onVisualizarImpressao,
}) => {
  const criarEstadoPadrao = (
    template = templateInicial
  ): APRFormData => {
    const dataSugerida = new Date();
    dataSugerida.setDate(dataSugerida.getDate() + 15);

    return {
      id: template?.id,
      formulario: template?.formulario || 'DC-85',
      fichaIdentificadaId: template?.fichaIdentificadaId,
      tipoTelhado: template?.tipoTelhado || 'nao_aplicavel',
      acessoCaixaAgua: template?.acessoCaixaAgua || 'nao_aplicavel',
      nomeProjeto: template?.nomeProjeto || '',
      predio: template?.predio || '',
      servico: template?.servico || '',
      dataAtividade:
        template?.dataAtividade ||
        dataSugerida.toISOString().split('T')[0],
      telefonesEmergencia:
        template?.telefonesEmergencia ||
        'SAMU 192 | Bombeiros 193 | Polícia 190',
      encarregado: template?.encarregado || '',
      revisadoPor: template?.revisadoPor || '',
      preparadoEm:
        template?.preparadoEm || new Date().toISOString().split('T')[0],
      revisadoEm: template?.revisadoEm || '',
      equipeQtd: template?.equipeQtd || 2,
      origemArquivoCF: template?.origemArquivoCF,
      observacoesTM: template?.observacoesTM || '',
      modeloAprovado: template?.modeloAprovado || false,
      originaisCF: template?.originaisCF
        ? { ...template.originaisCF }
        : {},
      etapas: template?.etapas?.map((e, index) => ({
        ...e,
        numero: index + 1,
        controles: { ...e.controles },
      })) || [
        {
          numero: 1,
          etapaServico: '',
          perigos: '',
          controles: {
            administrativo: '',
            epi: '',
          },
          responsavel: 'DEFINIR NOME',
        },
      ],
      criteriosParada: template?.criteriosParada || [
        'Chuva, vento forte, raios ou superfície escorregadia.',
        'Falta de EPI ou ausência do responsável no local.',
      ],
      esbocosDC80: template?.esbocosDC80 || [
        'A2 — Seu local de trabalho é seguro?',
      ],
    };
  };

  const primeiroRender = useRef(true);
  const [formData, setFormData] = useState<APRFormData>(() => {
    if (templateInicial) {
      return criarEstadoPadrao(templateInicial);
    }
    return carregarRascunhoAPR() || criarEstadoPadrao(null);
  });
  const [rascunhoSalvo, setRascunhoSalvo] = useState(
    () => carregarRascunhoAPR() !== null
  );
  const [textosEnxugados, setTextosEnxugados] = useState(false);
  const [mostrarOriginalDe, setMostrarOriginalDe] = useState<
    Record<string, boolean>
  >({});
  const [esbocoSelecionado, setEsbocoSelecionado] =
    useState<EsbocoDC80 | null>(null);
  const [cenariosSelecionados, setCenariosSelecionados] = useState<
    CenarioAssistenteAPR[]
  >([]);
  const [mostrarCatalogoModelos, setMostrarCatalogoModelos] = useState(false);

  const templateAnterior = useRef(templateInicial);
  useEffect(() => {
    if (templateAnterior.current === templateInicial) return;
    templateAnterior.current = templateInicial;
    if (templateInicial) {
      const dadosImportados = criarEstadoPadrao(templateInicial);
      setFormData(dadosImportados);
      salvarRascunhoAPR(dadosImportados);
      setRascunhoSalvo(true);
      setMostrarOriginalDe({});
      setTextosEnxugados(false);
    }
  }, [templateInicial]);

  useEffect(() => {
    const primeiroSalvamento = primeiroRender.current;
    primeiroRender.current = false;
    if (!primeiroSalvamento) setRascunhoSalvo(false);

    const timeout = window.setTimeout(() => {
      setRascunhoSalvo(salvarRascunhoAPR(formData));
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [formData]);

  const auditoriaAoVivo = useMemo(
    () => auditarAPRCompleta(formData),
    [formData]
  );

  const melhoriasPendentes = useMemo(() => {
    const sugestoes = aplicarMelhoriasAutomaticas(formData, auditoriaAoVivo);
    return (
      JSON.stringify({ ...sugestoes, originaisCF: undefined }) !==
      JSON.stringify({ ...formData, originaisCF: undefined })
    );
  }, [formData, auditoriaAoVivo]);

  const handleAplicarTodasMelhorias = () => {
    const corrigida = aplicarMelhoriasAutomaticas(formData, auditoriaAoVivo);
    setFormData(corrigida);
    setTextosEnxugados(false);
  };

  const handleEnxugarImpressao = () => {
    const enxuta = enxugarTextosParaImpressao(formData);
    setFormData(enxuta);
    setTextosEnxugados(true);
  };

  const handleLimparRascunho = () => {
    if (!window.confirm('Limpar o rascunho e começar uma APR nova?')) return;
    limparRascunhoAPR();
    setFormData(criarEstadoPadrao(null));
    setMostrarOriginalDe({});
    setTextosEnxugados(false);
    setRascunhoSalvo(false);
  };

  const desfazerCampo = (chave: string, etapaIdx: number, campo: string) => {
    const original = formData.originaisCF?.[chave];
    if (original === undefined) return;

    const novasEtapas = [...formData.etapas];
    const novosOriginais = { ...(formData.originaisCF || {}) };
    delete novosOriginais[chave];

    if (campo === 'etapaServico') {
      novasEtapas[etapaIdx].etapaServico = original;
    } else if (campo === 'perigos') {
      novasEtapas[etapaIdx].perigos = original;
    } else {
      const nivel = campo as NivelHierarquia;
      const ctrl = { ...novasEtapas[etapaIdx].controles };
      if (!original.trim()) {
        delete ctrl[nivel];
      } else {
        ctrl[nivel] = original;
      }
      novasEtapas[etapaIdx].controles = ctrl;
    }

    setFormData({
      ...formData,
      etapas: novasEtapas,
      originaisCF: novosOriginais,
    });
    setTextosEnxugados(false);
  };

  const renderBarraComparacao = (
    chave: string,
    valorAtual: string,
    etapaIdx: number,
    campo: string
  ) => {
    const original = formData.originaisCF?.[chave];
    if (original === undefined || original === valorAtual) return null;
    const aberto = Boolean(mostrarOriginalDe[chave]);

    return (
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="rounded-lg bg-emerald-600/15 px-2 py-1 text-[13px] font-medium text-emerald-600">
            Sugestão aplicada
          </span>
          <button
            type="button"
            onClick={() =>
              setMostrarOriginalDe((prev) => ({
                ...prev,
                [chave]: !prev[chave],
              }))
            }
            className="inline-flex items-center gap-1 text-[13px] font-medium underline opacity-85"
            style={{ color: 'var(--brand-primary)' }}
          >
            <History className="w-3 h-3" />
            <span>{aberto ? 'Ocultar original da CF' : 'Ver original da CF'}</span>
          </button>
          <button
            type="button"
            onClick={() => desfazerCampo(chave, etapaIdx, campo)}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-rose-600 underline"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Desfazer ajuste</span>
          </button>
        </div>

        {aberto && (
          <div
            className="p-2.5 rounded-xl border text-xs opacity-90"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            <strong>Original da CF:</strong>{' '}
            {original.trim() || '(Campo estava vazio)'}
          </div>
        )}
      </div>
    );
  };

  const atualizarControle = (
    etapaIdx: number,
    nivel: NivelHierarquia,
    valor: string | undefined
  ) => {
    const novasEtapas = [...formData.etapas];
    const controlesAtuais = { ...novasEtapas[etapaIdx].controles };

    if (valor === undefined) {
      delete controlesAtuais[nivel];
    } else {
      controlesAtuais[nivel] = valor;
    }

    novasEtapas[etapaIdx] = {
      ...novasEtapas[etapaIdx],
      controles: controlesAtuais,
    };
    setFormData({ ...formData, etapas: novasEtapas });
    setTextosEnxugados(false);
  };

  const adicionarEtapa = () => {
    setFormData({
      ...formData,
      etapas: [
        ...formData.etapas,
        {
          numero: formData.etapas.length + 1,
          etapaServico: '',
          perigos: '',
          controles: {
            administrativo: '',
            epi: '',
          },
          responsavel: formData.encarregado || 'DEFINIR NOME',
        },
      ],
    });
    setTextosEnxugados(false);
  };

  const removerEtapa = (idx: number) => {
    if (formData.etapas.length <= 1) return;
    const filtradas = formData.etapas
      .filter((_, i) => i !== idx)
      .map((etapa, i) => ({ ...etapa, numero: i + 1 }));
    setFormData({ ...formData, etapas: filtradas });
    setTextosEnxugados(false);
  };

  const alternarCenario = (cenario: CenarioAssistenteAPR) => {
    setCenariosSelecionados((selecionados) =>
      selecionados.includes(cenario)
        ? selecionados.filter((item) => item !== cenario)
        : [...selecionados, cenario]
    );
  };

  const montarAPRBase = () => {
    const base = montarAPRBaseComSelecionados(cenariosSelecionados);
    setFormData(criarEstadoPadrao({ ...formData, ...base }));
    setTextosEnxugados(false);
  };

  const carregarModeloCatalogo = (fichaId: string) => {
    const ficha =
      CATALOGO_ALTO_RISCO.find((item) => item.id === fichaId) ||
      MODELOS_APR_INICIAIS.find((item) => item.id === fichaId);
    if (!ficha) return;
    setFormData(criarEstadoPadrao(ficha.templateAPR));
    setMostrarCatalogoModelos(false);
    setTextosEnxugados(false);
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVisualizarImpressao(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="editor-executivo space-y-3 antialiased">
      <div className="flex items-center justify-between gap-3 py-1">
        <button
          type="button"
          onClick={() => {
            salvarRascunhoAPR(formData);
            onVoltarInicio();
          }}
          className="rz-btn rz-btn-secondary"
        >
          <ArrowLeft className="h-4 w-4" />
          Início
        </button>
      </div>

      <section
        className="rounded-2xl border p-4 shadow-sm sm:p-5"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
      >
          <div className="mb-3">
            <p className="text-[13px] font-semibold tracking-wide" style={{ color: 'var(--brand-primary)' }}>
              ASSISTENTE DE CRIAÇÃO
            </p>
            <h2 className="mt-1 text-base font-semibold">
              O que seu trabalho terá?
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Selecione os cenários aplicáveis para preencher uma base inicial. Revise e ajuste cada etapa antes de usar.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CENARIOS_ASSISTENTE_APR.map((cenario) => {
              const selecionado = cenariosSelecionados.includes(cenario.id);
              return (
                <button
                  key={cenario.id}
                  type="button"
                  aria-pressed={selecionado}
                  onClick={() => alternarCenario(cenario.id)}
                  className={
                    'inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-[13px] font-medium transition-colors ' +
                    (selecionado
                      ? 'text-white'
                      : 'hover:border-sky-600')
                  }
                  style={{
                    backgroundColor: selecionado ? 'var(--brand-primary)' : 'var(--bg-card)',
                    borderColor: selecionado ? 'var(--brand-primary)' : 'var(--border-color)',
                    color: selecionado ? '#fff' : 'var(--text-primary)',
                  }}
                >
                  {selecionado && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {cenario.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={cenariosSelecionados.length === 0}
            onClick={montarAPRBase}
            className="rz-btn rz-btn-primary mt-4 min-h-11"
          >
            Montar APR Base com Selecionados
          </button>

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setMostrarCatalogoModelos((aberto) => !aberto)}
              className="text-[13px] font-medium underline underline-offset-2"
              style={{ color: 'var(--text-secondary)', textDecorationColor: 'var(--border-color)' }}
            >
              Ou carregar modelo padrão
            </button>
            {mostrarCatalogoModelos && (
              <select
                aria-label="Modelo padrão"
                defaultValue=""
                onChange={(event) => carregarModeloCatalogo(event.target.value)}
                className="mt-2 block min-h-11 w-full max-w-xl rounded-xl border px-3 py-2 text-[15px] focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="" disabled>Selecione um modelo de atividade...</option>
                <optgroup label="Serviços Completos (Etapas Prontas)">
                  {CATALOGO_ALTO_RISCO.map((ficha) => (
                    <option key={ficha.id} value={ficha.id}>
                      {ficha.nomeFicha.replace(/\s*\(DC-85(?:-T)?\)/gi, '')}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Módulos por Risco Específico">
                  {MODELOS_APR_INICIAIS.map((ficha) => (
                    <option key={ficha.id} value={ficha.id}>
                      {ficha.nomeFicha.replace(/\s*\(DC-85(?:-T)?\)/gi, '')}
                    </option>
                  ))}
                </optgroup>
              </select>
            )}
          </div>
      </section>

      {/* Monitoramento Contínuo em Tempo Real */}
      <div
        className="space-y-3 rounded-3xl border-2 p-4 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: auditoriaAoVivo.pendencias.length === 0 ? '#10B981' : '#F59E0B',
        }}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-1 text-[13px] opacity-70">
              {rascunhoSalvo ? 'Rascunho salvo automaticamente' : 'Rascunho pendente'}
            </p>
            <div className="flex items-center gap-2">
            {auditoriaAoVivo.pendencias.length === 0 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
            )}
              <h2 className="text-base font-semibold">
              {auditoriaAoVivo.pendencias.length === 0
                ? '100% Conforme · DC-82 / DC-85'
                : auditoriaAoVivo.pendencias.length +
                  ' Ponto(s) de Melhoria'}
              </h2>
            </div>
          </div>

          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto md:justify-end">
            <button
              type="button"
              onClick={handleAplicarTodasMelhorias}
              disabled={!melhoriasPendentes}
              className="rz-btn rz-btn-primary rz-btn-toolbar h-10 whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4 shrink-0" />
              <span>
                {melhoriasPendentes
                  ? 'Aplicar Melhorias'
                  : 'Melhorias aplicadas'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleEnxugarImpressao}
              className="rz-btn rz-btn-secondary rz-btn-toolbar h-10 whitespace-nowrap"
            >
              <Minimize2 className="h-4 w-4 shrink-0" />
              <span>{textosEnxugados ? 'Textos enxugados' : 'Enxugar Textos'}</span>
            </button>
            <button
              type="button"
              onClick={handleLimparRascunho}
              className="rz-btn rz-btn-destructive rz-btn-toolbar h-10 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>Limpar / Nova APR</span>
            </button>
          </div>
        </div>

        {auditoriaAoVivo.pendencias.length === 0 ? (
          <p className="texto-leitura text-emerald-600 font-medium">
            {alteracoesAplicadas
              ? 'Todas as melhorias foram aplicadas. Confira as camadas abaixo e toque em Visualizar Versão Impressa.'
              : 'Todos os critérios obrigatórios estão atendidos. Você já pode visualizar a versão impressa.'}
          </p>
        ) : (
          <ul className="space-y-1 texto-leitura">
            {auditoriaAoVivo.pendencias.map((p) => (
              <li key={p.id} className="flex items-start gap-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>{p.mensagem}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        className="rounded-3xl border p-4 space-y-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <h3 className="text-base font-semibold">
          Esboços DC-80-T recomendados para consideração antes do serviço
        </h3>
        <div className="flex flex-wrap gap-2">
          {Array.from(new Set(auditoriaAoVivo.esbocosRecomendados)).map((item, index) => {
            const codigo = item.match(/\b(A\d|C\d|D\d|E\d|F\d|G\d|J\d)\b/i)?.[1]?.toUpperCase();
            const esboco = codigo ? CATALOGO_DC80[codigo] : null;
            return (
              <button
                key={item + index}
                type="button"
                onClick={() => esboco && setEsbocoSelecionado(esboco)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-medium text-left transition hover:shadow-sm"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--brand-primary)',
                }}
              >
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{codigo ? `${codigo} — ${esboco?.titulo || item}` : item}</span>
              </button>
            );
          })}
        </div>
      </div>

      <ModalDC80
        esboco={esbocoSelecionado}
        onFechar={() => setEsbocoSelecionado(null)}
      />

      {/* Peculiaridades do Prédio (Seletores Rápidos quando aplicável) */}
      {(auditoriaAoVivo.detectouTelhado || auditoriaAoVivo.detectouCaixaAgua) && (
        <div
          className="rounded-3xl border p-4 space-y-3 shadow-sm"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <h3
            className="text-base font-semibold"
            style={{ color: 'var(--brand-primary)' }}
          >
            Características Específicas deste Prédio
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {auditoriaAoVivo.detectouCaixaAgua && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Como é o acesso à Caixa d&apos;Água?
                </label>
                <select
                  value={formData.acessoCaixaAgua || 'nao_aplicavel'}
                  onChange={(e) => {
                    const acesso = e.target
                      .value as APRFormData['acessoCaixaAgua'];
                    setFormData({
                      ...formData,
                      acessoCaixaAgua: acesso,
                    });
                  }}
                  className="w-full rounded-xl p-2.5 text-xs font-semibold border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="nao_aplicavel">Selecione o acesso...</option>
                  <option value="telhado">Pelo Telhado</option>
                  <option value="alcapao_forro">
                    Por Alçapão / Entre Forro PVC
                  </option>
                  <option value="externo_escada_andaime">
                    Acesso Externo (Escada ou Andaime)
                  </option>
                </select>
              </div>
            )}

            {(auditoriaAoVivo.detectouTelhado ||
              formData.acessoCaixaAgua === 'telhado') && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Qual é o tipo de telhado do Salão?
                </label>
                <select
                  value={formData.tipoTelhado || 'nao_aplicavel'}
                  onChange={(e) => {
                    const tipoTelhado = e.target
                      .value as APRFormData['tipoTelhado'];
                    setFormData({
                      ...formData,
                      tipoTelhado,
                    });
                  }}
                  className="w-full rounded-xl p-2.5 text-xs font-semibold border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="nao_aplicavel">Selecione o telhado...</option>
                  <option value="ceramica">Telha Cerâmica (Barro)</option>
                  <option value="metalica">Telha Metálica (Zinco/Aluzinc)</option>
                  <option value="fibrocimento">
                    Telha de Fibrocimento / Frágil
                  </option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1. Identificação do Serviço */}
      <div
        className="rounded-3xl border p-4 space-y-3.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex items-center gap-2 border-b pb-2.5"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <FileText
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <h3
            className="text-base font-semibold"
            style={{ color: 'var(--brand-primary)' }}
          >
            1. Identificação do Serviço
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Formulário
            </label>
            <select
              value={formData.formulario}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  formulario: e.target.value as APRFormData['formulario'],
                })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="DC-85">DC-85 (Salão do Reino)</option>
              <option value="DC-83">DC-83 (Projeto / LDC)</option>
              <option value="DC-97">DC-97 (Manutenção)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Data Prevista
            </label>
            <input
              type="date"
              value={formData.dataAtividade}
              onChange={(e) =>
                setFormData({ ...formData, dataAtividade: e.target.value })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Prédio / Local do Serviço
          </label>
          <input
            type="text"
            value={formData.predio}
            onChange={(e) =>
              setFormData({ ...formData, predio: e.target.value })
            }
            className="w-full rounded-xl p-2.5 text-sm border outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Descrição do Serviço
          </label>
          <input
            type="text"
            value={formData.servico}
            onChange={(e) =>
              setFormData({ ...formData, servico: e.target.value })
            }
            className="w-full rounded-xl p-2.5 text-sm border outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            required
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Preparado por (Encarregado)
            </label>
            <input
              type="text"
              value={formData.encarregado}
              onChange={(e) =>
                setFormData({ ...formData, encarregado: e.target.value })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Equipe</label>
            <input
              type="number"
              min="1"
              max="30"
              value={formData.equipeQtd}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  equipeQtd: parseInt(e.target.value, 10) || 1,
                })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              DATA — Preparado por
            </label>
            <input
              type="date"
              value={formData.preparadoEm || ''}
              onChange={(e) =>
                setFormData({ ...formData, preparadoEm: e.target.value })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              DATA — Revisado por
            </label>
            <input
              type="date"
              value={formData.revisadoEm || ''}
              onChange={(e) =>
                setFormData({ ...formData, revisadoEm: e.target.value })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Revisado por (TM)
            </label>
            <input
              type="text"
              placeholder="Digite seu nome como revisor (TM)"
              value={formData.revisadoPor || ''}
              onChange={(e) =>
                setFormData({ ...formData, revisadoPor: e.target.value })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Telefones de Emergência
            </label>
            <input
              type="text"
              value={formData.telefonesEmergencia}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  telefonesEmergencia: e.target.value,
                })
              }
              className="w-full rounded-xl p-2.5 text-sm border outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* 2. Etapas e Camadas de Controle */}
      <div
        className="rounded-3xl border p-4 space-y-4 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex justify-between items-center border-b pb-2.5"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2">
            <Layers
              className="w-4 h-4"
              style={{ color: 'var(--brand-primary)' }}
            />
            <h3
              className="text-base font-semibold"
              style={{ color: 'var(--brand-primary)' }}
            >
              2. Etapas e Controles ({formData.etapas.length})
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={adicionarEtapa}
              className="rz-btn rz-btn-primary min-h-10"
            >
              <Plus className="h-4 w-4" />
              <span>Etapa</span>
            </button>
          </div>
        </div>

        {formData.etapas.map((etapa, idx) => {
          const niveisAtivos = (
            Object.keys(LABELS_HIERARQUIA) as NivelHierarquia[]
          ).filter((nivel) => etapa.controles[nivel] !== undefined);

          const niveisDisponiveis = (
            Object.keys(LABELS_HIERARQUIA) as NivelHierarquia[]
          ).filter((nivel) => etapa.controles[nivel] === undefined);

          return (
            <div key={etapa.numero} className="space-y-3 rounded-2xl border p-3.5" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-color)' }}>
              <div className="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: 'var(--border-color)' }}>
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Etapa {etapa.numero}
                  </h4>
                  {formData.etapas.length > 1 && (
                    <button type="button" onClick={() => removerEtapa(idx)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label="Remover etapa">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid flex-1 gap-1.5 sm:max-w-xl sm:grid-cols-[auto_1fr] sm:items-center sm:gap-3">
                  <label className="flex items-center gap-1.5 text-[13px] font-medium">
                    <UserCheck className="h-4 w-4" style={{ color: 'var(--brand-primary)' }} />
                    <span>Responsável</span>
                  </label>
                  <input
                    type="text"
                    value={etapa.responsavel}
                    onChange={(e) => {
                      const novas = [...formData.etapas];
                      novas[idx].responsavel = e.target.value;
                      setFormData({ ...formData, etapas: novas });
                      setTextosEnxugados(false);
                    }}
                    className="min-h-10 w-full rounded-xl border px-3 text-[15px] leading-relaxed outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    required
                  />
                </div>
              </div>

              <div
                className="grid grid-cols-1 gap-3 lg:grid-cols-[24%_26%_50%] lg:gap-0"
                style={{ color: 'var(--text-primary)' }}
              >
              <div className="min-w-0 space-y-3 lg:pr-3">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[13px] font-medium">
                    Etapa do serviço (o que será feito)
                  </label>
                  <span
                    className={
                      'text-[13px] font-medium ' +
                      (etapa.etapaServico.length > LIMITE_TEXTO_PDF.etapaServico
                        ? 'text-amber-600'
                        : 'opacity-65')
                    }
                  >
                    {etapa.etapaServico.length}/
                    {LIMITE_TEXTO_PDF.etapaServico} car.
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={etapa.etapaServico}
                  onInput={autoExpandirTextarea}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].etapaServico = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                    setTextosEnxugados(false);
                  }}
                  className="min-h-[120px] w-full rounded-xl border p-3 text-[15px] leading-relaxed outline-none transition-[height] duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  required
                />
                {renderBarraComparacao(
                  'etapa_' + idx + '_etapaServico',
                  etapa.etapaServico,
                  idx,
                  'etapaServico'
                )}

              </div>

              <div className="min-w-0 lg:px-3">
                <div className="flex justify-between items-center mb-1">
                  <label className="flex items-center gap-1.5 text-[13px] font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Perigos identificados (o que evitar)</span>
                  </label>
                  <span
                    className={
                      'text-[13px] font-medium ' +
                      (etapa.perigos.length > LIMITE_TEXTO_PDF.perigos
                        ? 'text-amber-600'
                        : 'opacity-65')
                    }
                  >
                    {etapa.perigos.length}/{LIMITE_TEXTO_PDF.perigos} car.
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={etapa.perigos}
                  onInput={autoExpandirTextarea}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].perigos = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                    setTextosEnxugados(false);
                  }}
                  className="min-h-[120px] w-full rounded-xl border p-3 text-[15px] leading-relaxed outline-none transition-[height] duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  required
                />
                {renderBarraComparacao(
                  'etapa_' + idx + '_perigos',
                  etapa.perigos,
                  idx,
                  'perigos'
                )}
              </div>

              <div
                className="min-w-0 space-y-2 pt-1.5 lg:pl-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <label className="flex items-center gap-1.5 text-[13px] font-medium">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Medidas de controle aplicáveis</span>
                </label>

                {niveisAtivos.map((nivel) => {
                  const valNivel = etapa.controles[nivel] || '';
                  return (
                    <div key={nivel} className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[13px] font-medium">
                          {LABELS_HIERARQUIA[nivel]}
                        </span>
                        {niveisAtivos.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              atualizarControle(idx, nivel, undefined)
                            }
                            className="text-[13px] text-rose-600 font-medium"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={4}
                        value={valNivel}
                        onInput={autoExpandirTextarea}
                        onChange={(e) =>
                          atualizarControle(idx, nivel, e.target.value)
                        }
                        className="min-h-[120px] w-full rounded-xl border p-3 text-[15px] leading-relaxed outline-none transition-[height] duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        required
                      />
                      {renderBarraComparacao(
                        'etapa_' + idx + '_' + nivel,
                        valNivel,
                        idx,
                        nivel
                      )}
                    </div>
                  );
                })}

                {niveisDisponiveis.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {niveisDisponiveis.map((nivel) => (
                      <button
                        key={nivel}
                        type="button"
                        onClick={() => atualizarControle(idx, nivel, '')}
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl border px-3 text-[13px] font-medium"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{LABELS_HIERARQUIA[nivel]}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Observações do TM */}
      <div
        className="rounded-3xl border p-4 space-y-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-2">
          <MessageSquarePlus
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <h3
            className="text-base font-semibold"
            style={{ color: 'var(--brand-primary)' }}
          >
            3. Observações Finais do TM (Opcional)
          </h3>
        </div>
        <textarea
          rows={4}
          onInput={autoExpandirTextarea}
          placeholder="Registre observações particulares desta revisão para ficar salvo no histórico..."
          value={formData.observacoesTM || ''}
          onChange={(e) =>
            setFormData({ ...formData, observacoesTM: e.target.value })
          }
          className="min-h-[120px] w-full rounded-xl border p-3 text-[15px] leading-relaxed outline-none transition-[height] duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        />
      </div>

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={gerandoVisualizacao}
          className="rz-btn rz-btn-primary min-h-11 w-full text-sm font-semibold shadow-md"
        >
          {gerandoVisualizacao ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Preparando Visualização...</span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              <span>Visualizar Versão Impressa</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onAnalisar(formData)}
          className="rz-btn rz-btn-secondary min-h-11 w-full"
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>Atualizar Retorno da APR</span>
        </button>
      </div>
    </form>
  );
};
