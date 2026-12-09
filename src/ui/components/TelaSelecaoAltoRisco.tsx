import React, { useState } from 'react';
import {
  Sun,
  Home,
  Ruler,
  Droplets,
  Hammer,
  Zap,
  ChevronRight,
  ShieldCheck,
  FilePlus2,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';
import {
  CATALOGO_COMPLETO_ALTO_RISCO,
  TEMPLATES_SOLAR,
} from '../../core/rules/templatesAltoRisco';

interface SelecaoProps {
  onSelecionarTemplate: (template: Partial<APRFormData> | null) => void;
}

export const TelaSelecaoAltoRisco: React.FC<SelecaoProps> = ({
  onSelecionarTemplate,
}) => {
  const [mostrarOpcoesSolar, setMostrarOpcoesSolar] = useState(false);

  const cardsAtividades = [
    {
      id: 'SOLAR',
      Icone: Sun,
      titulo: 'Sistema Fotovoltaico (Solar)',
      subtitulo: 'Inversor Padrão (String) ou Microinversores',
      destaque: true,
    },
    {
      id: 'TELHADO_GERAL',
      Icone: Home,
      titulo: 'Telhado e Estrutura',
      subtitulo: 'Telhas, vigas, lajes e linha de vida',
    },
    {
      id: 'CALHAS_BEIRAIS',
      Icone: Ruler,
      titulo: 'Calhas e Beirais',
      subtitulo: 'Limpeza, vedação e acesso em bordas',
    },
    {
      id: 'CAIXA_DAGUA',
      Icone: Droplets,
      titulo: "Caixa d'Água e Reservatório",
      subtitulo: 'Espaço confinado, vigia e sanitização',
    },
    {
      id: 'FORRO',
      Icone: Hammer,
      titulo: 'Forro e Entreforro',
      subtitulo: 'Acesso interno, pranchas e poeira',
    },
    {
      id: 'INSTALACOES_ELETRICAS',
      Icone: Zap,
      titulo: 'Instalações Elétricas',
      subtitulo: 'Quadros, circuitos e bloqueio LOTO',
    },
  ];

  const handleEscolha = (id: string) => {
    if (id === 'SOLAR') {
      setMostrarOpcoesSolar(!mostrarOpcoesSolar);
      return;
    }

    const encontrado = CATALOGO_COMPLETO_ALTO_RISCO.find(
      (item) => item.id === id
    );
    if (encontrado) {
      onSelecionarTemplate(encontrado);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-sky-950 border border-sky-800/50 text-sky-400 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">
            Atividades de Alto Risco
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Toque no serviço planejado (recomendado 15 dias antes). Etapas,
            perigos, controles e esboços do DC-80 carregam pré-prontos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {cardsAtividades.map(({ id, Icone, titulo, subtitulo, destaque }) => (
          <div key={id} className="space-y-2">
            <button
              type="button"
              onClick={() => handleEscolha(id)}
              className={`w-full text-left p-4 rounded-2xl border transition-all active:scale-[0.99] flex items-center gap-4 ${
                destaque
                  ? 'bg-slate-900/90 border-sky-500/40 hover:border-sky-400'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div
                className={`p-3 rounded-xl border shrink-0 ${
                  destaque
                    ? 'bg-sky-950/80 border-sky-700/50 text-sky-400'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <Icone className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-white truncate">
                  {titulo}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 truncate">
                  {subtitulo}
                </div>
              </div>

              <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
            </button>

            {id === 'SOLAR' && mostrarOpcoesSolar && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-4 pr-1 py-1">
                <button
                  type="button"
                  onClick={() => onSelecionarTemplate(TEMPLATES_SOLAR.STRING)}
                  className="p-3.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-500/60 text-left space-y-1 transition-colors"
                >
                  <div className="text-xs font-semibold text-sky-400">
                    1. Inversor Padrão (String)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Inversor de parede e String Box CC/CA
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSelecionarTemplate(TEMPLATES_SOLAR.MICRO)}
                  className="p-3.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-500/60 text-left space-y-1 transition-colors"
                >
                  <div className="text-xs font-semibold text-sky-400">
                    2. Microinversores
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Fixados sob os módulos e cabo tronco CA
                  </div>
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Opção para criar APR personalizada do zero */}
        <button
          type="button"
          onClick={() => onSelecionarTemplate(null)}
          className="w-full text-left p-4 rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 hover:bg-slate-900 transition-all flex items-center gap-4 mt-1"
        >
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 shrink-0">
            <FilePlus2 className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-slate-200">
              Nova APR Personalizada
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Iniciar formulário em branco (DC-85, DC-83 ou DC-97)
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-600 shrink-0" />
        </button>
      </div>
    </div>
  );
};
