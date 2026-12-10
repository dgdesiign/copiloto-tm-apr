import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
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
import { APRFormData } from '../../core/rules/schemaZod';
import {
  aplicarMelhoriasAutomaticas,
  auditarAPRCompleta,
  enxugarTextosParaImpressao,
} from '../../core/rules/altoRiscoCatalog';
import { CATALOGO_DC80, EsbocoDC80 } from '../../core/rules/dc80Catalog';
import { ModalDC80 } from './ModalDC80';

interface FormProps {
  templateInicial: Partial<APRFormData> | null;
  alteracoesAplicadas?: boolean;
  gerandoVisualizacao?: boolean;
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

export const FormularioAPR: React.FC<FormProps> = ({
  templateInicial,
  alteracoesAplicadas = false,
  gerandoVisualizacao = false,
  onAnalisar,
  onVisualizarImpressao,
}) => {
  const criarEstadoPadrao = (): APRFormData => {
    const dataSugerida = new Date();
    dataSugerida.setDate(dataSugerida.getDate() + 15);

    return {
      id: templateInicial?.id,
      formulario: templateInicial?.formulario || 'DC-85',
      fichaIdentificadaId: templateInicial?.fichaIdentificadaId,
      tipoTelhado: templateInicial?.tipoTelhado || 'nao_aplicavel',
      acessoCaixaAgua: templateInicial?.acessoCaixaAgua || 'nao_aplicavel',
      nomeProjeto: templateInicial?.nomeProjeto || '',
      predio: templateInicial?.predio || '',
      servico: templateInicial?.servico || '',
      dataAtividade:
        templateInicial?.dataAtividade ||
        dataSugerida.toISOString().split('T')[0],
      telefonesEmergencia:
        templateInicial?.telefonesEmergencia ||
        'SAMU 192 | Bombeiros 193 | Polícia 190',
      encarregado: templateInicial?.encarregado || '',
      revisadoPor: templateInicial?.revisadoPor || '',
      preparadoEm:
        templateInicial?.preparadoEm || new Date().toISOString().split('T')[0],
      revisadoEm: templateInicial?.revisadoEm || '',
      equipeQtd: templateInicial?.equipeQtd || 2,
      origemArquivoCF: templateInicial?.origemArquivoCF,
      observacoesTM: templateInicial?.observacoesTM || '',
      modeloAprovado: templateInicial?.modeloAprovado || false,
      originaisCF: templateInicial?.originaisCF
        ? { ...templateInicial.originaisCF }
        : {},
      etapas: templateInicial?.etapas?.map((e, index) => ({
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
      criteriosParada: templateInicial?.criteriosParada || [
        'Chuva, vento forte, raios ou superfície escorregadia.',
        'Falta de EPI ou ausência do responsável no local.',
      ],
      esbocosDC80: templateInicial?.esbocosDC80 || [
        'A2 — Seu local de trabalho é seguro?',
      ],
    };
  };

  const [formData, setFormData] = useState<APRFormData>(criarEstadoPadrao);
  const [mostrarOriginalDe, setMostrarOriginalDe] = useState<
    Record<string, boolean>
  >({});
  const [esbocoSelecionado, setEsbocoSelecionado] =
    useState<EsbocoDC80 | null>(null);

  useEffect(() => {
    setFormData(criarEstadoPadrao());
    setMostrarOriginalDe({});
  }, [templateInicial]);

  const auditoriaAoVivo = useMemo(
    () => auditarAPRCompleta(formData),
    [formData]
  );

  const handleAplicarTodasMelhorias = () => {
    const corrigida = aplicarMelhoriasAutomaticas(formData, auditoriaAoVivo);
    setFormData(corrigida);
  };

  const handleEnxugarImpressao = () => {
    const enxuta = enxugarTextosParaImpressao(formData);
    setFormData(enxuta);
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
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-600">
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
            className="text-[11px] font-semibold underline flex items-center gap-1 opacity-85"
            style={{ color: 'var(--brand-primary)' }}
          >
            <History className="w-3 h-3" />
            <span>{aberto ? 'Ocultar original da CF' : 'Ver original da CF'}</span>
          </button>
          <button
            type="button"
            onClick={() => desfazerCampo(chave, etapaIdx, campo)}
            className="text-[11px] font-semibold text-rose-600 underline flex items-center gap-1"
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
  };

  const adicionarEtapa = () => {
    if (formData.etapas.length >= 12) return;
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
  };

  const removerEtapa = (idx: number) => {
    if (formData.etapas.length <= 1) return;
    const filtradas = formData.etapas
      .filter((_, i) => i !== idx)
      .map((etapa, i) => ({ ...etapa, numero: i + 1 }));
    setFormData({ ...formData, etapas: filtradas });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVisualizarImpressao(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Monitoramento Contínuo em Tempo Real */}
      <div
        className={
          'rounded-3xl p-4 border-2 space-y-2.5 shadow-sm ' +
          (auditoriaAoVivo.pendencias.length === 0
            ? 'border-emerald-500'
            : 'border-amber-500')
        }
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {auditoriaAoVivo.pendencias.length === 0 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
            )}
            <h2 className="text-xs font-bold uppercase tracking-wider">
              {auditoriaAoVivo.pendencias.length === 0
                ? '100% Conforme · DC-82 / DC-85'
                : auditoriaAoVivo.pendencias.length +
                  ' Ponto(s) Monitorado(s) ao Vivo'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {auditoriaAoVivo.pendencias.length > 0 && (
              <button
                type="button"
                onClick={handleAplicarTodasMelhorias}
                className="px-2.5 py-1.5 rounded-xl text-white text-[11px] font-bold flex items-center gap-1"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Aplicar Melhorias</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleEnxugarImpressao}
              className="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
              }}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Enxugar Textos</span>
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
        <h3 className="font-bold text-xs">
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
                className="px-3 py-2 rounded-xl border text-xs font-semibold text-left"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--brand-primary)',
                }}
              >
                {codigo ? `${codigo} — ${esboco?.titulo || item}` : item}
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
            className="font-bold text-xs uppercase tracking-wider"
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
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      acessoCaixaAgua: e.target
                        .value as APRFormData['acessoCaixaAgua'],
                    })
                  }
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
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tipoTelhado: e.target.value as APRFormData['tipoTelhado'],
                    })
                  }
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
            className="font-bold text-xs uppercase tracking-wider"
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
              className="font-bold text-xs uppercase tracking-wider"
              style={{ color: 'var(--brand-primary)' }}
            >
              2. Etapas e Controles ({formData.etapas.length})
            </h3>
          </div>
          {formData.etapas.length < 12 && (
            <button
              type="button"
              onClick={adicionarEtapa}
              className="text-xs px-3 py-1.5 rounded-xl font-bold text-white flex items-center gap-1"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Etapa</span>
            </button>
          )}
        </div>

        {formData.etapas.map((etapa, idx) => {
          const niveisAtivos = (
            Object.keys(LABELS_HIERARQUIA) as NivelHierarquia[]
          ).filter((nivel) => etapa.controles[nivel] !== undefined);

          const niveisDisponiveis = (
            Object.keys(LABELS_HIERARQUIA) as NivelHierarquia[]
          ).filter((nivel) => etapa.controles[nivel] === undefined);

          return (
            <div
              key={etapa.numero}
              className="p-3.5 rounded-2xl border space-y-3"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex justify-between items-center">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  Etapa {etapa.numero}
                </span>
                {formData.etapas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removerEtapa(idx)}
                    className="text-rose-600 p-1"
                    aria-label="Remover etapa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-bold">
                    Etapa do serviço (o que será feito)
                  </label>
                  <span
                    className={
                      'text-[10px] font-semibold ' +
                      (etapa.etapaServico.length > 125
                        ? 'text-amber-600'
                        : 'opacity-65')
                    }
                  >
                    {etapa.etapaServico.length}/125 car.
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={etapa.etapaServico}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].etapaServico = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                  }}
                  className="w-full rounded-xl p-2.5 texto-leitura border outline-none resize-none leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                  required
                />
                {renderBarraComparacao(
                  'etapa_' + idx + '_etapaServico',
                  etapa.etapaServico,
                  idx,
                  'etapaServico'
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Perigos identificados (o que evitar)</span>
                  </label>
                  <span
                    className={
                      'text-[10px] font-semibold ' +
                      (etapa.perigos.length > 140
                        ? 'text-amber-600'
                        : 'opacity-65')
                    }
                  >
                    {etapa.perigos.length}/140 car.
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={etapa.perigos}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].perigos = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                  }}
                  className="w-full rounded-xl p-2.5 texto-leitura border outline-none resize-none leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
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
                className="space-y-2 pt-1.5 border-t"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Medidas de controle aplicáveis</span>
                </label>

                {niveisAtivos.map((nivel) => {
                  const valNivel = etapa.controles[nivel] || '';
                  return (
                    <div key={nivel} className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold">
                          {LABELS_HIERARQUIA[nivel]}
                        </span>
                        {niveisAtivos.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              atualizarControle(idx, nivel, undefined)
                            }
                            className="text-[10px] text-rose-600 font-semibold"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={valNivel}
                        onChange={(e) =>
                          atualizarControle(idx, nivel, e.target.value)
                        }
                        className="w-full rounded-xl p-2 texto-leitura border outline-none resize-none leading-relaxed"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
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
                        className="text-[11px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1"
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

              <div className="pt-1">
                <label className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
                  <UserCheck
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--brand-primary)' }}
                  />
                  <span>Responsável por esta etapa</span>
                </label>
                <input
                  type="text"
                  value={etapa.responsavel}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].responsavel = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                  }}
                  className="w-full rounded-xl p-2.5 text-xs font-semibold border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                  required
                />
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
            className="font-bold text-xs uppercase tracking-wider"
            style={{ color: 'var(--brand-primary)' }}
          >
            3. Observações Finais do TM (Opcional)
          </h3>
        </div>
        <textarea
          rows={2}
          placeholder="Registre observações particulares desta revisão para ficar salvo no histórico..."
          value={formData.observacoesTM || ''}
          onChange={(e) =>
            setFormData({ ...formData, observacoesTM: e.target.value })
          }
          className="w-full rounded-xl p-2.5 texto-leitura border outline-none resize-none leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={gerandoVisualizacao}
          className="w-full py-4 px-4 rounded-2xl font-bold text-sm text-white transition-all shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60"
          style={{ backgroundColor: 'var(--brand-primary)' }}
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
          className="w-full py-3 px-4 rounded-xl font-bold text-xs border flex items-center justify-center gap-2"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>Atualizar Retorno da APR</span>
        </button>
      </div>
    </form>
  );
};
