import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EsbocoDC80 } from '../../core/rules/dc80Catalog';

interface ModalProps {
  esboco: EsbocoDC80 | null;
  onFechar: () => void;
}

const CONTEUDO_INTEGRA_DC80: Record<
  string,
  {
    objetivo: string;
    topicos: string[];
    perguntasEquipe: string[];
  }
> = {
  A2: {
    objetivo:
      'Garantir que o local de trabalho esteja inspecionado, isolado e livre de riscos antes de iniciar qualquer tarefa.',
    topicos: [
      '1. Inspeção prévia: Antes de começar, caminhe pelo local procurando pisos molhados, desníveis, fiação exposta, materiais soltos ou risco de queda de objetos.',
      '2. Isolamento e sinalização: Delimite a área com cones, fitas ou barreiras físicas para impedir a entrada de pessoas não envolvidas na atividade.',
      '3. Iluminação e ventilação: Certifique-se de que o ambiente tenha iluminação suficiente e circulação de ar adequada.',
      '4. Critério de parada: Se surgir qualquer condição insegura durante o serviço, pare imediatamente e comunique o encarregado.',
    ],
    perguntasEquipe: [
      'Todos os membros da equipe sabem quais são os principais perigos desta etapa?',
      'A área abaixo e ao redor está isolada para proteger terceiros?',
    ],
  },
  E1: {
    objetivo:
      'Prevenir quedas e tombamentos no uso de escadas portáteis de abrir ou de encosto.',
    topicos: [
      '1. Escolha correta: Use escada de fibra de vidro (não condutiva) sempre que houver proximidade com circuitos elétricos. Verifique sapatas antiderrapantes, degraus e travas antes de subir.',
      '2. Posicionamento (regra 4 para 1): Para escadas de encosto, afaste a base 1 metro para cada 4 metros de altura e ultrapasse em pelo menos 1 metro o ponto de apoio superior.',
      '3. Amarração e apoio: Amarre a escada no topo e na base ou mantenha um ajudante segurando a base durante todo o acesso.',
      '4. Três pontos de contato: Suba e desça de frente para a escada, mantendo sempre duas mãos e um pé (ou dois pés e uma mão) apoiados. Nunca suba carregando ferramentas pesadas nas mãos.',
    ],
    perguntasEquipe: [
      'A escada está apoiada em piso firme, nivelado e devidamente amarrada?',
      'Alguém está tentando alcançar locais longe demais sem reposicionar a escada?',
    ],
  },
  E2: {
    objetivo:
      'Estabelecer barreiras coletivas e individuais para qualquer atividade acima de 1,80 metro de altura.',
    topicos: [
      '1. Prioridade coletiva: Sempre que possível, elimine o trabalho em altura ou utilize plataformas e andaimes com guarda-corpo completo.',
      '2. Superfícies frágeis: Nunca pise diretamente sobre telhas de fibrocimento, vidro ou placas de forro. Instale tábuas ou passarelas travadas sobre a estrutura.',
      '3. Sistema de Proteção contra Quedas (SPQ): Utilize cinto tipo paraquedista conectado a linha de vida ou ponto de ancoragem estrutural acima da linha da cintura.',
      '4. Plano de resgate e clima: Nunca trabalhe em altura sob chuva, vento forte ou raios, e mantenha definido como será feito o resgate rápido em caso de suspensão.',
    ],
    perguntasEquipe: [
      'Onde está o ponto de ancoragem testado para cada voluntário em altura?',
      'Se alguém ficar suspenso no cinto, como faremos o resgate imediato?',
    ],
  },
  E3: {
    objetivo:
      'Assegurar montagem estável, nivelada e segura de andaimes tubulares ou fachadeiros.',
    topicos: [
      '1. Base firme e travamento: Apoie as sapatas sobre piso nivelado e resistente. Se houver rodízios, trave todos antes de subir e nunca mova o andaime com pessoas em cima.',
      '2. Forração completa: Preencha toda a plataforma de trabalho com pranchões metálicos ou de madeira sem vãos e devidamente travados.',
      '3. Guarda-corpo e rodapé: Instale guarda-corpo superior (1,20 m), intermediário (0,70 m) e rodapé (0,20 m) em todo o perímetro.',
      '4. Acesso interno: Utilize a escada incorporada do próprio andaime, nunca escalando pelas travessas laterais.',
    ],
    perguntasEquipe: [
      'As travas diagonais, o guarda-corpo e o rodapé estão instalados?',
    ],
  },
  E5: {
    objetivo:
      'Inspecionar, vestir e ancorar corretamente o Sistema de Proteção contra Quedas (SPQ).',
    topicos: [
      '1. Inspeção pré-uso: Verifique fitas, costuras, argolas metálicas e mosquetões do cinto paraquedista e do talabarte/trava-quedas. Descarte imediatamente se houver cortes, desgaste ou acionamento anterior.',
      '2. Ajuste ao corpo: Vista o cinto ajustando firmemente as fitas das pernas e do peito, posicionando a argola dorsal entre as escápulas.',
      '3. Fator de queda: Ancore o talabarte ou trava-quedas sempre acima do nível do ombro para reduzir a distância de queda livre.',
      '4. Talabarte duplo: Ao se deslocar em estruturas, mantenha sempre pelo menos um gancho conectado antes de soltar o outro.',
    ],
    perguntasEquipe: [
      'Todos inspecionaram suas costuras e mosquetões antes de vestir o cinto?',
    ],
  },
  G4: {
    objetivo:
      'Controlar riscos atmosféricos, de acesso e de resgate em reservatórios, cisternas e espaços confinados.',
    topicos: [
      '1. Identificação e ventilação: Abra todas as tampas e escotilhas com antecedência para renovar o ar antes da entrada.',
      '2. Vigia externo obrigatório: Nunca entre sozinho em caixa d’água, cisterna ou entreforro fechado. Um vigia deve permanecer do lado de fora em contato visual ou verbal contínuo.',
      '3. Produtos químicos no interior: Evite usar solventes ou cloro concentrado sem ventilação forçada e respirador adequado, pois vapores se acumulam rapidamente em espaços fechados.',
      '4. Resgate sem entrada precipitada: Em emergência, o vigia aciona o socorro e utiliza meios externos de resgate sem entrar sem equipamento.',
    ],
    perguntasEquipe: [
      'Quem está designado como vigia externo exclusivo durante o acesso?',
    ],
  },
  D2: {
    objetivo:
      'Selecionar, ajustar e conservar respiradores e máscaras contra poeiras e vapores.',
    topicos: [
      '1. Filtro correto para o risco: Use PFF2 para poeiras, lixamento e mofo; use respirador semifacial com cartucho químico específico para vapores de tintas, solventes ou cloro.',
      '2. Teste de vedação: Ajuste o clipe nasal e os elásticos. Barba ou pelos faciais impedem a vedação adequada do respirador.',
      '3. Substituição e guarda: Troque o filtro ao sentir odor, gosto do produto ou dificuldade para respirar. Guarde em saco limpo e fechado após o uso.',
    ],
    perguntasEquipe: [
      'O respirador escolhido protege contra o agente específico desta tarefa?',
    ],
  },
  D4: {
    objetivo:
      'Prevenir queimaduras, intoxicação e incêndios no manuseio de produtos químicos.',
    topicos: [
      '1. Ficha de Dados de Segurança (FDS): Tenha a FDS do produto disponível no local e repasse os riscos e primeiros socorros antes de abrir a embalagem.',
      '2. Nunca misture produtos: Jamais misture água sanitária/cloro com outros produtos de limpeza, ácidos ou amônia, pois libera gases altamente tóxicos.',
      '3. Embalagem rotulada: Nunca transfira produtos químicos para garrafas de bebida ou recipientes sem rótulo de identificação.',
      '4. Proteção individual: Utilize luvas impermeáveis (nitrílicas ou PVC), óculos de ampla visão e avental conforme indicado na FDS.',
    ],
    perguntasEquipe: [
      'A FDS do produto está no local e todos conhecem a diluição correta?',
    ],
  },
  J1: {
    objetivo:
      'Manter áreas de circulação, ferramentas e resíduos organizados durante e após o serviço.',
    topicos: [
      '1. Organização contínua: Guarde ferramentas em bolsas ou caixas quando não estiverem em uso; não deixe cabos ou mangueiras atravessando passagens.',
      '2. Descarte adequado: Recolha sobras de materiais, embalagens e entulho em sacos resistentes ao final de cada etapa.',
      '3. Conferência final: Antes de liberar o ambiente para uso da congregação, verifique se não ficaram ferramentas em locais altos ou conexões abertas.',
    ],
    perguntasEquipe: [
      'O local ficou totalmente limpo, seguro e desobstruído após o término?',
    ],
  },
  J2: {
    objetivo:
      'Eliminar condições que causam escorregões, tropeços e quedas no mesmo nível.',
    topicos: [
      '1. Pisos molhados ou lisos: Sinalize áreas lavadas e use calçado de segurança com solado antiderrapante.',
      '2. Cabos e extensões: Passe extensões elétricas pelo alto ou protegidas nas laterais dos corredores.',
      '3. Transporte de cargas: Não carregue volumes que bloqueiem a visão dos degraus ou do piso à frente.',
    ],
    perguntasEquipe: [
      'Os caminhos de acesso e transporte de materiais estão livres de obstáculos?',
    ],
  },
};

export const ModalDC80: React.FC<ModalProps> = ({ esboco, onFechar }) => {
  const [verNaIntegra, setVerNaIntegra] = useState(false);

  useEffect(() => {
    setVerNaIntegra(false);
  }, [esboco]);

  if (!esboco) return null;

  const codigoLimpo = esboco.codigo.trim().toUpperCase();
  const integra = CONTEUDO_INTEGRA_DC80[codigoLimpo];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <BookOpen className="w-3.5 h-3.5" />
              <span>DC-80 · Esboço {esboco.codigo}</span>
            </span>
            <h3 className="text-base font-bold text-white leading-snug pt-1">
              {esboco.titulo}
            </h3>
          </div>
          <button
            type="button"
            onClick={onFechar}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Resumo Prático para a Equipe
            </p>
            <p>{esboco.resumo}</p>
          </div>

          {integra && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setVerNaIntegra((prev) => !prev)}
                className="w-full py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-sky-300 font-semibold text-xs flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-400" />
                  <span>
                    {verNaIntegra
                      ? 'Ocultar Esboço na Íntegra'
                      : 'Abrir Esboço na Íntegra'}
                  </span>
                </span>
                {verNaIntegra ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {verNaIntegra && (
                <div className="bg-slate-950 border border-sky-500/30 rounded-2xl p-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                      Objetivo do Esboço {esboco.codigo}
                    </p>
                    <p className="text-slate-200">{integra.objetivo}</p>
                  </div>

                  <div className="space-y-2 border-t border-slate-800 pt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                      Diretrizes Completas
                    </p>
                    {integra.topicos.map((topico, idx) => (
                      <p key={idx} className="text-slate-300 leading-relaxed">
                        {topico}
                      </p>
                    ))}
                  </div>

                  <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Perguntas para Recapiular antes de Começar
                    </p>
                    {integra.perguntasEquipe.map((perg, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span className="text-slate-200">{perg}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Repasse este esboço com toda a equipe antes de iniciar a etapa
            correspondente.
          </span>
        </div>

        <button
          type="button"
          onClick={onFechar}
          className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition-colors"
        >
          Concluir Leitura
        </button>
      </div>
    </div>
  );
};
