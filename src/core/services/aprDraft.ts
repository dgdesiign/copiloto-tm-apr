import { APRFormData } from '../rules/schemaZod';

export const APR_DRAFT_STORAGE_KEY = 'copiloto_apr_rascunho';

export function carregarRascunhoAPR(): APRFormData | null {
  try {
    const salvo = localStorage.getItem(APR_DRAFT_STORAGE_KEY);
    if (!salvo) return null;

    const dados: unknown = JSON.parse(salvo);
    if (
      !dados ||
      typeof dados !== 'object' ||
      !('formulario' in dados) ||
      !['DC-85', 'DC-83', 'DC-97'].includes(String(dados.formulario)) ||
      !('etapas' in dados) ||
      !Array.isArray(dados.etapas)
    ) {
      return null;
    }

    return dados as APRFormData;
  } catch {
    return null;
  }
}

export function salvarRascunhoAPR(dados: APRFormData): boolean {
  try {
    localStorage.setItem(APR_DRAFT_STORAGE_KEY, JSON.stringify(dados));
    return true;
  } catch {
    return false;
  }
}

export function limparRascunhoAPR(): void {
  try {
    localStorage.removeItem(APR_DRAFT_STORAGE_KEY);
  } catch {
    // O formulário continua utilizável mesmo se o armazenamento estiver indisponível.
  }
}