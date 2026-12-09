import { APRFormData } from './schemaZod';

export interface TemplateAtividadeAltoRisco extends Partial<APRFormData> {
  id: string;
  categoria: string;
}

export const TEMPLATES_SOLAR: Record<'STRING' | 'MICRO', TemplateAtividadeAltoRisco> = {
  STRING: {
    id: 'SOLAR_STRING',
    categoria: 'Predial / Elétrica — Sistema Fotovoltaico (Inversor Padrão)',
    formulario: 'DC-85',
    servico: 'Instalação ou Manutenção Fotovoltaica (Inversor Padrão - String)',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E5 — Como usar o equipamento do SPQ',
      'J1 — Limpeza e organização do local de trabalho',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Isolar a área inferior, fixar escada de fibra e montar ponto de ancoragem com linha de vida antes de subir.',
        perigos:
          'Queda de altura acima de 1,80 m, queda de ferramentas sobre pessoas e choque elétrico em rede próxima.',
        controles: {
          substituicao: 'Usar escada de fibra de vidro (nunca metálica) perto de eletricidade.',
          engenharia:
            'Isolar área térrea (raio 3 m) com cones/fita; fixar escada no topo e base passando 0,90 m do apoio.',
          administrativo:
            'Somente maiores de 18 anos treinados e autorizados; plano de resgate pronto (< 10 min); nunca sozinho.',
          epi: 'Cinto paraquedista, talabarte em Y, trava-queda, capacete com jugular e calçado antiderrapante.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Desligar disjuntor CA e chave seccionadora CC, aplicar bloqueio LOTO e testar ausência de tensão.',
        perigos:
          'Choque elétrico em alta tensão contínua (até 1000V CC), arco elétrico e religamento acidental.',
        controles: {
          engenharia: 'Bloqueio físico com cadeado no disjuntor CA e na chave seccionadora CC.',
          administrativo:
            'Etiqueta de advertência no quadro; testar circuito com multímetro CAT III 1000V antes de abrir conectores MC4.',
          epi: 'Luvas isolantes conforme classe de tensão, óculos de proteção e calçado fechado.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 3,
        etapaServico:
          'Caminhar sobre pranchas travadas, revisar vedação EPDM, aperto dos grampos e eletrodutos UV.',
        perigos:
          'Ruptura de telhas frágeis (fibrocimento), escorregões e queda de ferramentas pela beirada.',
        controles: {
          engenharia: 'Plataforma de tábuas travadas sobre a estrutura do telhado; proteger claraboias.',
          administrativo:
            'Não pisar direto nas telhas; manter ferramentas a no mínimo 60 cm da beirada; pausas na sombra com água.',
          epi: 'SPQ conectado à linha de vida o tempo todo, luvas de proteção mecânica e protetor solar.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 4,
        etapaServico:
          'Lavar painéis frios, religar CC e depois CA, conferir display do inversor e recolher o SPQ.',
        perigos:
          'Choque térmico com trinca no vidro dos módulos, infiltração nas vedações e queda na descida.',
        controles: {
          administrativo:
            'Lavar apenas no início da manhã ou fim da tarde com água limpa e escova macia (sem alta pressão); descer de frente.',
          epi: 'Luvas impermeáveis, óculos de proteção e calçado antiderrapante até desmontar o acesso.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Chuva, telhado molhado, nuvens carregadas, vento forte ou raios.',
      'Falta de ponto de ancoragem homologado, SPQ incompleto ou ausência de plano de resgate.',
      'Inversor ou String Box energizados durante manuseio de cabos ou conectores.',
    ],
  },

  MICRO: {
    id: 'SOLAR_MICRO',
    categoria: 'Predial / Elétrica — Sistema Fotovoltaico (Microinversores)',
    formulario: 'DC-85',
    servico: 'Instalação ou Manutenção Fotovoltaica (Microinversores)',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E5 — Como usar o equipamento do SPQ',
      'J2 — Risco de escorregar, tropeçar e cair',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Isolar a área inferior, fixar escada de fibra e montar ponto de ancoragem com linha de vida antes de subir.',
        perigos:
          'Queda de altura acima de 1,80 m, queda de materiais e escorregões na cobertura.',
        controles: {
          substituicao: 'Usar escada de fibra de vidro em vez de escada metálica.',
          engenharia:
            'Isolar área inferior com cones e fita zebrada; amarrar escada no topo e na base.',
          administrativo:
            'Equipe treinada e autorizada; plano de resgate pronto; parar imediatamente com chuva ou vento.',
          epi: 'Cinto paraquedista, talabarte em Y, capacete com jugular e calçado antiderrapante.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Desligar disjuntor CA exclusivo dos microinversores, bloquear com cadeado LOTO e validar corte.',
        perigos:
          'Choque elétrico em corrente alternada no cabo tronco do telhado e religamento involuntário.',
        controles: {
          engenharia: 'Travamento mecânico do disjuntor CA com cadeado individual (LOTO).',
          administrativo:
            'Etiquetar quadro elétrico e confirmar ausência de tensão com multímetro CAT III 600V.',
          epi: 'Luvas isolantes e óculos de segurança.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 3,
        etapaServico:
          'Fixar microinversor no trilho (folga de 2 cm), aterrar chassi, prender cabos e instalar End Cap.',
        perigos:
          'Quebra de telhas, curto-circuito por infiltração em conector aberto e superaquecimento.',
        controles: {
          engenharia:
            'Tábuas de caminhamento travadas; instalar tampa estanque (End Cap) no fim do cabo tronco CA.',
          administrativo:
            'Aterrar chassi do microinversor no trilho; fixar cabos com abraçadeiras UV sem tocar na telha.',
          epi: 'SPQ ancorado na linha de vida, luvas mecânicas e calçado fechado.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 4,
        etapaServico:
          'Lavar módulos frios, religar disjuntor CA, confirmar comunicação na DTU/ECU e recolher equipamentos.',
        perigos:
          'Dano aos módulos por jato forte, choque elétrico e tropeços na desmobilização.',
        controles: {
          administrativo:
            'Limpeza apenas com módulos frios e escova macia; conferir comunicação de todos os microinversores na DTU.',
          epi: 'Luvas, óculos e calçado antiderrapante até concluir a descida.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Chuva, telhado úmido, vento forte ou ameaça de descargas atmosféricas.',
      'Falta de tampa de vedação (End Cap) no cabo tronco CA ou ausência de aterramento.',
      'SPQ desconectado ou falta de responsável no acompanhamento.',
    ],
  },
};

export const CATALOGO_COMPLETO_ALTO_RISCO: TemplateAtividadeAltoRisco[] = [
  {
    id: 'TELHADO_GERAL',
    categoria: 'Predial — Telhado e Estrutura',
    formulario: 'DC-85',
    servico: 'Inspeção e Manutenção de Telhas e Estrutura do Telhado',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E3 — Montar e trabalhar em andaimes',
      'E5 — Como usar o equipamento do SPQ',
      'J2 — Risco de escorregar, tropeçar e cair',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Isolar área inferior, posicionar escada/andaime e montar ponto de ancoragem com linha de vida.',
        perigos:
          'Queda de altura acima de 1,80 m, tombamento de escada e queda de objetos sobre pedestres.',
        controles: {
          engenharia:
            'Isolar área inferior; guarda-corpo e rodapé no andaime; tampar aberturas maiores que 5 x 5 cm.',
          administrativo:
            'Somente maiores de 18 anos treinados e autorizados; plano de resgate pronto (< 10 min); nunca sozinho.',
          epi: 'Cinto paraquedista, talabarte em Y, trava-queda, capacete com jugular e calçado antiderrapante.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Caminhar sobre pranchas travadas para revisar telhas, estrutura metálica/madeira, lajes e linha de vida.',
        perigos:
          'Ruptura de telhas de fibrocimento, poeira/fezes contaminadas, mofo e exaustão pelo calor.',
        controles: {
          engenharia:
            'Plataforma de tábuas travadas sobre a estrutura; proteger claraboias; ventilar entreforro.',
          administrativo:
            'Não pisar direto nas telhas; limpeza úmida (nunca varrer a seco); ferramentas a 60 cm da beirada; hidratar a cada 20 min.',
          epi: 'Respirador PFF2 (se houver poeira/mofo), luvas, óculos de ampla visão e SPQ ancorado.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 3,
        etapaServico:
          'Aplicar vedação/pintura protetora, recolher materiais, descer de frente e encerrar isolamento.',
        perigos:
          'Inalação de vapores químicos, contato com pele/olhos e queda ao descer a escada.',
        controles: {
          substituicao:
            'Priorizar selante ou tinta menos tóxica conforme Ficha de Dados de Segurança (FDS).',
          administrativo:
            'Manter FDS no local e explicada; guardar panos com solvente em lata metálica fechada; descer com 3 pontos de contato.',
          epi: 'Luvas nitrílicas/borracha conforme FDS, óculos e calçado fechado até o término.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Chuva, telhado molhado ou escorregadio, vento forte ou raios.',
      'Falta de proteção contra queda montada ou ausência de plano de resgate.',
      'Produto químico sem FDS disponível no local.',
    ],
  },
  {
    id: 'CALHAS_BEIRAIS',
    categoria: 'Predial — Calhas e Beirais',
    formulario: 'DC-85',
    servico: 'Limpeza, Vedação e Reparo de Calhas e Beirais',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E3 — Montar e trabalhar em andaimes',
      'E5 — Como usar o equipamento do SPQ',
      'J2 — Risco de escorregar, tropeçar e cair',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Isolar área inferior (raio 3 m), posicionar andaime nivelado ou escada de fibra amarrada.',
        perigos:
          'Queda de altura, deslizamento da escada e contato com rede elétrica próxima ao beiral.',
        controles: {
          substituicao: 'Usar escada de fibra de vidro (nunca metálica) perto de fiação.',
          engenharia:
            'Isolamento com cones e fita; escada passando 0,90 m do apoio, amarrada no topo e na base.',
          administrativo:
            'Ajudante segurando a base da escada; nunca usar os 2 últimos degraus; verificar distância da rede elétrica.',
          epi: 'Capacete com jugular, cinto paraquedista, talabarte duplo e calçado fechado.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Ancorar SPQ, remover folhas/detritos em baldes, desobstruir condutores e aplicar selante.',
        perigos:
          'Queda na borda do telhado, cortes em chapas metálicas da calha e inalação de solventes.',
        controles: {
          administrativo:
            'Não jogar detritos do alto; manter FDS do selante à mão; não apoiar peso diretamente na calha.',
          epi: 'Luvas resistentes a corte/químicos, óculos de proteção e SPQ conectado.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Chuva, vento forte, raios ou beiral molhado.',
      'Proximidade com rede elétrica da concessionária sem proteção/desligamento.',
      'Falta de ponto de ancoragem seguro para o SPQ.',
    ],
  },
  {
    id: 'CAIXA_DAGUA',
    categoria: "Sistemas Mecânicos — Caixa d'Água",
    formulario: 'DC-85',
    servico: "Limpeza, Inspeção e Sanitização de Caixa d'Água / Reservatório",
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'G4 — Segurança ao trabalhar em espaços confinados',
      'D4 — Riscos no manuseio de produtos químicos',
      'D2 — Como usar e cuidar de máscaras',
      'E1 — Como usar escadas com segurança',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Fechar registros, desligar bomba elétrica (LOTO), esvaziar reservatório e abrir tampas para ventilação.',
        perigos:
          'Acionamento acidental da bomba, afogamento, choque elétrico e acúmulo de gases/falta de oxigênio.',
        controles: {
          engenharia:
            'Bloqueio com cadeado no disjuntor da bomba; ventilação natural ou forçada antes da entrada; sinalizar entrada.',
          administrativo:
            'Plano de entrada e de resgate prontos antes de acessar; definir vigia externo permanente.',
          epi: 'Capacete, óculos, luvas e calçado antiderrapante.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Entrar no reservatório com vigia externo, escovar paredes e aplicar solução sanitizante.',
        perigos:
          'Asfixia/intoxicação por vapores químicos, escorregão no fundo úmido e resgate difícil.',
        controles: {
          administrativo:
            'Vigia do lado de fora o tempo todo (nunca entra para resgatar sem equipamento); sair nas pausas; FDS à mão.',
          epi: 'Respirador com filtro químico adequado à FDS, luvas de borracha cano longo, óculos ampla visão e bota de PVC.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 3,
        etapaServico:
          'Enxaguar, descartar água de lavagem, fechar tampas com vedação, religar bomba e recolher materiais.',
        perigos:
          'Contaminação da água por tampa mal vedada e queda ao descer do reservatório.',
        controles: {
          administrativo:
            'Conferir vedação da tampa contra insetos; retirar cadeado LOTO somente após saída completa da equipe.',
          epi: 'Luvas e calçado fechado até concluir a descida.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Ausência do vigia externo na entrada do reservatório ou falta de plano de resgate.',
      'Cheiro forte de produto químico sem ventilação ou sem respirador adequado.',
      'Mal-estar, tontura ou calor excessivo dentro do reservatório.',
    ],
  },
  {
    id: 'FORRO',
    categoria: 'Predial — Forro e Entreforro',
    formulario: 'DC-85',
    servico: 'Inspeção e Manutenção em Forro e Entreforro',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'D2 — Como usar e cuidar de máscaras',
      'G4 — Segurança ao trabalhar em espaços confinados',
      'J1 — Limpeza e organização do local de trabalho',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Isolar o salão abaixo da área de serviço e desligar circuitos elétricos do entreforro (LOTO).',
        perigos:
          'Queda de placas/ferramentas sobre pessoas abaixo e contato com fiação energizada no escuro.',
        controles: {
          engenharia:
            'Isolar área inferior com fita zebrada; iluminar entreforro com refletor LED portátil.',
          administrativo:
            'Desligar e bloquear disjuntores de iluminação do forro; manter vigia na parte inferior.',
          epi: 'Capacete com jugular, óculos de proteção e calçado fechado.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Acessar entreforro sobre tábuas apoiadas nas vigas, revisar tirantes e limpar com pano úmido.',
        perigos:
          'Queda através das placas frágeis do forro, inalação de poeira/mofo, animais peçonhentos e calor.',
        controles: {
          engenharia:
            'Colocar pranchas de madeira apoiadas exclusivamente sobre as vigas estruturais.',
          administrativo:
            'Nunca pisar nas placas de gesso/PVC; limpeza úmida (nunca varrer a seco); pausas regulares para hidratação.',
          epi: 'Respirador PFF2, óculos de ampla visão, luvas e roupa de manga comprida.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Presença de enxames, animais peçonhentos ou fezes contaminadas sem controle especializado.',
      'Fiação desencapada/energizada no trajeto ou falta de vigia no salão.',
      'Calor excessivo sem ventilação ou sinais de mal-estar.',
    ],
  },
  {
    id: 'INSTALACOES_ELETRICAS',
    categoria: 'Sistemas Elétricos — Quadros e Circuitos',
    formulario: 'DC-85',
    servico: 'Manutenção em Quadros Elétricos e Circuitos',
    esbocosDC80: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'J1 — Limpeza e organização do local de trabalho',
    ],
    etapas: [
      {
        numero: 1,
        etapaServico:
          'Desligar disjuntor geral, aplicar cadeado e etiqueta LOTO e testar ausência de tensão.',
        perigos: 'Choque elétrico, arco voltaico e religamento acidental por terceiros.',
        controles: {
          engenharia: 'Bloqueio mecânico individual com cadeado no disjuntor (LOTO).',
          administrativo:
            'Somente voluntário habilitado e autorizado pelo TM/LDC; testar ausência de tensão com multímetro CAT III/IV.',
          epi: 'Luvas isolantes, óculos de segurança e calçado isolante sem partes metálicas.',
        },
        responsavel: 'DEFINIR NOME',
      },
      {
        numero: 2,
        etapaServico:
          'Reapertar bornes, substituir disjuntores/DPS, fechar proteções internas e religar circuito.',
        perigos:
          'Curto-circuito por ferramenta não isolada, queda de escada e barramento exposto.',
        controles: {
          substituicao:
            'Usar exclusivamente escada de fibra de vidro e ferramentas isoladas para 1000V.',
          administrativo:
            'Recolocar todas as barreiras de proteção internas do quadro antes de retirar o cadeado LOTO.',
          epi: 'Óculos de proteção, luvas isolantes e calçado fechado.',
        },
        responsavel: 'DEFINIR NOME',
      },
    ],
    criteriosParada: [
      'Voluntário sem habilitação ou autorização registrada pelo TM/LDC.',
      'Impossibilidade de realizar bloqueio físico (LOTO) ou falta de multímetro testado.',
      'Umidade, infiltração no quadro elétrico ou tempestade com raios.',
    ],
  },
];
