import React, { useRef, useState } from 'react';
import {
  FileUp,
  PlusCircle,
  ShieldAlert,
  Loader2,
  Building2,
  Wrench,
  Zap,
  HardHat,
  Droplets,
  Flame,
  Mountain,
  Hammer,
  Truck,
  FlaskConical,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';

interface Props {
  onSelecionarTemplate: (template: Partial<APRFormData> | null) => void;
  onImportarArquivoCF: (file: File) => Promise<void>;
}

const ATIVIDADES_CRITICAS: Array<{
  titulo: string;
  descricao: string;
  template: Partial<APRFormData>;
  icone: typeof Building2;
}> = [
  {
    titulo: 'Trabalho em Altura',
    descricao: 'Escadas, telhados, andaimes, plataformas e SPQ',
    icone: Building2,
    template: { formulario: 'DC-85', servico: 'Trabalho em altura', tipoTelhado: 'nao_aplicavel', equipeQtd: 2, esbocosDC80: ['E2 — Proteção contra quedas em altura', 'E5 — Equipamento do SPQ', 'C10 — Insolação e desidratação'], etapas: [{ numero: 1, etapaServico: 'Isolar a área, inspecionar escada/SPQ e preparar plano de resgate.', perigos: 'Queda de altura acima de 1,80 m e queda de materiais.', controles: { engenharia: 'Ancoragem ou linha de vida homologada.', administrativo: 'Plano de resgate pronto e vigia externo.', epi: 'SPQ, capacete com jugular, calçado antiderrapante e protetor solar FPS 30 ou superior.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Espaços Confinados',
    descricao: "Caixas d'água, cisternas, forros fechados e valas",
    icone: Droplets,
    template: { formulario: 'DC-85', servico: 'Serviço em espaço confinado', acessoCaixaAgua: 'alcapao_forro', equipeQtd: 3, esbocosDC80: ['G4 — Segurança em espaços confinados'], etapas: [{ numero: 1, etapaServico: 'Avaliar ventilação, isolar acesso e posicionar vigia externo.', perigos: 'Atmosfera perigosa, soterramento ou resgate inadequado.', controles: { engenharia: 'Ventilação contínua e iluminação adequada.', administrativo: 'Permissão de entrada e plano de resgate antes do acesso.', epi: 'EPIs definidos pela avaliação do risco.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Energia Elétrica e LOTO',
    descricao: 'Bloqueio, sinalização e teste de energia zero',
    icone: Zap,
    template: { formulario: 'DC-85', servico: 'Manutenção elétrica com bloqueio/sinalização', equipeQtd: 2, esbocosDC80: ['A6 — Segurança com eletricidade', 'F2 — Bloqueio e sinalização'], etapas: [{ numero: 1, etapaServico: 'Desligar todas as fontes, aplicar cadeado LOTO e testar tensão zero.', perigos: 'Choque elétrico, arco elétrico e religamento acidental.', controles: { eliminacao: 'Desenergizar o circuito.', engenharia: 'Cadeado individual e etiqueta de bloqueio.', administrativo: 'Somente pessoa treinada pode aplicar ou retirar o bloqueio.', epi: 'Luvas isolantes, óculos e calçado isolante.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Trabalhos a Quente',
    descricao: 'Solda, corte, esmerilhamento e brigada',
    icone: Flame,
    template: { formulario: 'DC-85', servico: 'Trabalho a quente — solda, corte ou esmerilhamento', equipeQtd: 2, esbocosDC80: ['G9 — Autorização para trabalho a quente', 'G3 — Relatório do brigadista'], etapas: [{ numero: 1, etapaServico: 'Isolar combustíveis, instalar proteção e confirmar autorização.', perigos: 'Incêndio, explosão, faíscas e fumos metálicos.', controles: { engenharia: 'Proteção de área e ventilação localizada.', administrativo: 'Autorização G9, brigadista G3 e inspeção pós-serviço.', epi: 'Óculos de solda, luvas, avental e proteção respiratória adequada.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Escavações e Valas',
    descricao: 'Abertura, contenção e acesso seguro',
    icone: Mountain,
    template: { formulario: 'DC-85', servico: 'Escavação e abertura de vala', equipeQtd: 2, esbocosDC80: ['A2 — Seu local de trabalho é seguro?', 'J1 — Organização do local'], etapas: [{ numero: 1, etapaServico: 'Localizar utilidades, sinalizar a área e escorar as paredes.', perigos: 'Soterramento, queda de objetos e choque em utilidades.', controles: { eliminacao: 'Evitar entrada na vala quando houver contenção inadequada.', engenharia: 'Escoramento ou talude conforme profundidade.', administrativo: 'Isolar área e consultar plantas das utilidades.', epi: 'Capacete, calçado de segurança e luvas.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Serviços de Demolição',
    descricao: 'Remoção de estruturas e controle de entulho',
    icone: Hammer,
    template: { formulario: 'DC-85', servico: 'Demolição controlada', equipeQtd: 2, esbocosDC80: ['A2 — Seu local de trabalho é seguro?', 'J1 — Limpeza e organização'], etapas: [{ numero: 1, etapaServico: 'Isolar área, retirar materiais soltos e definir sequência de demolição.', perigos: 'Colapso de estrutura, partículas, poeira e objetos em queda.', controles: { engenharia: 'Barricadas, contenção de entulho e estrutura analisada.', administrativo: 'Ninguém permanece abaixo da área de demolição.', epi: 'Capacete, proteção ocular, PFF2/PFF3 e luvas.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Içamento de Cargas',
    descricao: 'Equipamentos pesados e movimentos suspensos',
    icone: Truck,
    template: { formulario: 'DC-85', servico: 'Içamento de carga ou equipamento pesado', equipeQtd: 3, esbocosDC80: ['A2 — Seu local de trabalho é seguro?'], etapas: [{ numero: 1, etapaServico: 'Inspecionar equipamento de içamento e isolar a zona suspensa.', perigos: 'Queda da carga, tombamento e esmagamento.', controles: { eliminacao: 'Evitar pessoas na trajetória da carga.', engenharia: 'Equipamento inspecionado, capacidade compatível e sinalização.', administrativo: 'Sinaleiro dedicado e plano de movimentação.', epi: 'Capacete, luvas e calçado de segurança.' }, responsavel: 'DEFINIR NOME' }] },
  },
  {
    titulo: 'Produtos Químicos',
    descricao: 'Solventes, alta pressão e manuseio perigoso',
    icone: FlaskConical,
    template: { formulario: 'DC-85', servico: 'Manuseio de produtos químicos, solventes ou alta pressão', equipeQtd: 2, esbocosDC80: ['D4 — Produtos químicos', 'D2 — Máscaras respiratórias'], etapas: [{ numero: 1, etapaServico: 'Conferir rótulos, FDS, contenção e EPIs antes da abertura dos recipientes.', perigos: 'Inalação, contato com pele/olhos e reação química.', controles: { substituicao: 'Usar produto menos perigoso aprovado.', engenharia: 'Ventilação e contenção contra vazamentos.', administrativo: 'Nunca misturar produtos; manter FDS disponível.', epi: 'Óculos, luvas impermeáveis e proteção respiratória indicada pela FDS.' }, responsavel: 'DEFINIR NOME' }] },
  },
];

export const TelaSelecaoAltoRisco: React.FC<Props> = ({
  onSelecionarTemplate,
  onImportarArquivoCF,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importando, setImportando] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportando(true);
    try {
      await onImportarArquivoCF(file);
    } finally {
      setImportando(false);
      e.target.value = '';
    }
  };

  const getIconeFicha = (id: string) => {
    if (id === 'CAIXA_AGUA') return Droplets;
    if (id === 'TELHADO_ALTURA') return Building2;
    if (id === 'ELETRICA') return Zap;
    return HardHat;
  };

  return (
    <div className="space-y-5">
      {/* Bloco Principal Estilo Portal LDC Brasil */}
      <div
        className="rounded-3xl p-5 shadow-md text-white space-y-3"
        style={{ backgroundColor: 'var(--brand-primary)' }}
      >
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 shrink-0" />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              Operação e Manutenção · LDC Brasil
            </span>
            <h2 className="text-base font-bold leading-snug">
              Revisão de APR da Comissão (CF)
            </h2>
          </div>
        </div>

        <p className="texto-leitura opacity-95 leading-relaxed">
          Anexe o PDF da APR recebida da Comissão de Funcionamento para auditar
          etapa por etapa com base no manual <strong>DC-82</strong>, aplicar
          melhorias automáticas e conferir a impressão antes de enviar.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={importando}
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-3.5 px-4 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-all active:scale-[0.99] disabled:opacity-70"
        >
          {importando ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-sky-700" />
              <span>Lendo e auditando APR...</span>
            </>
          ) : (
            <>
              <FileUp className="w-5 h-5 text-sky-700" />
              <span>Importar PDF da APR (DC-85 / DC-83)</span>
            </>
          )}
        </button>
      </div>

      {/* Modelos Prontos por Atividade */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Wrench
              className="w-4 h-4"
              style={{ color: 'var(--brand-primary)' }}
            />
            <span>Modelos Prontos de Alto Risco</span>
          </h3>
          <span className="text-xs opacity-70">Base DC-82 / DC-85</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ATIVIDADES_CRITICAS.map((item) => {
            const Icone = item.icone;
            return (
              <button
                key={item.titulo}
                type="button"
                onClick={() => onSelecionarTemplate(structuredClone(item.template))}
                className="text-left rounded-2xl p-4 border shadow-sm hover:shadow-md transition-all flex items-start gap-3 active:scale-[0.99]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="p-2.5 rounded-xl text-white shrink-0"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Icone className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-sm leading-snug">
                    {item.titulo}
                  </p>
                  <p className="texto-leitura opacity-80 leading-snug">
                    {item.descricao}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSelecionarTemplate(null)}
          className="w-full py-3.5 px-4 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-all"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <PlusCircle
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <span>Criar Nova APR em Branco (DC-85 / DC-83)</span>
        </button>
      </div>
    </div>
  );
};
