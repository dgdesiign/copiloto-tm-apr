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
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';
import { CATALOGO_ALTO_RISCO } from '../../core/rules/altoRiscoCatalog';

interface Props {
  onSelecionarTemplate: (template: Partial<APRFormData> | null) => void;
  onImportarArquivoCF: (file: File) => Promise<void>;
}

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
          {CATALOGO_ALTO_RISCO.map((item) => {
            const Icone = getIconeFicha(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onSelecionarTemplate(structuredClone(item.templateAPR))
                }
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
                    {item.nomeFicha}
                  </p>
                  <p className="texto-leitura opacity-80 leading-snug">
                    {item.descricaoCurta}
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
