import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  FileUp,
  FilePlus2,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';

interface Props {
  rascunhoAtivo: boolean;
  erroImportacao?: string;
  onContinuarRascunho: () => void;
  onIniciarNova: () => void;
  onImportarArquivoCF: (file: File) => Promise<void>;
  onImportarTextoCF: (texto: string) => Promise<void>;
}

export const TelaSelecaoAltoRisco: React.FC<Props> = ({
  rascunhoAtivo,
  erroImportacao,
  onContinuarRascunho,
  onIniciarNova,
  onImportarArquivoCF,
  onImportarTextoCF,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mostrarImportacao, setMostrarImportacao] = useState(false);
  const [textoColado, setTextoColado] = useState('');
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

  const handleImportarTexto = async () => {
    if (!textoColado.trim()) return;
    setImportando(true);
    try {
      await onImportarTextoCF(textoColado);
    } finally {
      setImportando(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 py-5">
      {rascunhoAtivo && (
        <div
          className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <div>
            <p className="text-sm font-semibold">Há um rascunho salvo neste dispositivo.</p>
            <p className="mt-0.5 text-[13px]" style={{ color: 'var(--text-secondary)' }}>Continue de onde parou ou inicie uma nova APR.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onContinuarRascunho}
              className="rz-btn rz-btn-primary"
            >
              <RotateCcw className="h-4 w-4" />
              Continuar rascunho salvo
            </button>
            <button
              type="button"
              onClick={onIniciarNova}
              className="rz-btn rz-btn-secondary"
            >
              Iniciar nova
            </button>
          </div>
        </div>
      )}

      <header className="space-y-2 py-4 text-center">
        <p className="text-[13px] font-semibold tracking-wide" style={{ color: 'var(--brand-primary)' }}>
          Risco Zero · Planejamento seguro
        </p>
        <h2 className="rz-page-title tracking-tight">
          Como deseja começar?
        </h2>
        <p className="mx-auto max-w-2xl text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Avalie uma APR recebida da Comissão de Funcionamento ou prepare uma nova análise passo a passo.
        </p>
      </header>

      {!mostrarImportacao ? (
        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => setMostrarImportacao(true)}
            className="rz-home-card group min-h-56 rounded-3xl border p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <span className="mb-5 inline-flex rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--brand-primary)' }}>
              <ClipboardCheck className="h-8 w-8" strokeWidth={1.75} />
            </span>
            <span className="rz-section-title block">Avaliar APR da CF</span>
            <span className="mt-2 block text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Importe um PDF ou JSON, ou cole o conteúdo JSON recebido, para revisar os pontos de melhoria.
            </span>
          </button>

          <button
            type="button"
            onClick={onIniciarNova}
            className="rz-home-card group min-h-56 rounded-3xl border p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <span className="mb-5 inline-flex rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--brand-primary)' }}>
              <FilePlus2 className="h-8 w-8" strokeWidth={1.75} />
            </span>
            <span className="rz-section-title block">Criar Nova APR do Zero</span>
            <span className="mt-2 block text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Abra o assistente guiado para selecionar os riscos e montar uma base com quatro etapas.
            </span>
          </button>
        </div>
      ) : (
        <section
          className="space-y-4 rounded-3xl border p-5 shadow-sm sm:p-7"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="rz-section-title">Avaliar APR da CF</h3>
              <p className="mt-1 text-[13px]" style={{ color: 'var(--text-secondary)' }}>Envie um PDF/JSON ou cole uma APR em JSON.</p>
            </div>
            <button
              type="button"
              onClick={() => setMostrarImportacao(false)}
              className="rz-btn rz-btn-secondary"
            >
              <ArrowLeft className="mr-1 inline h-4 w-4" />
              Voltar
            </button>
          </div>

          {erroImportacao && (
            <div
              role="alert"
              className="rounded-xl border px-3 py-2 text-sm font-medium"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: '#dc2626',
                color: 'var(--text-primary)',
              }}
            >
              {erroImportacao}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf,application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={importando}
            onClick={() => fileInputRef.current?.click()}
            className="rz-btn rz-btn-primary w-full"
          >
            {importando ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileUp className="h-5 w-5" />}
            {importando ? 'Lendo e auditando APR...' : 'Selecionar PDF ou JSON'}
          </button>

          <div className="flex items-center gap-3 text-[13px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            <span className="h-px flex-1" style={{ backgroundColor: 'var(--border-color)' }} />
            ou cole o conteúdo JSON
            <span className="h-px flex-1" style={{ backgroundColor: 'var(--border-color)' }} />
          </div>
          <textarea
            rows={6}
            value={textoColado}
            onChange={(e) => setTextoColado(e.target.value)}
            placeholder='Cole aqui o JSON da APR recebido da congregação...'
            className="min-h-36 w-full rounded-xl border p-3 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            disabled={importando || !textoColado.trim()}
            onClick={handleImportarTexto}
            className="rz-btn rz-btn-secondary w-full"
          >
            <Upload className="h-4 w-4" />
            Importar conteúdo colado
          </button>
        </section>
      )}
    </div>
  );
};
