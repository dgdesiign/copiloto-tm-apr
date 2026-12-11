import { APRFormData, EtapaAPR } from './schemaZod';
import {
  compactarRedacaoAPR,
  LIMITE_TEXTO_PDF,
} from './pdfTextLimits';

export type NivelSeveridade = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAIXA';

export interface PendenciaAuditoria {
  id: string;
  nivel: NivelSeveridade;
  categoria: string;
  etapaAlvo?: number;
  mensagem: string;
  referenciaDC82: string;
  explicacaoCF: string;
  campoCorrecao?:
    | 'eliminacao'
    | 'substituicao'
    | 'engenharia'
    | 'administrativo'
    | 'epi';
  textoCorrecaoCurto?: string;
}

export interface ResultadoAuditoriaAPR {
  fichaPrincipalId: string;
  fichaPrincipalNome: string;
  pendencias: PendenciaAuditoria[];
  pontosPositivos: string[];
  esbocosRecomendados: string[];
  detectouTelhado: boolean;
  detectouCaixaAgua: boolean;
  comunicacao: {
    claraParaQualquerPessoa: boolean;
    parecerClareza: string;
    possuiComecoMeioFim: boolean;
    parecerEstrutura: string;
    paginasEstimadas: number;
    legivelParaImpressao: boolean;
    parecerImpressao: string;
  };
}

export interface FichaAltoRiscoTemplate {
  id: string;
  nomeFicha: string;
  descricaoCurta: string;
  palavrasChave: string[];
  esbocosDC80: string[];
  templateAPR: Partial<APRFormData>;
}

export const CENARIOS_ASSISTENTE_APR = [
  { id: 'altura', label: 'Trabalho em Altura (> 1,80m)' },
  { id: 'telhado', label: 'Telhado / Cobertura Frágil' },
  { id: 'fotovoltaico', label: 'Sistema Fotovoltaico (Placas / Inversor)' },
  { id: 'confinado', label: 'Espaço Confinado' },
  { id: 'escada', label: 'Escada Portátil' },
  { id: 'eletricidade', label: 'Eletricidade / Painel Energizado' },
  { id: 'quimicos', label: 'Produtos Químicos / FDS' },
  { id: 'calor', label: 'Calor / Exposição Solar' },
  { id: 'ferramentas', label: 'Ferramentas Elétricas / Corte' },
] as const;

export type CenarioAssistenteAPR =
  (typeof CENARIOS_ASSISTENTE_APR)[number]['id'];

const CONTROLES_CENARIO: Record<
  CenarioAssistenteAPR,
  { perigos: [string, string, string, string]; medidas: [string, string, string, string] }
> = {
  altura: {
    perigos: [
      'Queda objeto; SPQ.',
      'Queda >1,80 m; ancoragem falha.',
      'Queda; suspensão.',
      'Queda na descida.',
    ],
    medidas: [
      'Checar SPQ/escada.',
      'Ancoragem/resgate definidos.',
      'SPQ conectado; parar no mau tempo.',
      'Bolsa; checar SPQ.',
    ],
  },
  telhado: {
    perigos: [
      'Telha frágil; objeto.',
      'Queda entre vigas.',
      'Quebra de telha.',
      'Telha solta ao sair.',
    ],
    medidas: [
      'Mapear telhas/claraboia.',
      'Escada amarrada; rota.',
      'Passarela nas vigas; cobrir claraboia.',
      'Sem arremesso; inspecionar telhado.',
    ],
  },
  fotovoltaico: {
    perigos: [
      'Choque CC/CA; placa.',
      'CC ativo; carga residual.',
      'Arco/choque; conector avariado.',
      'Polaridade errada; energização.',
    ],
    medidas: [
      'Mapear CC/CA; LOTO.',
      'Isolar/testar; aguardar descarga (fabricante).',
      'MC4 só desconectar sem carga.',
      'Polaridade; reconectar MC4; liberar LOTO.',
    ],
  },
  confinado: {
    perigos: [
      'Gases; resgate.',
      'Pouco O₂; saída bloqueada.',
      'Asfixia; vigia tenta entrar.',
      'Queda na saída; abertura exposta.',
    ],
    medidas: [
      'Permissão; gás/resgate (DC-82 2.18).',
      'Ventilar/testar; vigia.',
      'Monitorar gás; vigia fora.',
      'Contar equipe; fechar.',
    ],
  },
  escada: {
    perigos: [
      'Escada falha; instável.',
      'Tombamento; eletricidade.',
      'Alcance excessivo; ferramenta.',
      'Queda; escada na rota.',
    ],
    medidas: [
      'Checar escada/sapatas.',
      'Fixar; topo +0,90 m.',
      'Escada não metálica; 3 apoios.',
      'Descer de frente; guardar.',
    ],
  },
  eletricidade: {
    perigos: [
      'Painel vivo; arco.',
      'Retorno; carga residual.',
      'Contato vivo; arco.',
      'Energização com equipe na área.',
    ],
    medidas: [
      'Mapear fontes; acesso autorizado.',
      'LOTO; testar zero (DC-82 2.13).',
      'LOTO; sem trabalho energizado.',
      'Área livre; LOTO pelo aplicador.',
    ],
  },
  quimicos: {
    perigos: [
      'Vazamento; contato.',
      'Inalação; mistura incompatível.',
      'Vapor; pele/olhos.',
      'Resíduo contaminado.',
    ],
    medidas: [
      'Rótulo/FDS; embalagem íntegra.',
      'Separar; diluir/FDS; não misturar.',
      'Ventilar; EPI/FDS.',
      'Fechar; destinar pela FDS.',
    ],
  },
  calor: {
    perigos: [
      'Calor; desidratação.',
      'Exaustão/insolação.',
      'Atenção reduzida; queimadura solar.',
      'Mal-estar por calor.',
    ],
    medidas: [
      'Água/sombra.',
      'Pausas/água; parar sintomas.',
      'Protetor solar; roupa/óculos UV.',
      'Local fresco; atendimento.',
    ],
  },
  ferramentas: {
    perigos: [
      'Cabo/disco; acionamento.',
      'Corte; projeção; choque.',
      'Aprisionamento; ricochete.',
      'Corte na troca; cabos.',
    ],
    medidas: [
      'Checar cabo/disco/proteção.',
      'Fixar peça; cabos fora da rota.',
      'Proteção; mãos afastadas.',
      'Desconectar; aguardar parada.',
    ],
  },
};

export function montarAPRBaseComSelecionados(
  cenarios: CenarioAssistenteAPR[]
): Partial<APRFormData> {
  const cenariosUnicos = Array.from(new Set(cenarios));
  const etapas = [
    'Isolamento e Inspeção',
    'Acesso e Preparação',
    'Execução Principal',
    'Finalização e Organização',
  ].map((etapaServico, index) => {
    const perigos = cenariosUnicos.map(
      (cenario) => CONTROLES_CENARIO[cenario].perigos[index]
    );
    const medidas = cenariosUnicos.map(
      (cenario) => CONTROLES_CENARIO[cenario].medidas[index]
    );

    return {
      numero: index + 1,
      etapaServico,
      perigos: Array.from(new Set(perigos)).join('; '),
      controles: {
        ...(index === 0
          ? { engenharia: 'Isolar área; cones/fita.' }
          : {}),
        administrativo: Array.from(new Set(medidas)).join('; '),
      },
      responsavel: 'DEFINIR',
    };
  });

  const nomes = CENARIOS_ASSISTENTE_APR
    .filter((cenario) => cenariosUnicos.includes(cenario.id))
    .map((cenario) => cenario.label);

  return {
    formulario: 'DC-85',
    servico: nomes.length ? nomes.join('; ') : '',
    fichaIdentificadaId: cenariosUnicos.includes('fotovoltaico')
      ? 'ELETRICA'
      : undefined,
    equipeQtd: cenariosUnicos.includes('confinado') ? 3 : 2,
    etapas,
    esbocosDC80: Array.from(
      new Set([
        'A2 — Seu local de trabalho é seguro?',
        ...cenariosUnicos.flatMap((cenario) => {
          if (cenario === 'altura' || cenario === 'telhado') {
            return ['E2 — Proteção contra quedas em altura'];
          }
          if (cenario === 'fotovoltaico' || cenario === 'eletricidade') {
            return ['A6 — Segurança com eletricidade', 'F2 — Bloqueio e sinalização'];
          }
          if (cenario === 'confinado') return ['G4 — Espaços confinados'];
          if (cenario === 'escada') return ['E1 — Como usar escadas com segurança'];
          if (cenario === 'quimicos') return ['D4 — Produtos químicos'];
          if (cenario === 'calor') return ['C10 — Insolação e desidratação'];
          return ['A2 — Seu local de trabalho é seguro?'];
        }),
      ])
    ),
  };
}

export const CATALOGO_ALTO_RISCO: FichaAltoRiscoTemplate[] = [
  {
    id: 'CAIXA_AGUA',
    nomeFicha: "Limpeza de Caixa d'Água e Reservatório (DC-85)",
    descricaoCurta: 'Espaço confinado, produto químico (cloro) e acesso elevado',
    palavrasChave: [
      'caixa d agua',
      'caixa dagua',
      'reservatorio',
      'cisterna',
      'higienizacao',
      'cloro',
      'agua sanitaria',
    ],
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'G4 — Segurança ao trabalhar em espaços confinados',
      'D4 — Riscos no manuseio de produtos químicos',
      'D2 — Como usar e cuidar de máscaras respiratórias',
      'E1 — Como usar escadas com segurança',
      'J1 — Limpeza e organização do local de trabalho',
    ],
    templateAPR: {
      formulario: 'DC-85',
      fichaIdentificadaId: 'CAIXA_AGUA',
      acessoCaixaAgua: 'alcapao_forro',
      servico: "Limpeza e higienização da caixa d'água",
      equipeQtd: 3,
      esbocosDC80: [
        'A2 — Seu local de trabalho é seguro?',
        'G4 — Segurança ao trabalhar em espaços confinados',
        'D4 — Riscos no manuseio de produtos químicos',
        'E1 — Como usar escadas com segurança',
      ],
      etapas: [
        {
          numero: 1,
          etapaServico: 'Isolar área, conferir ferramentas e EPIs, fechar registro.',
          perigos: 'Acesso de terceiros, ferramenta danificada ou queda.',
          controles: {
            engenharia: 'Isolar área com cones/fita e garantir ventilação.',
            administrativo:
              'Conferir ferramentas, FDS do cloro e plano de resgate (DC-82, Cap. 1, § 27).',
            epi: 'Calçado de segurança, luvas, óculos e capacete.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 2,
          etapaServico: 'Acessar o reservatório e remover a tampa em dupla.',
          perigos: 'Queda de altura, pisar fora das vigas ou espaço confinado.',
          controles: {
            engenharia:
              'Amarrar escada (+0,90 m) ou travar andaime; iluminar acesso (DC-82, Cap. 1, § 23).',
            administrativo:
              'Manter vigia externo permanente na abertura (DC-82, Cap. 2, § 18.3-4).',
            epi: 'Cinturão SPQ (quando >1,80 m sem guarda-corpo) e capacete.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 3,
          etapaServico: 'Escovar paredes, enxaguar e desinfetar com solução clorada.',
          perigos: 'Inalação de vapor de cloro, respingo nos olhos e escorregão.',
          controles: {
            substituicao: 'Usar produto diluído conforme FDS, nunca puro.',
            administrativo:
              'Não misturar produtos; revezar equipe a cada 20 min (DC-82, Cap. 1, § 27).',
            epi: 'Óculos ampla visão, máscara vapores, luva e bota borracha.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 4,
          etapaServico: 'Enxaguar tubulação, fechar tampa, reabastecer e limpar área.',
          perigos: 'Consumo de água clorada, piso molhado e tropeços.',
          controles: {
            administrativo:
              'Sinalizar torneiras durante enxágue; recolher materiais (DC-82, Cap. 1, § 9).',
            epi: 'Calçado antiderrapante e luvas de proteção.',
          },
          responsavel: 'DEFINIR NOME',
        },
      ],
    },
  },
  {
    id: 'TELHADO_ALTURA',
    nomeFicha: 'Estrutura do Telhado e Trabalho em Altura (DC-85)',
    descricaoCurta: 'Manutenção em cobertura, calhas e beirais acima de 1,80 m',
    palavrasChave: [
      'telhado',
      'telha',
      'cobertura',
      'calha',
      'rufo',
      'altura',
      'beiral',
      'cumeeira',
    ],
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E2 — Proteção contra quedas em altura (acima de 1,80 m)',
      'E1 — Como usar escadas com segurança',
      'C10 — Prevenção contra insolação e desidratação',
    ],
    templateAPR: {
      formulario: 'DC-85',
      fichaIdentificadaId: 'TELHADO_ALTURA',
      tipoTelhado: 'ceramica',
      servico: 'Manutenção e revisão no telhado',
      equipeQtd: 3,
      esbocosDC80: [
        'A2 — Seu local de trabalho é seguro?',
        'E2 — Proteção contra quedas em altura (acima de 1,80 m)',
        'E1 — Como usar escadas com segurança',
        'C10 — Prevenção contra insolação e desidratação',
      ],
      etapas: [
        {
          numero: 1,
          etapaServico: 'Isolar perímetro inferior e inspecionar escadas e SPQ.',
          perigos: 'Queda de telha/ferramenta sobre pessoas e equipamento gasto.',
          controles: {
            engenharia: 'Isolar área abaixo do telhado com fita/cones.',
            administrativo:
              'Equipe >=18 anos treinada; plano de resgate pronto (DC-82, Cap. 2, § 8).',
            epi: 'Capacete com jugular, calçado antiderrapante, luvas e óculos.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 2,
          etapaServico: 'Subir ao telhado, instalar ancoragem e executar reparo.',
          perigos: 'Queda acima de 1,80 m, telha escorregadia ou quebra.',
          controles: {
            engenharia:
              'Ancoragem/linha de vida SPQ; escada amarrada +0,90 m (DC-82, Cap. 1, § 23).',
            administrativo:
              'Manter materiais a >=60 cm da beirada; parar se chover/ventar (DC-82, Cap. 2, § 9).',
            epi: 'Cinturão paraquedista ligado ao Sistema de Proteção contra Quedas (SPQ).',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 3,
          etapaServico: 'Descer materiais, remover ancoragem e limpar a área.',
          perigos: 'Queda ao descer e entulho solto.',
          controles: {
            administrativo:
              'Descer ferramentas em balde/corda; manter 3 pontos na escada (DC-82, Cap. 1, § 23).',
            epi: 'Capacete, luvas e calçado de proteção.',
          },
          responsavel: 'DEFINIR NOME',
        },
      ],
    },
  },
  {
    id: 'ELETRICA',
    nomeFicha: 'Manutenção Elétrica e Quadros (DC-85)',
    descricaoCurta: 'Circuitos, iluminação, disjuntores e bloqueio/sinalização',
    palavrasChave: [
      'eletrica',
      'eletrico',
      'quadro',
      'disjuntor',
      'fiacao',
      'luminaria',
      'tomada',
      'ar condicionado',
    ],
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'A6 — Segurança com eletricidade',
      'F2 — Bloqueio e sinalização de fontes de energia',
      'E1 — Como usar escadas com segurança',
    ],
    templateAPR: {
      formulario: 'DC-85',
      fichaIdentificadaId: 'ELETRICA',
      servico: 'Manutenção preventiva em circuitos e iluminação',
      equipeQtd: 2,
      esbocosDC80: [
        'A2 — Seu local de trabalho é seguro?',
        'A6 — Segurança com eletricidade',
        'F2 — Bloqueio e sinalização de fontes de energia',
      ],
      etapas: [
        {
          numero: 1,
          etapaServico: 'Isolar área, desligar disjuntor e aplicar bloqueio/etiqueta.',
          perigos: 'Choque elétrico e religamento acidental.',
          controles: {
            eliminacao:
              'Desenergizar circuito e testar tensão zero (DC-82, Cap. 2, § 13).',
            engenharia: 'Aplicar cadeado e etiqueta de bloqueio no quadro.',
            administrativo: 'Somente voluntário autorizado (DC-82, Cap. 1, § 28).',
            epi: 'Calçado isolante, óculos e luvas isolantes.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 2,
          etapaServico: 'Executar reparo, testar circuito e organizar ferramentas.',
          perigos: 'Curto-circuito, queda de escada e ferramenta solta.',
          controles: {
            substituicao: 'Usar apenas escada de fibra de vidro (nunca metal).',
            administrativo: 'Avisar equipe antes de religar (DC-82, Cap. 2, § 13.2).',
            epi: 'Óculos de segurança e calçado de proteção.',
          },
          responsavel: 'DEFINIR NOME',
        },
      ],
    },
  },
  {
    id: 'ANDAIMES_PINTURA',
    nomeFicha: 'Andaimes e Pintura / Fachada em Altura (DC-85)',
    descricaoCurta: 'Montagem de torre, guarda-corpo, rodapé e pintura externa',
    palavrasChave: [
      'andaime',
      'pintura',
      'fachada',
      'parede alta',
      'reboco',
      'forro',
    ],
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E3 — Montagem e uso seguro de andaimes',
      'E2 — Proteção contra quedas em altura (acima de 1,80 m)',
      'D4 — Riscos no manuseio de produtos químicos',
    ],
    templateAPR: {
      formulario: 'DC-85',
      fichaIdentificadaId: 'ANDAIMES_PINTURA',
      servico: 'Montagem de andaime e pintura de fachada',
      equipeQtd: 3,
      esbocosDC80: [
        'A2 — Seu local de trabalho é seguro?',
        'E3 — Montagem e uso seguro de andaimes',
        'E2 — Proteção contra quedas em altura (acima de 1,80 m)',
      ],
      etapas: [
        {
          numero: 1,
          etapaServico: 'Nivelar piso, isolar área e montar andaime travado.',
          perigos: 'Tombamento do andaime e queda durante montagem.',
          controles: {
            engenharia:
              'Travar rodas, instalar guarda-corpo, rodapé e piso completo (DC-82, Cap. 2, § 10).',
            administrativo: 'Acesso só por escada interna; nunca mover com gente em cima.',
            epi: 'Capacete com jugular, luvas e calçado de segurança.',
          },
          responsavel: 'DEFINIR NOME',
        },
        {
          numero: 2,
          etapaServico: 'Aplicar tinta, desmontar andaime e limpar local.',
          perigos: 'Respingo nos olhos, queda de lata e piso escorregadio.',
          controles: {
            administrativo:
              'Consultar FDS da tinta; não inclinar fora do guarda-corpo (DC-82, Cap. 1, § 27).',
            epi: 'Máscara respiratória adequada, óculos de ampla visão e luvas.',
          },
          responsavel: 'DEFINIR NOME',
        },
      ],
    },
  },
];

export const MODELOS_APR_INICIAIS: Array<{
  id: string;
  nomeFicha: string;
  templateAPR: Partial<APRFormData>;
}> = [
  {
    id: 'MODELO_ALTURA',
    nomeFicha: 'Trabalho em Altura',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Trabalho em altura',
      tipoTelhado: 'nao_aplicavel',
      equipeQtd: 2,
      esbocosDC80: ['E2 — Proteção contra quedas em altura', 'E5 — Equipamento do SPQ', 'C10 — Insolação e desidratação'],
      etapas: [{
        numero: 1,
        etapaServico: 'Isolar a área, inspecionar escada/SPQ e preparar plano de resgate.',
        perigos: 'Queda de altura acima de 1,80 m e queda de materiais.',
        controles: {
          engenharia: 'Ancoragem ou linha de vida homologada.',
          administrativo: 'Plano de resgate pronto e vigia externo.',
          epi: 'SPQ, capacete com jugular, calçado antiderrapante e protetor solar FPS 30 ou superior.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_CONFINADO',
    nomeFicha: 'Espaços Confinados',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Serviço em espaço confinado',
      acessoCaixaAgua: 'alcapao_forro',
      equipeQtd: 3,
      esbocosDC80: ['G4 — Segurança em espaços confinados'],
      etapas: [{
        numero: 1,
        etapaServico: 'Avaliar ventilação, isolar acesso e posicionar vigia externo.',
        perigos: 'Atmosfera perigosa, soterramento ou resgate inadequado.',
        controles: {
          engenharia: 'Ventilação contínua e iluminação adequada.',
          administrativo: 'Permissão de entrada e plano de resgate antes do acesso.',
          epi: 'EPIs definidos pela avaliação do risco.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_ELETRICA_LOTO',
    nomeFicha: 'Energia Elétrica e LOTO',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Manutenção elétrica com bloqueio/sinalização',
      equipeQtd: 2,
      esbocosDC80: ['A6 — Segurança com eletricidade', 'F2 — Bloqueio e sinalização'],
      etapas: [{
        numero: 1,
        etapaServico: 'Desligar todas as fontes, aplicar cadeado LOTO e testar tensão zero.',
        perigos: 'Choque elétrico, arco elétrico e religamento acidental.',
        controles: {
          eliminacao: 'Desenergizar o circuito.',
          engenharia: 'Cadeado individual e etiqueta de bloqueio.',
          administrativo: 'Somente pessoa treinada pode aplicar ou retirar o bloqueio.',
          epi: 'Luvas isolantes, óculos e calçado isolante.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_TRABALHO_QUENTE',
    nomeFicha: 'Trabalhos a Quente',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Trabalho a quente — solda, corte ou esmerilhamento',
      equipeQtd: 2,
      esbocosDC80: ['G9 — Autorização para trabalho a quente', 'G3 — Relatório do brigadista'],
      etapas: [{
        numero: 1,
        etapaServico: 'Isolar combustíveis, instalar proteção e confirmar autorização.',
        perigos: 'Incêndio, explosão, faíscas e fumos metálicos.',
        controles: {
          engenharia: 'Proteção de área e ventilação localizada.',
          administrativo: 'Autorização G9, brigadista G3 e inspeção pós-serviço.',
          epi: 'Óculos de solda, luvas, avental e proteção respiratória adequada.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_ESCAVACAO',
    nomeFicha: 'Escavações e Valas',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Escavação e abertura de vala',
      equipeQtd: 2,
      esbocosDC80: ['A2 — Seu local de trabalho é seguro?', 'J1 — Organização do local'],
      etapas: [{
        numero: 1,
        etapaServico: 'Localizar utilidades, sinalizar a área e escorar as paredes.',
        perigos: 'Soterramento, queda de objetos e choque em utilidades.',
        controles: {
          eliminacao: 'Evitar entrada na vala quando houver contenção inadequada.',
          engenharia: 'Escoramento ou talude conforme profundidade.',
          administrativo: 'Isolar área e consultar plantas das utilidades.',
          epi: 'Capacete, calçado de segurança e luvas.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_DEMOLICAO',
    nomeFicha: 'Serviços de Demolição',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Demolição controlada',
      equipeQtd: 2,
      esbocosDC80: ['A2 — Seu local de trabalho é seguro?', 'J1 — Limpeza e organização'],
      etapas: [{
        numero: 1,
        etapaServico: 'Isolar área, retirar materiais soltos e definir sequência de demolição.',
        perigos: 'Colapso de estrutura, partículas, poeira e objetos em queda.',
        controles: {
          engenharia: 'Barricadas, contenção de entulho e estrutura analisada.',
          administrativo: 'Ninguém permanece abaixo da área de demolição.',
          epi: 'Capacete, proteção ocular, PFF2/PFF3 e luvas.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_ICAMENTO',
    nomeFicha: 'Içamento de Cargas',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Içamento de carga ou equipamento pesado',
      equipeQtd: 3,
      esbocosDC80: ['A2 — Seu local de trabalho é seguro?'],
      etapas: [{
        numero: 1,
        etapaServico: 'Inspecionar equipamento de içamento e isolar a zona suspensa.',
        perigos: 'Queda da carga, tombamento e esmagamento.',
        controles: {
          eliminacao: 'Evitar pessoas na trajetória da carga.',
          engenharia: 'Equipamento inspecionado, capacidade compatível e sinalização.',
          administrativo: 'Sinaleiro dedicado e plano de movimentação.',
          epi: 'Capacete, luvas e calçado de segurança.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
  {
    id: 'MODELO_QUIMICOS',
    nomeFicha: 'Produtos Químicos',
    templateAPR: {
      formulario: 'DC-85',
      servico: 'Manuseio de produtos químicos, solventes ou alta pressão',
      equipeQtd: 2,
      esbocosDC80: ['D4 — Produtos químicos', 'D2 — Máscaras respiratórias'],
      etapas: [{
        numero: 1,
        etapaServico: 'Conferir rótulos, FDS, contenção e EPIs antes da abertura dos recipientes.',
        perigos: 'Inalação, contato com pele/olhos e reação química.',
        controles: {
          substituicao: 'Usar produto menos perigoso aprovado.',
          engenharia: 'Ventilação e contenção contra vazamentos.',
          administrativo: 'Nunca misturar produtos; manter FDS disponível.',
          epi: 'Óculos, luvas impermeáveis e proteção respiratória indicada pela FDS.',
        },
        responsavel: 'DEFINIR NOME',
      }],
    },
  },
];

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function textoCompletoEtapa(etapa: EtapaAPR): string {
  return normalizarTexto(
    [
      etapa.etapaServico,
      etapa.perigos,
      etapa.controles.eliminacao || '',
      etapa.controles.substituicao || '',
      etapa.controles.engenharia || '',
      etapa.controles.administrativo || '',
      etapa.controles.epi || '',
    ].join(' ')
  );
}

function etapaContemTrecho(etapa: EtapaAPR, trecho: string): boolean {
  const normalizado = normalizarTexto(trecho);
  return normalizado.length > 0 && textoCompletoEtapa(etapa).includes(normalizado);
}

function compactarCitacoesDC82(texto: string): string {
  return texto
    .replace(
      /DC-82,\s*Cap\.\s*(\d+),\s*§\s*([\d.]+(?:-\d+)?);\s*Cap\.\s*(\d+),\s*§\s*([\d.]+(?:-\d+)?)/gi,
      'DC-82 $1.$2; $3.$4'
    )
    .replace(
      /DC-82,\s*Cap\.\s*(\d+),\s*§\s*([\d.]+(?:-\d+)?)/gi,
      'DC-82 $1.$2'
    );
}

function consolidarReferenciasDC82(formData: APRFormData): APRFormData {
  const niveis = [
    'eliminacao',
    'substituicao',
    'engenharia',
    'administrativo',
    'epi',
  ] as const;

  formData.etapas.forEach((etapa) => {
    const referencias = new Set<string>();

    const limparCelula = (texto: string): string => {
      const semCitacoes = texto.replace(
        /\s*\(\s*DC-82\b([^)]*)\)/gi,
        (_citacao, conteudo: string) => {
          let restante = conteudo;
          restante = restante.replace(
            /Cap(?:ítulo)?\.?\s*(\d+)\s*,?\s*§\s*[\d.]+(?:-\d+)?(?:\s*(?:e|,)\s*§\s*[\d.]+(?:-\d+)?)*/gi,
            (capituloTexto) => {
              const capitulo = capituloTexto.match(/Cap(?:ítulo)?\.?\s*(\d+)/i)?.[1];
              if (!capitulo) return '';
              for (const [, secao] of capituloTexto.matchAll(/§\s*([\d.]+(?:-\d+)?)/gi)) {
                referencias.add(capitulo + '.' + secao);
              }
              return '';
            }
          );
          restante = restante.replace(
            /Ap[eê]ndice\s+([A-Z])\s*,?\s*§\s*([\d.]+(?:-\d+)?)/gi,
            (_trecho, apendice: string, secao: string) => {
              referencias.add('Apêndice ' + apendice.toUpperCase() + '.' + secao);
              return '';
            }
          );
          restante = restante.replace(
            /\b(\d+)\.([\d.]+(?:-\d+)?)(?:\s*(?:e|,)\s*§\s*[\d.]+(?:-\d+)?)+/gi,
            (citacaoCompactada) => {
              const capitulo = citacaoCompactada.match(/^(\d+)\./)?.[1];
              if (!capitulo) return '';
              const primeiraSecao = citacaoCompactada.match(/^\d+\.([\d.]+(?:-\d+)?)/)?.[1];
              if (primeiraSecao) referencias.add(capitulo + '.' + primeiraSecao);
              for (const [, secao] of citacaoCompactada.matchAll(/§\s*([\d.]+(?:-\d+)?)/gi)) {
                referencias.add(capitulo + '.' + secao);
              }
              return '';
            }
          );
          for (const [referencia] of restante.matchAll(/\b\d+\.\d+(?:\.\d+)*(?:-\d+)?\b/g)) {
            referencias.add(referencia);
          }
          return ' ';
        }
      );
      return semCitacoes
        .replace(/\s+/g, ' ')
        .replace(/\s+([,;.])/g, '$1')
        .replace(/[;,]\s*(?=[.;])/g, '')
        .replace(/[;,]\s*$/g, '')
        .trim();
    };

    niveis.forEach((nivel) => {
      const valor = etapa.controles[nivel];
      if (valor) etapa.controles[nivel] = limparCelula(valor);
    });

    if (referencias.size === 0) return;
    const nivelFinal = [...niveis].reverse().find((nivel) =>
      Boolean(etapa.controles[nivel]?.trim())
    );
    if (!nivelFinal) return;

    const textoFinal = etapa.controles[nivelFinal]!.replace(/[.;,\s]+$/g, '');
    etapa.controles[nivelFinal] =
      textoFinal +
      (textoFinal ? ' ' : '') +
      '(DC-82 ' +
      [...referencias].join('; ') +
      ').';
  });

  return formData;
}

export function identificarFichaTrabalho(formData: APRFormData): {
  fichaPrincipal: FichaAltoRiscoTemplate | null;
  fichaPrincipalId: string;
  fichaPrincipalNome: string;
} {
  if (formData.fichaIdentificadaId && formData.fichaIdentificadaId !== 'GERAL') {
    const manual = CATALOGO_ALTO_RISCO.find(
      (f) => f.id === formData.fichaIdentificadaId
    );
    if (manual) {
      return {
        fichaPrincipal: manual,
        fichaPrincipalId: manual.id,
        fichaPrincipalNome: manual.nomeFicha,
      };
    }
  }

  const tudo = normalizarTexto(
    [
      formData.servico,
      ...formData.etapas.map((e) => e.etapaServico + ' ' + e.perigos),
    ].join(' ')
  );

  let melhorFicha: FichaAltoRiscoTemplate | null = null;
  let maiorScore = 0;

  for (const ficha of CATALOGO_ALTO_RISCO) {
    let score = 0;
    for (const kw of ficha.palavrasChave) {
      if (tudo.includes(kw)) score += 1;
    }
    if (score > maiorScore) {
      maiorScore = score;
      melhorFicha = ficha;
    }
  }

  if (melhorFicha && maiorScore > 0) {
    return {
      fichaPrincipal: melhorFicha,
      fichaPrincipalId: melhorFicha.id,
      fichaPrincipalNome: melhorFicha.nomeFicha,
    };
  }

  return {
    fichaPrincipal: null,
    fichaPrincipalId: 'GERAL',
    fichaPrincipalNome: 'Manutenção Geral / Baixo Risco (DC-85)',
  };
}

export function auditarAPRCompleta(formData: APRFormData): ResultadoAuditoriaAPR {
  const { fichaPrincipal, fichaPrincipalId, fichaPrincipalNome } =
    identificarFichaTrabalho(formData);

  const pendencias: PendenciaAuditoria[] = [];
  const pontosPositivos: string[] = [];
  const esbocosSet = new Set<string>([
    'A2 — Seu local de trabalho é seguro?',
    'J1 — Limpeza e organização do local de trabalho',
    ...(fichaPrincipal?.esbocosDC80 || []),
  ]);

  const textosEtapas = formData.etapas.map((e) => textoCompletoEtapa(e));
  const textoGeral = normalizarTexto(
    [formData.servico, ...textosEtapas].join(' ')
  );

  const etapaTelhadoIdx = textosEtapas.findIndex((t) =>
    /(telhado|telha|cobertura|calha|beiral|cumeeira)/.test(t)
  );
  const etapaCaixaIdx = textosEtapas.findIndex((t) =>
    /(caixa d agua|caixa dagua|reservatorio|cisterna|espaco confinado)/.test(t)
  );
  const etapaQuimicoIdx = textosEtapas.findIndex((t) =>
    /(cloro|agua sanitaria|produto quimico|solvente|tinta|thinner|hipoclorito)/.test(t)
  );
  const etapaEscadaIdx = textosEtapas.findIndex((t) =>
    /(escada|andaime)/.test(t)
  );
  const etapaEletricaIdx = textosEtapas.findIndex((t) =>
    /(eletric|quadro|disjuntor|fiacao|energiz)/.test(t)
  );

  const detectouTelhado =
    etapaTelhadoIdx >= 0 || fichaPrincipalId === 'TELHADO_ALTURA';
  const detectouCaixaAgua =
    etapaCaixaIdx >= 0 || fichaPrincipalId === 'CAIXA_AGUA';
  const detectouQuimico = etapaQuimicoIdx >= 0;
  const detectouEscada = etapaEscadaIdx >= 0;
  const detectouEletrica =
    etapaEletricaIdx >= 0 || fichaPrincipalId === 'ELETRICA';
  const detectouAltoRisco =
    detectouTelhado ||
    detectouCaixaAgua ||
    detectouEletrica ||
    /(1 80|180|altura|andaime|espaco confinado)/.test(textoGeral);

  if (detectouTelhado) {
    esbocosSet.add('E2 — Proteção contra quedas em altura (acima de 1,80 m)');
    esbocosSet.add('C10 — Prevenção contra insolação e desidratação');
  }
  if (detectouCaixaAgua) {
    esbocosSet.add('G4 — Segurança ao trabalhar em espaços confinados');
  }
  if (detectouQuimico) {
    esbocosSet.add('D4 — Riscos no manuseio de produtos químicos');
    esbocosSet.add('D2 — Como usar e cuidar de máscaras respiratórias');
  }
  if (detectouEscada) {
    esbocosSet.add('E1 — Como usar escadas com segurança');
  }
  if (detectouEletrica) {
    esbocosSet.add('A6 — Segurança com eletricidade');
    esbocosSet.add('F2 — Bloqueio e sinalização de fontes de energia');
  }

  // 1. Verificação de Etapa 1 (Preparação / Isolamento / Conferência)
  const etapa1Norm = textosEtapas[0] || '';
  const temPreparacaoEtapa1 =
    /(isolamento|isolar|sinalizar|inspecao|inspecionar|conferencia|conferir|ferramenta|equipamento|material|materiais|preparacao)/.test(
      etapa1Norm
    );
  if (temPreparacaoEtapa1) {
    pontosPositivos.push(
      'Etapa 1 contempla isolamento da área e conferência de equipamentos/ferramentas.'
    );
  } else {
    pendencias.push({
      id: 'etapa1_preparacao',
      nivel: 'MEDIA',
      categoria: 'Estrutura',
      etapaAlvo: 1,
      mensagem:
        'Iniciar a Etapa 1 com isolamento da área e inspeção prévia de ferramentas e EPIs (DC-82, Cap. 1, § 8 e § 22).',
      referenciaDC82: 'DC-82, Cap. 1, § 8 e § 22',
      explicacaoCF:
        'Conforme o manual Trabalhar Juntos em Segurança (DC-82, Cap. 1, § 8 e § 22), antes de iniciar qualquer tarefa deve-se isolar e sinalizar a área e inspecionar ferramentas e escadas.',
      campoCorrecao: 'administrativo',
      textoCorrecaoCurto:
        'Isolar área e inspecionar ferramentas/EPIs antes do início (DC-82, Cap. 1, § 8 e § 22).',
    });
  }

  // 2. Campo Revisado por (TM) — some automaticamente quando preenchido
  if (formData.revisadoPor && formData.revisadoPor.trim().length >= 2) {
    pontosPositivos.push(
      'Revisão registrada pelo Treinador de Manutenção (' +
        formData.revisadoPor.trim() +
        ').'
    );
  } else {
    pendencias.push({
      id: 'revisado_por_tm',
      nivel: 'MEDIA',
      categoria: 'Cabeçalho',
      mensagem:
        'Preencher o campo "Revisado por" com o nome do Treinador de Manutenção (TM).',
      referenciaDC82: 'DC-82, Apêndice A, § 2',
      explicacaoCF:
        'O formulário deve registrar o nome do irmão responsável pela revisão técnica da análise de risco antes da liberação do serviço (DC-82, Apêndice A, § 2).',
    });
  }

  // 3. Trabalho em equipe em alto risco
  if (detectouAltoRisco && (formData.equipeQtd || 1) < 2) {
    pendencias.push({
      id: 'equipe_minima',
      nivel: 'CRITICA',
      categoria: 'Equipe',
      etapaAlvo: 1,
      mensagem:
        'Trabalho de alto risco exige no mínimo 2 voluntários (nunca trabalhar sozinho — DC-82, Cap. 2, § 1).',
      referenciaDC82: 'DC-82, Cap. 1, § 7.5 e Cap. 2, § 1',
      explicacaoCF:
        'O manual DC-82 (Cap. 1, § 7.5 e Cap. 2, § 1) proíbe realizar trabalhos de alto risco sozinho. Ajuste a quantidade da equipe para pelo menos 2 voluntários.',
      campoCorrecao: 'administrativo',
      textoCorrecaoCurto:
        'Executar sempre em dupla ou equipe >=2 voluntários (DC-82, Cap. 2, § 1).',
    });
  }

  // 4. Telhado e Trabalho em Altura (> 1,80 m)
  if (detectouTelhado) {
    const alvoTelhado = etapaTelhadoIdx >= 0 ? etapaTelhadoIdx + 1 : 2;
    const temAncoragem =
      /(ancoragem|linha de vida|guarda corpo|guarda-corpo)/.test(textoGeral);
    const mencionaSPQ =
      /(spq|protecao contra quedas|protecao anti queda|anti queda|cinturao)/.test(
        textoGeral
      );

    if (!temAncoragem) {
      pendencias.push({
        id: 'telhado_ancoragem',
        nivel: 'CRITICA',
        categoria: 'Altura / Telhado',
        etapaAlvo: alvoTelhado,
        mensagem: mencionaSPQ
          ? 'A APR já cita proteção contra quedas, mas falta definir o Ponto de Ancoragem ou Linha de Vida do Sistema de Proteção contra Quedas (SPQ) acima de 1,80 m (DC-82, Cap. 2, § 8.1-3).'
          : 'Especificar Ponto de Ancoragem, Linha de Vida ou guarda-corpo para o Sistema de Proteção contra Quedas (SPQ) acima de 1,80 m (DC-82, Cap. 2, § 8.1-3).',
        referenciaDC82: 'DC-82, Cap. 2, § 8.1-3',
        explicacaoCF:
          'Para trabalhos a 1,80 m de altura ou mais (DC-82, Cap. 2, § 8.1-3), além do cinturão, a APR precisa indicar onde o Sistema de Proteção contra Quedas (SPQ) será ancorado (ponto de ancoragem ou linha de vida) e confirmar o plano de resgate.',
        campoCorrecao: 'engenharia',
        textoCorrecaoCurto:
          'Instalar ponto de ancoragem/linha de vida para o Sistema de Proteção contra Quedas (SPQ) >1,80 m (DC-82, Cap. 2, § 8.3).',
      });
    }

    const tipoTelhado = formData.tipoTelhado;
    if (!tipoTelhado || tipoTelhado === 'nao_aplicavel') {
      const detectouFibro = /(fibrocimento|amianto|telha fragil|claraboia)/.test(
        textoGeral
      );
      const detectouCeramica = /(ceramica|colonial|barro)/.test(textoGeral);
      const detectouMetalica = /(metalica|zinco|galvanizada|aluzinc)/.test(
        textoGeral
      );

      if (!detectouFibro && !detectouCeramica && !detectouMetalica) {
        pendencias.push({
          id: 'tipo_telhado_definir',
          nivel: 'MEDIA',
          categoria: 'Telhado',
          etapaAlvo: alvoTelhado,
          mensagem:
            'Selecione o tipo de telhado do prédio (Cerâmica, Metálica ou Fibrocimento) na Revisão Manual para aplicar a técnica correta (DC-82, Cap. 2, § 9).',
          referenciaDC82: 'DC-82, Cap. 2, § 9',
          explicacaoCF:
            'Cada tipo de cobertura exige precaução própria conforme o DC-82 (Cap. 2, § 9): telhas de fibrocimento exigem tábuas/pranchas travadas; telhas cerâmicas exigem retirada em dupla apoiada na estrutura e materiais a >=60 cm da beirada.',
        });
      }
    } else if (tipoTelhado === 'fibrocimento') {
      const temPranchas = /(tabua|prancha|passarela|claraboia)/.test(textoGeral);
      if (!temPranchas) {
        pendencias.push({
          id: 'telhado_fibrocimento_pranchas',
          nivel: 'ALTA',
          categoria: 'Telhado Fibrocimento',
          etapaAlvo: alvoTelhado,
          mensagem:
            'Telhado de fibrocimento/frágil: exigir tábuas ou pranchas travadas sobre a estrutura e proteção em claraboias (DC-82, Cap. 2, § 9.6).',
          referenciaDC82: 'DC-82, Cap. 2, § 9.6',
          explicacaoCF:
            'Telhas de fibrocimento podem romper repentinamente com o peso de uma pessoa. O DC-82 (Cap. 2, § 9.6) exige tábuas ou pranchas firmemente apoiadas na estrutura e proteção contra queda em claraboias.',
          campoCorrecao: 'engenharia',
          textoCorrecaoCurto:
            'Usar tábuas/pranchas travadas sobre estrutura e proteger claraboias (DC-82, Cap. 2, § 9.6).',
        });
      }
    } else if (tipoTelhado === 'ceramica') {
      const temCuidadoCeramica =
        /(60 cm|60cm|beirada|em dupla|estrutura|laje)/.test(textoGeral);
      if (!temCuidadoCeramica) {
        pendencias.push({
          id: 'telhado_ceramica_beirada',
          nivel: 'ALTA',
          categoria: 'Telhado Cerâmica',
          etapaAlvo: alvoTelhado,
          mensagem:
            'Telhado cerâmico: retirar telhas em dupla apoiando-se na estrutura/laje e manter materiais a >=60 cm da beirada (DC-82, Cap. 2, § 9.5).',
          referenciaDC82: 'DC-82, Cap. 2, § 9.5',
          explicacaoCF:
            'Em telhados cerâmicos, deve-se pisar apenas nos apoios estruturais, remover telhas em dupla e manter ferramentas/materiais a pelo menos 60 cm de beiradas desprotegidas (DC-82, Cap. 2, § 9.5).',
          campoCorrecao: 'administrativo',
          textoCorrecaoCurto:
            'Retirar telhas cerâmicas em dupla sobre apoio firme; manter materiais a >=60 cm da beirada (DC-82, Cap. 2, § 9.5).',
        });
      }
    } else if (tipoTelhado === 'metalica') {
      const temCuidadoMetalica = /(chuva|vento|escorregadio|orvalho)/.test(
        textoGeral
      );
      if (!temCuidadoMetalica) {
        pendencias.push({
          id: 'telhado_metalica_clima',
          nivel: 'ALTA',
          categoria: 'Telhado Metálico',
          etapaAlvo: alvoTelhado,
          mensagem:
            'Telhado metálico: proibir acesso com umidade, orvalho, chuva ou vento forte (DC-82, Cap. 2, § 9.2-3).',
          referenciaDC82: 'DC-82, Cap. 2, § 9.2-3',
          explicacaoCF:
            'Telhas metálicas tornam-se extremamente escorregadias com umidade ou orvalho e conduzem calor/eletricidade. Sair imediatamente do telhado se houver nuvens carregadas, vento forte ou chuva (DC-82, Cap. 2, § 9.2-3).',
          campoCorrecao: 'administrativo',
          textoCorrecaoCurto:
            'Proibir acesso em telha metálica úmida/molhada e sair se houver vento ou chuva (DC-82, Cap. 2, § 9.2-3).',
        });
      }
    }
  }

  // 5. Caixa d'Água / Reservatório (Espaço Confinado + Modo de Acesso)
  if (detectouCaixaAgua) {
    const alvoCaixa = etapaCaixaIdx >= 0 ? etapaCaixaIdx + 1 : 2;
    const temVigia = /(vigia|observador externo|acompanhamento externo)/.test(
      textoGeral
    );
    if (!temVigia) {
      pendencias.push({
        id: 'caixa_vigia_externo',
        nivel: 'CRITICA',
        categoria: 'Espaço Confinado',
        etapaAlvo: alvoCaixa,
        mensagem:
          'Manter vigia externo permanente na entrada do reservatório com plano de resgate pronto (DC-82, Cap. 2, § 18.3-4).',
        referenciaDC82: 'DC-82, Cap. 2, § 18.3-4',
        explicacaoCF:
          'Reservatórios e caixas d’água são espaços confinados (DC-82, Cap. 1, § 30 e Cap. 2, § 18.3-4). É obrigatório manter um vigia externo treinado o tempo todo na abertura e plano de resgate pronto antes da entrada.',
        campoCorrecao: 'administrativo',
        textoCorrecaoCurto:
          'Manter vigia externo permanente na entrada e plano de resgate pronto (DC-82, Cap. 2, § 18.3-4).',
      });
    }

    if (formData.acessoCaixaAgua === 'alcapao_forro') {
      const temCuidadoForro = /(viga|passarela|forro|iluminacao)/.test(
        textoGeral
      );
      if (!temCuidadoForro) {
        pendencias.push({
          id: 'caixa_alcapao_forro',
          nivel: 'ALTA',
          categoria: 'Acesso via Alçapão / Forro',
          etapaAlvo: alvoCaixa,
          mensagem:
            'Acesso por alçapão/forro: iluminar entre forro, pisar somente sobre vigas/passarela e isolar fiação elétrica (DC-82, Cap. 1, § 9.4 e § 28.3).',
          referenciaDC82: 'DC-82, Cap. 1, § 9.4 e § 28.3',
          explicacaoCF:
            'Ao acessar a caixa d’água pelo alçapão do forro PVC, nunca se deve pisar diretamente no forro. Garantir iluminação adequada no entre forro (DC-82, Cap. 1, § 9.4) e proteger conexões elétricas contra umidade (§ 28.3).',
          campoCorrecao: 'engenharia',
          textoCorrecaoCurto:
            'Iluminar entre forro, pisar só sobre vigas/passarela e desligar fiação próxima (DC-82, Cap. 1, § 9.4 e § 28.3).',
        });
      }
    } else if (formData.acessoCaixaAgua === 'externo_escada_andaime') {
      const temCuidadoExterno =
        /(amarrar|amarração|0 90|0,90|andaime|guarda corpo|guarda-corpo)/.test(
          textoGeral
        );
      if (!temCuidadoExterno) {
        pendencias.push({
          id: 'caixa_externo_escada_andaime',
          nivel: 'ALTA',
          categoria: 'Acesso Externo (Escada/Andaime)',
          etapaAlvo: alvoCaixa,
          mensagem:
            'Acesso externo à caixa: amarrar escada (+0,90 m acima do apoio, proporção 4:1) ou usar andaime travado com guarda-corpo (DC-82, Cap. 1, § 23.11-13; Cap. 2, § 10).',
          referenciaDC82: 'DC-82, Cap. 1, § 23.11-13 e Cap. 2, § 10',
          explicacaoCF:
            'Para reservatórios externos, a escada extensível deve ser amarrada no topo/base na proporção 4:1 e ultrapassar 0,90 m do ponto de apoio (DC-82, Cap. 1, § 23.11-13), ou utilizar andaime nivelado com rodas travadas e guarda-corpo (Cap. 2, § 10).',
          campoCorrecao: 'engenharia',
          textoCorrecaoCurto:
            'Amarrar escada (+0,90 m, 4:1) ou travar andaime com guarda-corpo (DC-82, Cap. 1, § 23; Cap. 2, § 10).',
        });
      }
    }
  }

  // 6. Produtos Químicos (FDS)
  if (detectouQuimico) {
    const alvoQuim = etapaQuimicoIdx >= 0 ? etapaQuimicoIdx + 1 : 3;
    const temFDS = /(fds|ficha de dados de seguranca|fispq)/.test(textoGeral);
    if (!temFDS) {
      pendencias.push({
        id: 'quimico_fds',
        nivel: 'ALTA',
        categoria: 'Produtos Químicos',
        etapaAlvo: alvoQuim,
        mensagem:
          'Manter Ficha de Dados de Segurança (FDS) do cloro/produto químico disponível no local e usar óculos ampla visão (DC-82, Cap. 1, § 15.2 e § 27.2).',
        referenciaDC82: 'DC-82, Cap. 1, § 15.2 e § 27.2',
        explicacaoCF:
          'Todo produto químico utilizado (como água sanitária/cloro) exige cópia atualizada da Ficha de Dados de Segurança (FDS) disponível no local e uso de óculos de ampla visão e luvas impermeáveis (DC-82, Cap. 1, § 15.2 e § 27.2).',
        campoCorrecao: 'administrativo',
        textoCorrecaoCurto:
          'Manter Ficha de Dados de Segurança (FDS) no local e usar óculos ampla visão (DC-82, Cap. 1, § 27.2).',
      });
    }
  }

  // 7. Escadas em geral (0,90 m e amarração)
  if (detectouEscada && formData.acessoCaixaAgua !== 'externo_escada_andaime') {
    const alvoEsc = etapaEscadaIdx >= 0 ? etapaEscadaIdx + 1 : 2;
    const temRegraEscada = /(0 90|0,90|4 1|amarrar|fixar)/.test(textoGeral);
    if (!temRegraEscada) {
      pendencias.push({
        id: 'escada_amarracao_90',
        nivel: 'MEDIA',
        categoria: 'Escadas',
        etapaAlvo: alvoEsc,
        mensagem:
          'Fixar/amarrar a escada no topo e na base e estendê-la 0,90 m acima do ponto de apoio (DC-82, Cap. 1, § 23.12-13).',
        referenciaDC82: 'DC-82, Cap. 1, § 23.12-13',
        explicacaoCF:
          'Escadas de acesso a plataformas ou telhados devem ser amarradas no topo e na base (com ajudante segurando até fixar) e ultrapassar em pelo menos 0,90 m o ponto de apoio (DC-82, Cap. 1, § 23.12-13).',
        campoCorrecao: 'engenharia',
        textoCorrecaoCurto:
          'Amarrar topo/base da escada e estender 0,90 m acima do apoio (DC-82, Cap. 1, § 23.12-13).',
      });
    }
  }

  // 8. Responsável nominal e Hierarquia de Controles em cada etapa
  const todasTemResponsavel = formData.etapas.every(
    (e) =>
      e.responsavel &&
      e.responsavel.trim().length >= 3 &&
      e.responsavel.trim().toUpperCase() !== 'DEFINIR NOME'
  );
  if (todasTemResponsavel) {
    pontosPositivos.push('Todas as etapas possuem responsável nominal definido.');
  } else {
    pendencias.push({
      id: 'responsavel_etapas',
      nivel: 'ALTA',
      categoria: 'Responsabilidade',
      mensagem:
        'Definir o nome completo do irmão responsável em todas as etapas da APR.',
      referenciaDC82: 'DC-82, Apêndice A, § 2',
      explicacaoCF:
        'Cada etapa do formulário deve indicar nominalmente o irmão encarregado por acompanhar a execução segura.',
    });
  }

  const temHierarquiaAlemEPI = formData.etapas.some(
    (e) =>
      Boolean(e.controles.eliminacao?.trim()) ||
      Boolean(e.controles.substituicao?.trim()) ||
      Boolean(e.controles.engenharia?.trim()) ||
      Boolean(e.controles.administrativo?.trim())
  );
  if (temHierarquiaAlemEPI) {
    pontosPositivos.push(
      'Hierarquia de controles aplicada com medidas preventivas além do EPI.'
    );
  }

  if (
    formData.telefonesEmergencia &&
    formData.telefonesEmergencia.trim().length >= 5
  ) {
    pontosPositivos.push('Telefones de emergência informados no cabeçalho.');
  }

  // 9. Avaliação de extensão de texto para impressão (1 a 2 páginas)
  let celulasExtensas = 0;
  let totalCaracteres = 0;

  formData.etapas.forEach((etapa, idx) => {
    const controlesSoma = [
      etapa.controles.eliminacao,
      etapa.controles.substituicao,
      etapa.controles.engenharia,
      etapa.controles.administrativo,
      etapa.controles.epi,
    ]
      .filter(Boolean)
      .join(' ').length;

    totalCaracteres +=
      etapa.etapaServico.length + etapa.perigos.length + controlesSoma;

    if (
      etapa.etapaServico.length > LIMITE_TEXTO_PDF.etapaServico ||
      etapa.perigos.length > LIMITE_TEXTO_PDF.perigos ||
      controlesSoma > LIMITE_TEXTO_PDF.controles
    ) {
      celulasExtensas += 1;
      pendencias.push({
        id: 'celula_extensa_' + (idx + 1),
        nivel: 'BAIXA',
        categoria: 'Impressão',
        etapaAlvo: idx + 1,
        mensagem:
          'Etapa ' +
          (idx + 1) +
          ' possui texto longo para a caixa do PDF; use "Enxugar Textos" para manter a fonte legível.',
        referenciaDC82: 'DC-82, Cap. 1, § 7',
        explicacaoCF:
          'Para facilitar a leitura rápida pela equipe no local de trabalho, as células da APR devem conter frases curtas e diretas.',
      });
    }
  });

  const paginasEstimadas = Math.max(
    1,
    Math.min(
      3,
      Math.ceil((formData.etapas.length + Math.floor(totalCaracteres / 950)) / 4)
    )
  );
  const legivelParaImpressao = celulasExtensas === 0 && paginasEstimadas <= 2;

  if (legivelParaImpressao) {
    pontosPositivos.push(
      'Textos objetivos e legíveis para impressão (' +
        paginasEstimadas +
        ' pág.).'
    );
  }

  const ultimoPassoNorm = textosEtapas[textosEtapas.length - 1] || '';
  const possuiFim =
    formData.etapas.length >= 2 &&
    /(limpeza|limpar|organiza|recolher|fechar|guardar|encerramento|final)/.test(
      ultimoPassoNorm
    );

  return {
    fichaPrincipalId,
    fichaPrincipalNome,
    pendencias,
    pontosPositivos,
    esbocosRecomendados: Array.from(esbocosSet),
    detectouTelhado,
    detectouCaixaAgua,
    comunicacao: {
      claraParaQualquerPessoa: celulasExtensas === 0,
      parecerClareza:
        celulasExtensas === 0
          ? 'Linguagem direta e fácil de ler na folha impressa por qualquer voluntário.'
          : 'Há ' +
            celulasExtensas +
            ' etapa(s) com texto extenso que podem reduzir a letra na caixa do PDF.',
      possuiComecoMeioFim: temPreparacaoEtapa1 && possuiFim,
      parecerEstrutura:
        temPreparacaoEtapa1 && possuiFim
          ? 'Sequência lógica completa com preparação inicial, execução e organização final.'
          : 'Confirme se há etapa inicial de isolamento/conferência e etapa final de limpeza.',
      paginasEstimadas,
      legivelParaImpressao,
      parecerImpressao: legivelParaImpressao
        ? 'Cabe confortavelmente em ' +
          paginasEstimadas +
          ' página(s) sem cortar texto.'
        : 'Recomenda-se enxugar os textos longos na Revisão Manual para caber em até 2 páginas com letra grande.',
    },
  };
}

function limparPontuacaoETexto(texto: string): string {
  return texto
    .replace(/,,+/g, ',')
    .replace(/\s+e(?=[;.])/gi, '')
    .replace(/\.\s*([A-ZÀ-Ú])/g, '. $1')
    .replace(/([a-zà-ú])\.([A-ZÀ-Ú])/g, '$1. $2')
    .replace(/EPI['’]?S/gi, 'EPIs')
    .replace(/\boculos\b/gi, 'óculos')
    .replace(/\bmascara(s)?\b/gi, 'máscara$1')
    .replace(/\bm[aá]scara\s+e\s*;/gi, 'máscara e óculos ampla visão;')
    .replace(/\bquimica\b/gi, 'química')
    .replace(/\benxague\b/gi, 'enxágue')
    .replace(/\bate\b/gi, 'até')
    .replace(/\bsaida\b/gi, 'saída')
    .replace(/\bsaidas\b/gi, 'saídas')
    .replace(/\besfor[cç]o f[ií]sico\b/gi, 'esforço físico')
    .replace(/\bantiqueda\b/gi, 'antiqueda')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarTituloEtapa(texto: string): string {
  const inicialMaiuscula = texto.replace(
    /^(\s*)([a-zà-ú])/,
    (_match, espacos: string, letra: string) =>
      espacos + letra.toLocaleUpperCase('pt-BR')
  );
  return inicialMaiuscula.replace(
    /([—:]\s*)([a-zà-ú])/g,
    (_match, separador: string, letra: string) =>
      separador + letra.toLocaleUpperCase('pt-BR')
  );
}

export function aplicarMelhoriasAutomaticas(
  formData: APRFormData,
  auditoria: ResultadoAuditoriaAPR
): APRFormData {
  const copia: APRFormData = structuredClone(formData);
  const originais: Record<string, string> = { ...(copia.originaisCF || {}) };

  const salvarOriginalSeNovo = (chave: string, valorAnterior: string) => {
    if (originais[chave] === undefined) {
      originais[chave] = valorAnterior;
    }
  };

  copia.etapas.forEach((etapa, idx) => {
    const stepLimpo = normalizarTituloEtapa(
      limparPontuacaoETexto(etapa.etapaServico)
    );
    if (stepLimpo !== etapa.etapaServico) {
      salvarOriginalSeNovo('etapa_' + idx + '_etapaServico', etapa.etapaServico);
      etapa.etapaServico = stepLimpo;
    }

    const perigoLimpo = limparPontuacaoETexto(etapa.perigos);
    if (perigoLimpo !== etapa.perigos) {
      salvarOriginalSeNovo('etapa_' + idx + '_perigos', etapa.perigos);
      etapa.perigos = perigoLimpo;
    }

    (
      ['eliminacao', 'substituicao', 'engenharia', 'administrativo', 'epi'] as const
    ).forEach((nivel) => {
      const atual = etapa.controles[nivel];
      if (!atual) return;
      const limpo = limparPontuacaoETexto(atual);
      if (limpo !== atual) {
        salvarOriginalSeNovo('etapa_' + idx + '_' + nivel, atual);
        etapa.controles[nivel] = limpo;
      }
    });
  });

  if (auditoria.pendencias.some((p) => p.id === 'equipe_minima')) {
    copia.equipeQtd = Math.max(2, copia.equipeQtd || 1);
  }

  for (const pend of auditoria.pendencias) {
    if (!pend.campoCorrecao || !pend.textoCorrecaoCurto) continue;
    const targetIdx = Math.min(
      copia.etapas.length - 1,
      Math.max(0, (pend.etapaAlvo || 1) - 1)
    );
    const etapa = copia.etapas[targetIdx];
    const nivel = pend.campoCorrecao;
    const valorAtual = etapa.controles[nivel] || '';
    const recomendacao = comprimirFrasePreservandoSentido(
      pend.textoCorrecaoCurto
    );
    const textoEtapa = textoCompletoEtapa(etapa);
    const referencia = normalizarTexto(
      compactarCitacoesDC82(pend.referenciaDC82)
    );
    const regraJaExiste =
      textoEtapa.includes(normalizarTexto(recomendacao)) ||
      (referencia.length > 0 && textoEtapa.includes(referencia));

    if (!regraJaExiste) {
      salvarOriginalSeNovo('etapa_' + targetIdx + '_' + nivel, valorAtual);
      etapa.controles[nivel] = comprimirFrasePreservandoSentido(
        valorAtual
          ? valorAtual.replace(/[.;\s]*$/, '') + '; ' + recomendacao
          : recomendacao
      );
    }
  }

  const textoClimatico = normalizarTexto(
    [copia.servico, ...copia.etapas.map((e) => e.etapaServico + ' ' + e.perigos)].join(' ')
  );
  if (/telhado|altura|espaco confinado|forro|solar|externo/.test(textoClimatico)) {
    const etapaAlvo = copia.etapas.find((e) =>
      /(telhado|altura|espaco confinado|forro|externo|solar)/.test(normalizarTexto(e.etapaServico + ' ' + e.perigos))
    ) || copia.etapas[0];
    if (etapaAlvo) {
      const administrativoAtual = etapaAlvo.controles.administrativo || '';
      const epiAtual = etapaAlvo.controles.epi || '';
      const climaAdmin =
        'Pausas p/ resfriamento à sombra e hidratação a cada 15-20 min; reaplicar protetor a cada 2h; vigia atento a sinais de insolação.';
      const climaEPI =
        'Protetor ou bloqueador solar FPS 30 ou superior, camisa de manga comprida, proteção de pescoço/nuca e óculos com proteção UV.';
      const jaTemPausaClimatica =
        etapaContemTrecho(etapaAlvo, 'Pausas p/ resfriamento') ||
        etapaContemTrecho(etapaAlvo, 'Pausas à sombra') ||
        etapaContemTrecho(etapaAlvo, 'Pausas programadas para descanso');
      if (!jaTemPausaClimatica) {
        etapaAlvo.controles.administrativo =
          limparPontuacaoETexto([administrativoAtual, climaAdmin].filter(Boolean).join(' ').replace(/\.?\s*$/, '.'));
      }
      if (
        !etapaContemTrecho(etapaAlvo, 'protetor solar') &&
        !etapaContemTrecho(etapaAlvo, 'bloqueador solar FPS 30')
      ) {
        etapaAlvo.controles.epi =
          limparPontuacaoETexto([epiAtual, climaEPI].filter(Boolean).join(' ').replace(/\.?\s*$/, '.'));
      }
    }
  }

  copia.etapas.forEach((etapa, idx) => {
    if (idx > 0) {
      etapa.controles.administrativo = removerMedidasGeraisRepetidas(
        copia.etapas,
        idx,
        etapa.controles.administrativo || ''
      );
    }
    if (etapa.controles.epi) {
      etapa.controles.epi = normalizarListaOculos(etapa.controles.epi);
    }
  });
  atualizarEPIsPorEtapa(copia.etapas);

  if (copia.etapas[0]) {
    const etapaUm = copia.etapas[0];
    etapaUm.controles.engenharia = 'Amarrar topo/base da escada e estender 0,90m acima do apoio (DC-82 1.23.12-13).';
    etapaUm.controles.administrativo = 'Equipe treinada em altura (>1,80m) e espaço confinado; plano de resgate e vigia externo permanente (DC-82 2.18.3-4); inspecionar escada, cinto e materiais; pausa p/ hidratação.';
  }

  copia.etapas.forEach((etapa, idx) => {
    const textoEtapa = normalizarTexto(etapa.etapaServico + ' ' + etapa.perigos);
    if (idx === 1 && /(telhado|altura|queda|cobertura|calha)/.test(textoEtapa)) {
      etapa.controles.engenharia = 'Ponto de ancoragem/linha de vida p/ SPQ >1,80m (DC-82 2.8.3); tábuas travadas sobre estrutura e proteger claraboias (DC-82 2.9.6).';
      etapa.controles.administrativo = 'Remover telhas em dupla; pausas à sombra a cada 20 min e reaplicar protetor a cada 2h.';
      etapa.controles.epi = 'Protetor solar FPS 30+, manga longa, proteção nuca e óculos UV.';
    }
    if (idx === 2 && /(cloro|quim|produto|dilu|fds|tinta|sanitaria)/.test(textoEtapa)) {
      etapa.controles.administrativo = limparPontuacaoETexto(
        (etapa.controles.administrativo || '')
          .replace(/óculos de proteção/gi, '')
          .replace(/;\s*;/g, ';')
      );
      if (etapa.controles.epi) {
        etapa.controles.epi = normalizarListaOculos(etapa.controles.epi)
          .replace(/\bóculos de proteção\b/gi, 'óculos ampla visão');
      }
      const fdsText = 'FDS no local (DC-82 1.27.2).';
      etapa.controles.administrativo = limparPontuacaoETexto(
        [etapa.controles.administrativo, fdsText].filter((item) => item && !item.includes(fdsText)).join('; ').replace(/;\s*$/, '.')
      );
    }
    if (copia.etapas.length === 5 && idx === 4) {
      const textoFechamento = normalizarTexto(etapa.etapaServico + ' ' + etapa.perigos);
      if (/organiz|fech|encerr|limpez|recolh|guardar|desmont|retir/.test(textoFechamento)) {
        delete etapa.controles.epi;
      }
    }
  });

  copia.originaisCF = originais;
  return consolidarReferenciasDC82(copia);
}

function comprimirFrasePreservandoSentido(
  texto: string
): string {
  return compactarRedacaoAPR(compactarCitacoesDC82(limparPontuacaoETexto(texto)))
    .replace(/Equipamentos de Proteção Individual/gi, 'EPIs')
    .replace(/Treinador de Manutenção \(TM\)/gi, 'TM')
    .replace(/\bcom o objetivo de\b/gi, 'para')
    .replace(/\ba fim de\b/gi, 'para')
    .replace(/\bcertificar-se de que\b/gi, 'garantir que')
    .replace(/\bantes de iniciar o serviço\b/gi, 'antes do início')
    .replace(/\bpara\s+/gi, 'p/ ');
}

function removerCitacoesDC82(texto: string): string {
  return texto.replace(/\s*\(DC-82,[^)]*\)/gi, '').replace(/\s+/g, ' ').trim();
}

function atualizarEPIsPorEtapa(etapas: EtapaAPR[]): Map<number, string> {
  const alterados = new Map<number, string>();
  const episDetalhados: Array<{ conjunto: string; numero: number }> = [];

  etapas.forEach((etapa, idx) => {
    const atual = etapa.controles.epi?.trim();
    if (!atual || /^Mesmos EPIs da Etapa \d+$/i.test(atual)) return;

    const itens = atual
      .replace(/^(?:usar|utilizar|utilize|vestir|calçar)\s*:?\s*/i, '')
      .split(/[,;]|\s+e\s+/i)
      .map(normalizarTexto)
      .filter(Boolean)
      .sort();
    const conjunto = itens.join('|');
    const anterior = episDetalhados.find((item) => item.conjunto === conjunto);
    const temVerbo = /^(?:usar|utilizar|utilize|vestir|calçar)\b/i.test(atual);
    const novo = anterior
      ? 'Mesmos EPIs da Etapa ' + anterior.numero
      : temVerbo
        ? atual
        : 'Usar: ' + atual;

    if (novo !== atual) {
      alterados.set(idx, etapa.controles.epi || '');
      etapa.controles.epi = novo;
    }
    if (!anterior) episDetalhados.push({ conjunto, numero: etapa.numero });
  });

  return alterados;
}

function removerMedidasGeraisRepetidas(
  etapas: EtapaAPR[],
  indice: number,
  administrativo: string
): string {
  if (!administrativo.trim()) return administrativo;
  const textoEtapaUm = normalizarTexto(
    Object.values(etapas[0]?.controles || {}).filter(Boolean).join(' ')
  );
  const medidas = [
    {
      chave: 'resgate',
      regra: /plano.{0,35}resgate|resgate.{0,35}plano/,
    },
    {
      chave: 'vigia',
      regra: /vigia externo|vigia do lado de fora|vigia atento a sinais de insolacao/,
    },
    {
      chave: 'hidratacao',
      regra: /hidrat|agua potavel|pausas p\/ resfriamento|pausas a sombra/,
    },
    {
      chave: 'altura',
      regra: /(?:trein|capac|autoriz).{0,35}altura|altura.{0,35}(?:trein|capac|autoriz)/,
    },
    {
      chave: 'confinado',
      regra: /(?:trein|capac|autoriz).{0,35}espaco confinado|espaco confinado.{0,35}(?:trein|capac|autoriz)/,
    },
  ];
  const medidasJaDefinidas = medidas
    .filter((medida) => medida.regra.test(textoEtapaUm))
    .map((medida) => medida.chave);
  const vistas = new Set<string>();

  const clausulas = administrativo
    .split(/;\s*|(?<=[.!?])\s+/)
    .map((clausula) => clausula.trim())
    .filter(Boolean);
  const restantes = clausulas.filter((clausula) => {
    const normalizada = normalizarTexto(clausula);
    const medida = medidas.find(
      (item) => item.regra.test(normalizada) && medidasJaDefinidas.includes(item.chave)
    );
    if (indice > 0 && medida) {
      if (
        medida.chave === 'vigia' &&
        /nunca entrar.*resgat|resgat.*sem equipamento/.test(normalizada)
      ) {
        return true;
      }
      return false;
    }

    const repetida = medidas.find((item) => item.regra.test(normalizada));
    if (repetida && vistas.has(repetida.chave)) return false;
    if (repetida) vistas.add(repetida.chave);
    return true;
  });

  return limparPontuacaoETexto(restantes.join('; '));
}

function normalizarListaOculos(epi: string): string {
  return epi
    .replace(/óculos de proteção\s*(?:,|;|e)\s*óculos ampla visão/gi, 'óculos ampla visão')
    .replace(/óculos ampla visão\s*(?:,|;|e)\s*óculos de proteção/gi, 'óculos ampla visão');
}

export function enxugarTextosParaImpressao(formData: APRFormData): APRFormData {
  const copia: APRFormData = structuredClone(formData);
  const originais: Record<string, string> = { ...(copia.originaisCF || {}) };

  const salvarOriginalSeNovo = (chave: string, valorAnterior: string) => {
    if (originais[chave] === undefined) {
      originais[chave] = valorAnterior;
    }
  };

  copia.etapas.forEach((etapa, idx) => {
    let novoStep =
      comprimirFrasePreservandoSentido(etapa.etapaServico).trim() ||
      etapa.etapaServico;
    if (novoStep.length > LIMITE_TEXTO_PDF.etapaServico) {
      novoStep = removerCitacoesDC82(novoStep);
    }
    if (novoStep !== etapa.etapaServico) {
      salvarOriginalSeNovo('etapa_' + idx + '_etapaServico', etapa.etapaServico);
      etapa.etapaServico = novoStep;
    }

    let novoPerigo =
      comprimirFrasePreservandoSentido(etapa.perigos).trim() ||
      etapa.perigos;
    if (novoPerigo.length > LIMITE_TEXTO_PDF.perigos) {
      novoPerigo = removerCitacoesDC82(novoPerigo);
    }
    if (novoPerigo !== etapa.perigos) {
      salvarOriginalSeNovo('etapa_' + idx + '_perigos', etapa.perigos);
      etapa.perigos = novoPerigo;
    }

    const niveisAtivos = (
      ['eliminacao', 'substituicao', 'engenharia', 'administrativo', 'epi'] as const
    ).filter((n) => Boolean(etapa.controles[n]?.trim()));

    niveisAtivos.forEach((nivel) => {
      const atual = etapa.controles[nivel] || '';
      const comprimido =
        comprimirFrasePreservandoSentido(atual).trim() || atual;
      if (comprimido !== atual) {
        salvarOriginalSeNovo('etapa_' + idx + '_' + nivel, atual);
        etapa.controles[nivel] = comprimido;
      }
    });

  });

  copia.etapas.forEach((etapa, idx) => {
    const textoEtapa = textoCompletoEtapa(etapa);
    const textoEtapaAnterior = idx > 0
      ? textoCompletoEtapa(copia.etapas[idx - 1])
      : '';
    const possuiPausaEspecifica =
      /pausas p resfriamento|pausa programada/i.test(
        normalizarTexto(textoEtapa + ' ' + textoEtapaAnterior)
      );

    if (possuiPausaEspecifica && etapa.controles.administrativo) {
      const atual = etapa.controles.administrativo;
      const enxuto = limparPontuacaoETexto(
        atual.replace(/\bFazer pausas programadas\.?/gi, '')
      );
      if (enxuto !== atual) {
        salvarOriginalSeNovo('etapa_' + idx + '_administrativo', atual);
        etapa.controles.administrativo = enxuto;
      }
    }

    const epi = etapa.controles.epi || '';
    const engenharia = etapa.controles.engenharia || '';
    const possuiEPIOuSPQ = Boolean(epi.trim()) || /\bspq\b/i.test(engenharia);
    if (possuiEPIOuSPQ && etapa.controles.administrativo) {
      const atual = etapa.controles.administrativo;
      const enxuto = removerEPIsGenericos(atual, epi);
      if (enxuto !== atual) {
        salvarOriginalSeNovo('etapa_' + idx + '_administrativo', atual);
        etapa.controles.administrativo = enxuto;
      }
    }

    const amarradaNaEtapaUm =
      idx === 1 &&
      /amarrar topo base da escada/.test(
        normalizarTexto(copia.etapas[0].etapaServico + ' ' + textoCompletoEtapa(copia.etapas[0]))
      );
    if (amarradaNaEtapaUm) {
      (['eliminacao', 'substituicao', 'engenharia', 'administrativo', 'epi'] as const)
        .forEach((nivel) => {
          const atual = etapa.controles[nivel];
          if (!atual) return;
          const enxuto = limparPontuacaoETexto(
            atual.replace(/\bAncorar a escada\.?/gi, '')
          );
          if (enxuto !== atual) {
            salvarOriginalSeNovo('etapa_' + idx + '_' + nivel, atual);
            etapa.controles[nivel] = enxuto;
          }
        });
    }
  });

  copia.etapas.forEach((etapa, idx) => {
    if (idx > 0) {
      etapa.controles.administrativo = removerMedidasGeraisRepetidas(
        copia.etapas,
        idx,
        etapa.controles.administrativo || ''
      );
    }
    if (etapa.controles.epi) {
      etapa.controles.epi = normalizarListaOculos(etapa.controles.epi);
    }
  });
  atualizarEPIsPorEtapa(copia.etapas);

  copia.originaisCF = originais;
  return consolidarReferenciasDC82(copia);
}


function removerEPIsGenericos(administrativo: string, epi: string): string {
  const epiNormalizado = normalizarTexto(epi);
  const enxuto = administrativo.replace(
    /\bUtilizar EPIs\b(?:\s*,\s*([^.;]+))?\.?/gi,
    (_frase, itensEspecificos: string | undefined) => {
      if (!itensEspecificos) return '';
      const itensMantidos = itensEspecificos
        .split(/,|\s+e\s+/i)
        .map((item) => item.trim())
        .filter((item) => {
          const itemNormalizado = normalizarTexto(item);
          return (
            itemNormalizado &&
            (!epiNormalizado ||
              (!epiNormalizado.includes(itemNormalizado) &&
                !itemNormalizado.includes(epiNormalizado)))
          );
        });
      return itensMantidos.join(', ');
    }
  );
  return limparPontuacaoETexto(enxuto);
}
