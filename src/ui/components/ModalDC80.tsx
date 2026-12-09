import React from 'react';
import { BookOpen, Check, X } from 'lucide-react';
import { EsbocoDC80 } from '../../core/rules/dc80Catalog';

interface ModalDC80Props {
  esboco: EsbocoDC80 | null;
  onFechar: () => void;
}

export const ModalDC80: React.FC<ModalDC80Props> = ({ esboco, onFechar }) => {
  if (!esboco) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 pb-3.5 gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-950 border border-sky-800/50 text-sky-400 shrink-0 mt-0.5">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-sky-400 mb-0.5">
                Esboço DC-80 · {esboco.codigo}
              </span>
              <h3 className="text-base font-semibold text-white leading-snug">
                {esboco.titulo}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onFechar}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white transition-colors"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Pontos principais para repassar à equipe:
          </p>
          <ul className="space-y-2">
            {esboco.resumoCampo.map((regra, index) => (
              <li
                key={index}
                className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800/90 text-sm text-slate-200 leading-relaxed"
              >
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                <span>{regra}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={onFechar}
          className="w-full py-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition-colors"
        >
          Concluir leitura
        </button>
      </div>
    </div>
  );
};
