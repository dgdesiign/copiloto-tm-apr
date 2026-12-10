import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileText,
  Layers,
  Loader2,
  MessageSquarePlus,
  Plus,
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
} from '../../core/rules/altoRiscoCatalog';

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
      equipeQtd: templateInicial?.equipeQtd || 2,
      origemArquivoCF: templateInicial?.origemArquivoCF,
      observacoesTM: templateInicial?.observacoesTM || '',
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

  useEffect(() => {
    setFormData(criarEstadoPadrao());
  }, [templateInicial]);

  // Monitoramento contínuo em tempo real a cada alteração digitada pelo TM
  const auditoriaAoVivo = useMemo(
    () => auditarAPRCompleta(formData),
    [formData]
  );

  const handleCorrigirRestanteAgora = () => {
    const corrigida = aplicarMelhoriasAutomaticas(formData, auditoriaAoVivo);
    setFormData(corrigida);
  };

  const calcularDiasAntecedencia = () => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataServ = new Date(`${formData.dataAtividade}T12:00:00`);
    const diffTempo = dataServ.getTime() - hoje.getTime();
    return Math.ceil(diffTempo / (1000 * 60 * 60 * 24));
  };

  const diasAntecedencia = calcularDiasAntecedencia();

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
    <form onSubmit={handleSubmit} className="space-y-4 text-slate-200">
      {/* Monitoramento Contínuo em Tempo Real */}
      <div
        className={`rounded-2xl p-4 border space-y-2.5 ${
          auditoriaAoVivo.pendencias.length === 0
            ? 'bg-emerald-950/35 border-emerald-500/40'
            : 'bg-amber-950/30 border-amber-500/40'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {auditoriaAoVivo.pendencias.length === 0 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              {auditoriaAoVivo.pendencias.length === 0
                ? 'Revisão Manual · 100% Conforme (DC-82 / DC-85)'
                : `Revisão Manual · ${auditoriaAoVivo.pendencias.length} ponto(s) monitorado(s)`}
            </h2>
          </div>

          {auditoriaAoVivo.pendencias.length > 0 && (
            <button
              type="button"
              onClick={handleCorrigirRestanteAgora}
              className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              <Wand2 className="w-3 h-3" />
              <span>Aplicar Correções</span>
            </button>
          )}
        </div>

        {auditoriaAoVivo.pendencias.length === 0 ? (
          <p className="text-xs text-emerald-200 leading-relaxed">
            {alteracoesAplicadas
              ? 'Todas as melhorias foram aplicadas com sucesso. Confira os campos abaixo e toque em Visualizar Versão Impressa.'
              : 'Todos os critérios obrigatórios estão atendidos. Você pode visualizar a versão impressa.'}
          </p>
        ) : (
          <ul className="space-y-1 text-xs text-amber-100">
            {auditoriaAoVivo.pendencias.map((p, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-400 font-bold">•</span>
                <span>{p.mensagem}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {diasAntecedencia < 15 && (
        <div className="p-3.5 rounded-2xl bg-sky-950/50 border border-sky-500/30 text-sky-200 text-xs leading-relaxed flex items-start gap-3">
          <CalendarClock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-white">
              Lembrete de planejamento ({diasAntecedencia} dias para o serviço):
            </strong>{' '}
            O ideal é enviar com 15 dias de antecedência, mas você pode
            visualizar e gerar o PDF normalmente.
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <FileText className="w-4 h-4 text-sky-400" />
          <h3 className="font-semibold text-xs text-sky-400 uppercase tracking-wider">
            1. Identificação do Serviço
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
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
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            >
              <option value="DC-85">DC-85 (Salão do Reino)</option>
              <option value="DC-83">DC-83 (Projeto / LDC)</option>
              <option value="DC-97">DC-97 (Manutenção)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Data Prevista
            </label>
            <input
              type="date"
              value={formData.dataAtividade}
              onChange={(e) =>
                setFormData({ ...formData, dataAtividade: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
              required
            />
          </div>
        </div>

        {formData.formulario === 'DC-83' && (
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Nome do Projeto (DC-83)
            </label>
            <input
              type="text"
              placeholder="Ex: Reforma da Cobertura - Salão do Reino"
              value={formData.nomeProjeto || ''}
              onChange={(e) =>
                setFormData({ ...formData, nomeProjeto: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Prédio / Local do Serviço
          </label>
          <input
            type="text"
            placeholder="Ex: Salão do Reino Central"
            value={formData.predio}
            onChange={(e) =>
              setFormData({ ...formData, predio: e.target.value })
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Descrição do Serviço
          </label>
          <input
            type="text"
            placeholder="Ex: Limpeza e higienização da caixa d'água"
            value={formData.servico}
            onChange={(e) =>
              setFormData({ ...formData, servico: e.target.value })
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs text-slate-400 mb-1">
              Preparado por (Encarregado)
            </label>
            <input
              type="text"
              placeholder="Nome do responsável"
              value={formData.encarregado}
              onChange={(e) =>
                setFormData({ ...formData, encarregado: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Equipe</label>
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
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Revisado por (TM)
            </label>
            <input
              type="text"
              placeholder="Seu nome como revisor (TM)"
              value={formData.revisadoPor || ''}
              onChange={(e) =>
                setFormData({ ...formData, revisadoPor: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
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
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-sky-500 outline-none"
            />
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <h3 className="font-semibold text-xs text-sky-400 uppercase tracking-wider">
              2. Etapas e Controles ({formData.etapas.length})
            </h3>
          </div>
          {formData.etapas.length < 12 && (
            <button
              type="button"
              onClick={adicionarEtapa}
              className="text-xs bg-sky-950 hover:bg-sky-900 border border-sky-800/60 text-sky-300 px-3 py-1.5 rounded-xl font-medium transition-colors flex items-center gap-1"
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
              className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                  Etapa {etapa.numero}
                </span>
                {formData.etapas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removerEtapa(idx)}
                    className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                    aria-label="Remover etapa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Etapa do serviço (o que será feito)
                </label>
                <textarea
                  rows={2}
                  value={etapa.etapaServico}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].etapaServico = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-sky-500 outline-none resize-none leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-rose-400 mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Perigos identificados (o que evitar)</span>
                </label>
                <textarea
                  rows={2}
                  value={etapa.perigos}
                  onChange={(e) => {
                    const novas = [...formData.etapas];
                    novas[idx].perigos = e.target.value;
                    setFormData({ ...formData, etapas: novas });
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-sky-500 outline-none resize-none leading-relaxed"
                  required
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-slate-900">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Medidas de controle aplicáveis</span>
                </label>

                {niveisAtivos.map((nivel) => (
                  <div key={nivel} className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-slate-300">
                        {LABELS_HIERARQUIA[nivel]}
                      </span>
                      {niveisAtivos.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            atualizarControle(idx, nivel, undefined)
                          }
                          className="text-[10px] text-slate-500 hover:text-rose-400"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={etapa.controles[nivel] || ''}
                      onChange={(e) =>
                        atualizarControle(idx, nivel, e.target.value)
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-xs text-white focus:border-sky-500 outline-none"
                      required
                    />
                  </div>
                ))}

                {niveisDisponiveis.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {niveisDisponiveis.map((nivel) => (
                      <button
                        key={nivel}
                        type="button"
                        onClick={() => atualizarControle(idx, nivel, '')}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{LABELS_HIERARQUIA[nivel]}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-1">
                  <UserCheck className="w-3.5 h-3.5 text-sky-400" />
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
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-sky-500 outline-none"
                  required
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="w-4 h-4 text-sky-400" />
          <h3 className="font-semibold text-xs text-sky-400 uppercase tracking-wider">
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
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-sky-500 outline-none resize-none leading-relaxed"
        />
      </div>

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={gerandoVisualizacao}
          className="w-full py-4 px-4 rounded-2xl font-bold text-sm bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-lg shadow-sky-950/50 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60"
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
          className="w-full py-3 px-4 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 flex items-center justify-center gap-2 transition-all"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>Atualizar Retorno da APR</span>
        </button>
      </div>
    </form>
  );
};
