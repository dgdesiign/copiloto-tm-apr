export interface EsbocoDC80 {
  codigo: string;
  titulo: string;
  resumoPontos: string[];
  textoIntegral: string;
  notaAoOrador?: string;
  textoTematico?: string;
  secoes?: string[];
  perguntasRevisao?: string[];
  tempoTotalMinutos?: number;
}

export const ESTRUTURA_OFICIAL_DC80T = {
  documento: 'DC-80-T 02/21',
  series: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  totalEsboços: 82,
  tempoPadrao: '10 MINUTOS',
  camposObrigatorios: [
    'Código',
    'Título',
    'NOTA ao orador',
    'Texto temático',
    'Seções e subtópicos',
    'Perguntas de REVISÃO',
  ],
};

export const ANEXOS_OFICIAIS_DC80T = [
  'Guia para escolha de luvas por produto químico — D3',
  'Pictogramas do GHS — D4',
  'Relatório do Brigadista — G3',
  'Tabelas de Extintores — G6',
  'Autorização para Trabalho a Quente — G9',
];

export const CATALOGO_DC80: Record<string, EsbocoDC80> = {
  A2: {
    codigo: 'A2',
    titulo: 'Seu local de trabalho é seguro?',
    resumoPontos: [
      'Isolar e sinalizar a área antes de iniciar qualquer serviço.',
      'Manter passagens desobstruídas e telefones de emergência visíveis.',
      'Parar imediatamente se surgir risco novo não previsto na APR.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · A2 — SEU LOCAL DE TRABALHO É SEGURO?\n\n' +
      '1. Antes de iniciar o serviço, inspecione toda a área de trabalho em busca de pisos molhados, fiação exposta, objetos pontiagudos ou materiais soltos.\n' +
      '2. Isole e sinalize o perímetro com cones, fitas ou placas para impedir a entrada de pessoas não autorizadas ou irmãos da congregação.\n' +
      '3. Mantenha saídas de emergência, escadas e quadros elétricos totalmente desobstruídos.\n' +
      '4. Confirme que todos os voluntários conhecem os telefones de emergência e sabem quem é o responsável pela atividade.\n' +
      '5. Se as condições climáticas mudarem ou surgir um risco não previsto na APR, pare o trabalho imediatamente e comunique o superintendente.',
  },
  A6: {
    codigo: 'A6',
    titulo: 'Segurança com eletricidade',
    resumoPontos: [
      'Somente voluntários treinados e autorizados podem mexer em instalações elétricas.',
      'Nunca deixe extensões ou conexões em contato com água ou piso molhado.',
      'Desligue e bloqueie o circuito antes de qualquer intervenção.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · A6 — SEGURANÇA COM ELETRICIDADE\n\n' +
      '1. Apenas irmãos treinados, experientes e autorizados pelo superintendente podem realizar manutenção ou inspeção elétrica.\n' +
      '2. Nunca deixe conexões elétricas ou extensões em contato com água. Ao lavar pisos ou reservatórios, proteja ou desligue circuitos próximos.\n' +
      '3. Não sobrecarregue tomadas nem utilize cabos desencapados ou emendas improvisadas.\n' +
      '4. Informe imediatamente ao responsável qualquer quadro elétrico sem tampa ou fio exposto.',
  },
  C10: {
    codigo: 'C10',
    titulo: 'Prevenção contra insolação e desidratação',
    resumoPontos: [
      'Beber água regularmente durante serviços sob sol ou calor intenso.',
      'Fazer pausas programadas na sombra ou em local ventilado.',
      'Usar proteção solar, camisa de manga e chapéu/boné quando externo.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · C10 — INSOLAÇÃO E EXAUSTÃO PELO CALOR\n\n' +
      '1. Em trabalhos ao ar livre, em telhados ou locais abafados (como entre forros e reservatórios), o calor pode causar tontura, cãibras e insolação.\n' +
      '2. Beba água fresca em pequenas quantidades a cada 15 a 20 minutos, mesmo antes de sentir sede.\n' +
      '3. Faça pausas regulares na sombra ou em ambiente arejado e evite excesso de café ou bebidas açucaradas.\n' +
      '4. Se alguém apresentar fraqueza, dor de cabeça ou suor excessivo, interrompa a atividade imediatamente e leve a pessoa para local fresco.',
  },
  D2: {
    codigo: 'D2',
    titulo: 'Como usar e cuidar de máscaras respiratórias',
    resumoPontos: [
      'Escolher máscara/respirador adequado ao risco (poeira, mofo ou vapores químicos).',
      'Garantir boa vedação no rosto e substituir filtros saturados ou danificados.',
      'Guardar a máscara limpa e seca após o uso.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · D2 — COMO USAR E CUIDAR DE MÁSCARAS\n\n' +
      '1. Máscaras simples contra poeira não protegem contra vapores químicos de cloro, solventes ou tintas. Use o respirador indicado na Ficha de Dados de Segurança (FDS).\n' +
      '2. Ajuste bem as tiras e o clipe nasal para garantir vedação completa no rosto.\n' +
      '3. Se sentir cheiro do produto químico dentro da máscara, dificuldade para respirar ou dano no filtro, saia imediatamente da área e substitua o respirador.',
  },
  D4: {
    codigo: 'D4',
    titulo: 'Riscos no manuseio de produtos químicos',
    resumoPontos: [
      'Manter a Ficha de Dados de Segurança (FDS) disponível no local do serviço.',
      'Nunca misturar produtos químicos (ex.: água sanitária com outros produtos).',
      'Usar óculos de ampla visão, luvas impermeáveis e avental/botas.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · D4 — PRODUTOS QUÍMICOS\n\n' +
      '1. Nenhum produto químico perigoso deve ser usado sem aprovação do superintendente e sem a Ficha de Dados de Segurança (FDS) disponível no local.\n' +
      '2. Nunca misture produtos químicos — misturar água sanitária/cloro com outros limpadores libera gases tóxicos mortais.\n' +
      '3. Mantenha todos os frascos devidamente rotulados e longe do alcance de pessoas não envolvidas.\n' +
      '4. Utilize óculos de ampla visão, luvas de borracha/nitrílica, botas impermeáveis e máscara adequada.',
  },
  E1: {
    codigo: 'E1',
    titulo: 'Como usar escadas com segurança',
    resumoPontos: [
      'Inspecionar degraus e sapatas antes de subir; apoiar em piso firme.',
      'Manter proporção 4:1, amarrar topo/base e estender 0,90 m acima do apoio.',
      'Subir sempre de frente com 3 pontos de contato e sem usar os 2 últimos degraus.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · E1 — COMO USAR ESCADAS COM SEGURANÇA\n\n' +
      '1. Inspecione a escada antes do uso. Nunca use escada de metal perto de eletricidade (use fibra de vidro).\n' +
      '2. Não use escadas de abrir com mais de 3 metros e nunca pise nos dois últimos degraus.\n' +
      '3. Escadas extensíveis devem seguir a inclinação 4:1 (1 m de afastamento na base para cada 4 m de altura), ser amarradas no topo e na base e ultrapassar em pelo menos 0,90 m o ponto de apoio no telhado ou laje.\n' +
      '4. Suba e desça sempre de frente, mantendo 3 pontos de contato e com as mãos livres.',
  },
  E2: {
    codigo: 'E2',
    titulo: 'Proteção contra quedas em altura (acima de 1,80 m)',
    resumoPontos: [
      'Trabalho com pés acima de 1,80 m exige autorização e Sistema de Proteção contra Quedas (SPQ).',
      'Instalar ponto de ancoragem ou linha de vida antes de iniciar.',
      'Ter plano de resgate pronto antes de alguém usar o cinturão.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · E2 — TRABALHO EM ALTURA (ACIMA DE 1,80 M)\n\n' +
      '1. Qualquer tarefa com risco de queda de 1,80 m ou mais é trabalho de alto risco e exige voluntários maiores de 18 anos, treinados e autorizados.\n' +
      '2. Priorize proteção coletiva (guarda-corpos/andaimes). Quando não for possível, instale um Sistema de Proteção contra Quedas (SPQ) com ponto de ancoragem resistente ou linha de vida.\n' +
      '3. Nunca trabalhe em telhados sob chuva, vento forte ou superfície molhada. Em telhas frágeis (fibrocimento), use pranchas travadas apoiadas na estrutura.\n' +
      '4. O plano de resgate deve estar pronto antes do início do trabalho em altura.',
  },
  E3: {
    codigo: 'E3',
    titulo: 'Montagem e uso seguro de andaimes',
    resumoPontos: [
      'Montar sobre base firme, travar rodas e instalar guarda-corpo e rodapé.',
      'Forração completa com pranchas fixas sem vãos e acesso por escada interna.',
      'Nunca movimentar o andaime com pessoas ou materiais em cima.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · E3 — ANDAIMES\n\n' +
      '1. Monte e desmonte andaimes somente sob supervisão de pessoa treinada e autorizada.\n' +
      '2. Apoie sobre superfície firme e nivelada, trave todas as rodas e amarre torres externas com 4 m ou mais.\n' +
      '3. Instale guarda-corpo em todos os lados abertos, rodapé para evitar queda de ferramentas e pranchas totalmente travadas.\n' +
      '4. Acesse a plataforma apenas pela escada interna e nunca mova o andaime com alguém sobre ele.',
  },
  F2: {
    codigo: 'F2',
    titulo: 'Bloqueio e sinalização de fontes de energia',
    resumoPontos: [
      'Desligar disjuntor/válvula, instalar cadeado e etiqueta de alerta.',
      'Testar estado de energia zero antes de tocar no equipamento.',
      'Somente quem colocou o cadeado pode retirá-lo ao final.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · F2 — BLOQUEIO E SINALIZAÇÃO\n\n' +
      '1. Identifique todas as fontes de energia elétrica, hidráulica ou pressurizada antes de iniciar.\n' +
      '2. Desligue o equipamento, instale cadeado individual e etiqueta de advertência.\n' +
      '3. Confirme que não há energia residual antes de iniciar a limpeza ou manutenção.\n' +
      '4. Ao concluir, avise toda a equipe antes de remover os bloqueios e religar o sistema.',
  },
  G4: {
    codigo: 'G4',
    titulo: 'Segurança ao trabalhar em espaços confinados',
    resumoPontos: [
      'Nunca entrar sozinho em reservatórios, caixas d’água, poços ou entre forros fechados.',
      'Manter vigia externo permanente na abertura durante todo o serviço.',
      'Garantir ventilação contínua e plano de resgate pronto sem entrar no espaço.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · G4 — ESPAÇOS CONFINADOS\n\n' +
      '1. Tanques, caixas d’água, cisternas, poços e valas profundas são espaços confinados de alto risco.\n' +
      '2. Somente voluntários maiores de 18 anos, treinados e autorizados podem entrar, após avaliação de ventilação e riscos.\n' +
      '3. Um vigia externo treinado deve permanecer o tempo todo na entrada, mantendo contato visual ou verbal contínuo com quem está dentro.\n' +
      '4. Tenha um plano de resgate pronto antes da entrada. Em caso de emergência, o vigia nunca deve entrar sozinho no espaço confinado; deve acionar o resgate equipado e os telefones de emergência.',
  },
  J1: {
    codigo: 'J1',
    titulo: 'Limpeza e organização do local de trabalho',
    resumoPontos: [
      'Manter ferramentas, mangueiras e cabos organizados fora das passagens.',
      'Secar pisos molhados imediatamente e sinalizar áreas escorregadias.',
      'Inspecionar o local ao finalizar para deixar tudo limpo e seguro.',
    ],
    textoIntegral:
      'ESBOÇO DE SEGURANÇA DC-80 · J1 — LIMPEZA E ORGANIZAÇÃO\n\n' +
      '1. Um local organizado é um local seguro. Mantenha corredores, escadas e acessos livres de entulho, mangueiras e extensões.\n' +
      '2. Seque imediatamente qualquer superfície molhada para evitar quedas por escorregamento.\n' +
      '3. Ao concluir o serviço, recolha todas as ferramentas, retire sinalizações temporárias e confira se tampas, registros e proteções foram devidamente fechados.',
  },
};
