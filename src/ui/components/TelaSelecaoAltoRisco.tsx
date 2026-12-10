import React, { useRef, useState } from 'react';
import {
  Sun,
  Home,
  Ruler,
  Droplets,
  Hammer,
  Zap,
  ChevronRight,
  FilePlus2,
  FileUp,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';
import {
  CATALOGO_COMPLETO_ALTO_RISCO,
  TEMPLATES_SOLAR,
} from '../../core/rules/templatesAltoRisco';

interface SelecaoProps {
  onSelecionarTemplate: (template: Partial<APRFormData> | null) => void;
  onImportarArquivoCF: (file: File) => Promise<void>;
}

export const TelaSelecaoAltoRisco: React.FC<SelecaoProps> = ({
  onSelecionarTemplate,
  onImportarArquivoCF,
}) => {
  const [mostrarOpcoesSolar, setMostrarOpcoesSolar] = useState(false);
  const [importandoCF, setImportandoCF] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cardsAtividades = [
    {
      id: 'SOLAR',
      Icone: Sun,
      titulo: 'Sistema Fotovoltaico',
      subtitulo: 'String ou Microinversores',
      corIcone: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    },
    {
      id: 'TELHADO_GERAL',
      Icone: Home,
      titulo: 'Telhado e Estrutura',
      subtitulo: 'Telhas, vigas e linha de vida',
      corIcone: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
    },
    {
      id: 'CALHAS_BEIRAIS',
      Icone: Ruler,
      titulo: 'Calhas e Beirais',
      subtitulo: 'Limpeza, vedação e bordas',
      corIcone: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
    },
    {
      id: 'CAIXA_DAGUA',
      Icone: Droplets,
      titulo: "Caixa d'Água e Reservatório",
      subtitulo: 'Espaço confinado e vigia',
      corIcone: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    },
    {
      id: 'FORRO',
      Icone: Hammer,
      titulo: 'Forro e Entreforro',
      subtitulo: 'Acesso interno e pranchas',
      corIcone: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
    },
    {
      id: 'INSTALACOES_ELETRICAS',
      Icone: Zap,
      titulo: 'Instalações Elétricas',
      subtitulo: 'Quadros e bloqueio LOTO',
      corIcone: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    },
  ];

  const handleEscolha = (id: string) => {
    if (id === 'SOLAR') {
      setMostrarOpcoesSolar((prev) => !prev);
      return;
    }

    const encontrado = CATALOGO_COMPLETO_ALTO_RISCO.find(
      (item) => item.id === id
    );
    if (encontrado) {
      onSelecionarTemplate(encontrado);
    }
  };

  const handleSelecionarPDF = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportandoCF(true);
    try {
      await onImportarArquivoCF(file);
    } finally {
      setImportandoCF(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onSelecionarTemplate(null)}
        className="w-full text-left p-4 rounded-2xl border border-sky-500/40 bg-gradient-to-br from-slate-900 to-slate-900/80 hover:border-sky-400 transition-all active:scale-[0.99] flex items-center gap-3.5 shadow-lg shadow-sky-950/20"
      >
        <div className="p-3 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 shrink-0">
          <FilePlus2 className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm text-white">
            Nova APR Personalizada
          </div>
          <div className="text-xs text-slate-400 mt-0.5">
            Criar formulário do zero (DC-85, DC-83 ou DC-97)
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-sky-400 shrink-0" />
      </button>

      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleSelecionarPDF}
          className="hidden"
        />
        <button
          type="button"
          disabled={importandoCF}
          onClick={() => fileInputRef.current?.click()}
          className="w-full text-left p-4 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 to-emerald-950/20 hover:border-emerald-400 transition-all active:scale-[0.99] flex items-center gap-3.5 shadow-lg shadow-emerald-950/20 disabled:opacity-60"
        >
          <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
            {importandoCF ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <FileUp className="w-6 h-6" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-sm text-white">
              {importandoCF
                ? 'Lendo PDF da Comissão...'
                : 'Analisar APR enviada pela CF'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Importar PDF (DC-85 ou DC-83) da Comissão para revisar e apontar melhorias
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-emerald-400 shrink-0" />
        </button>
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center gap-2 px-1">
          <ShieldAlert className="w-4 h-4 text-sky-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Modelos Rápidos · Alto Risco
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {cardsAtividades.map(({ id, Icone, titulo, subtitulo, corIcone }) => {
            const ativoSolar = id === 'SOLAR' && mostrarOpcoesSolar;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleEscolha(id)}
                className={`text-left p-3.5 rounded-2xl border transition-all active:scale-[0.98] flex flex-col justify-between min-h-[124px] ${
                  ativoSolar
                    ? 'bg-slate-900 border-amber-400/70 ring-1 ring-amber-400/30'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className={`p-2.5 rounded-xl border ${corIcone}`}>
                    <Icone className="w-5 h-5" />
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-slate-500 transition-transform ${
                      ativoSolar ? 'rotate-90 text-amber-400' : ''
                    }`}
                  />
                </div>

                <div className="mt-3">
                  <div className="font-semibold text-[13px] text-white leading-snug">
                    {titulo}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-tight">
                    {subtitulo}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {mostrarOpcoesSolar && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelecionarTemplate(TEMPLATES_SOLAR.STRING)}
              className="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/40 hover:border-amber-400 text-left space-y-1 transition-all active:scale-[0.99]"
            >
              <div className="text-xs font-bold text-amber-400">
                1. Inversor Padrão (String)
              </div>
              <div className="text-[11px] text-slate-400">
                Inversor de parede e String Box CC/CA
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelecionarTemplate(TEMPLATES_SOLAR.MICRO)}
              className="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/40 hover:border-amber-400 text-left space-y-1 transition-all active:scale-[0.99]"
            >
              <div className="text-xs font-bold text-amber-400">
                2. Microinversores
              </div>
              <div className="text-[11px] text-slate-400">
                Fixados sob os módulos e cabo tronco CA
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
