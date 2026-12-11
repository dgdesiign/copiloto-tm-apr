export const LIMITE_TEXTO_PDF = {
  etapaServico: 480,
  perigos: 240,
  controles: 320,
} as const;

export function higienizarRedacaoAPR(texto: string): string {
  return texto
    .replace(/—\s*([a-zà-ÿ])/g, (_match, letra: string) => '— ' + letra.toUpperCase())
    .replace(/(\d),\s+(\d)/g, '$1,$2')
    .replace(/(["“])\s+([A-Za-zÀ-ÿ])/g, '$1$2');
}

export function compactarRedacaoAPR(texto: string): string {
  return higienizarRedacaoAPR(texto)
    .replace(/Somente pessoas com devido treinamento em/gi, 'Equipe treinada em')
    .replace(/Inspecionar visualmente os materiais, escada, cinto/gi, 'Inspecionar escada, cinto e materiais')
    .replace(/Remover as telhas em dupla e sempre trabalhar em dois ou mais voluntários/gi, 'Remover telhas em dupla')
    .replace(/Protetor ou bloqueador solar FPS 30 ou superior, camisa de manga comprida, proteção de pescoço\/nuca e óculos com proteção UV/gi, 'Protetor solar FPS 30+, manga longa, proteção nuca e óculos UV')
    .replace(/Seguir a ficha de trabalho e a diluição indicada/gi, 'Seguir ficha de trabalho e diluição')
    .replace(/Sistema de Proteção contra Quedas(?:\s*\(SPQ\))?/gi, 'SPQ')
    .replace(/sistema de proteção anti-queda/gi, 'SPQ')
    .replace(/Ficha de Dados de Segurança\s*\(FDS\)/gi, 'FDS')
    .replace(/\bou superior\b/gi, '+')
    .replace(/\bpara\s+/gi, 'p/ ')
    .replace(/\bEspecionar\b/gi, 'Inspecionar')
    .replace(/anti-queda/gi, 'antiqueda')
    .replace(/\bfisico\b/gi, 'físico')
    .replace(/,(\S)/g, ', $1');
}