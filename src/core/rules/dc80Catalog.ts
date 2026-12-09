export interface EsbocoDC80 {
  codigo: string;
  titulo: string;
  resumoCampo: string[];
}

export const CATALOGO_DC80: Record<string, EsbocoDC80> = {
  A2: {
    codigo: 'A2',
    titulo: 'Seu local de trabalho é seguro?',
    resumoCampo: [
      'Isolar e sinalizar a área antes de iniciar qualquer serviço.',
      'Manter passagens desobstruídas e telefones de emergência visíveis.',
      'Parar imediatamente se surgir risco novo não previsto na APR.',
    ],
  },
  C6: {
    codigo: 'C6',
    titulo: 'Como usar e cuidar do capacete',
    resumoCampo: [
      'Usar capacete com jugular ajustada em trabalhos em altura ou risco de queda de objetos.',
      'Inspecionar casco e carneira antes do uso; descartar se houver trincas ou impacto.',
    ],
  },
  D2: {
    codigo: 'D2',
    titulo: 'Como usar e cuidar de máscaras',
    resumoCampo: [
      'Escolher o respirador compatível com o risco (PFF2 para poeira/mofo ou filtro químico).',
      'Fazer teste de vedação no rosto antes de entrar na área contaminada.',
    ],
  },
  D4: {
    codigo: 'D4',
    titulo: 'Riscos no manuseio de produtos químicos',
    resumoCampo: [
      'Manter a Ficha de Dados de Segurança (FDS) no local e explicada à equipe.',
      'Usar recipientes rotulados e apenas a quantidade necessária para o turno.',
    ],
  },
  E1: {
    codigo: 'E1',
    titulo: 'Como usar escadas com segurança',
    resumoCampo: [
      'Usar escada de fibra de vidro (nunca de metal) perto de instalações elétricas.',
      'Apoiar em piso firme, passar 0,90 m acima do ponto de apoio e amarrar topo e base.',
      'Subir de frente com 3 pontos de contato e nunca pisar nos 2 últimos degraus.',
    ],
  },
  E2: {
    codigo: 'E2',
    titulo: 'Trabalhar em altura com segurança',
    resumoCampo: [
      'Obrigatório proteção contra quedas (SPQ) a partir de 1,80 m de altura.',
      'Somente voluntários maiores de 18 anos, treinados e autorizados pelo TM/LDC.',
      'Ter plano de resgate pronto antes de começar (meta de resgate abaixo de 10 min).',
    ],
  },
  E3: {
    codigo: 'E3',
    titulo: 'Montar e trabalhar em andaimes',
    resumoCampo: [
      'Montar sobre base firme e nivelada, com travamento diagonal e amarração na estrutura.',
      'Instalar guarda-corpo completo, rodapé e piso metálico ou pranchas travadas.',
    ],
  },
  E5: {
    codigo: 'E5',
    titulo: 'Como usar o equipamento do SPQ',
    resumoCampo: [
      'Conferir costuras, fivelas e absorvedor de energia do cinto paraquedista e talabarte em Y.',
      'Conectar sempre em ponto de ancoragem homologado acima da linha da cintura.',
    ],
  },
  G4: {
    codigo: 'G4',
    titulo: 'Segurança ao trabalhar em espaços confinados',
    resumoCampo: [
      'Ventilar o reservatório ou entreforro antes de entrar e manter vigia externo o tempo todo.',
      'Nunca entrar sozinho e nunca entrar para tentar resgate sem equipamento adequado.',
    ],
  },
  J1: {
    codigo: 'J1',
    titulo: 'Limpeza e organização do local de trabalho',
    resumoCampo: [
      'Recolher ferramentas, cabos e entulhos ao final de cada etapa.',
      'Guardar panos com solvente em lata metálica fechada.',
    ],
  },
  J2: {
    codigo: 'J2',
    titulo: 'Risco de escorregar, tropeçar e cair',
    resumoCampo: [
      'Nunca subir em telhados molhados, com limo, orvalho ou sob chuva.',
      'Usar calçado fechado com solado antiderrapante em bom estado.',
    ],
  },
};

export type CodigoDC80 = keyof typeof CATALOGO_DC80;
