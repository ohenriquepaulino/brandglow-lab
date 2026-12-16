// Briefing de marca (/briefing/:slug): perguntas, tipos e leitura das respostas.
// Usado no formulário, no portal de clientes, no PDF e na validação do servidor.

export type Imagem = { caminho: string; nome: string };
export type Valor = string | string[] | Record<string, number> | Imagem[];
export type Respostas = Record<string, Valor>;

export type Dados = {
  nome?: string;
  empresa?: string;
  whatsapp?: string;
  email?: string;
  instagram?: string;
};

export const CAMPOS_DADOS: {
  id: keyof Dados;
  rotulo: string;
  placeholder: string;
  tipo: string;
}[] = [
  { id: "nome", rotulo: "Seu nome", placeholder: "Nome e sobrenome", tipo: "text" },
  { id: "empresa", rotulo: "Empresa", placeholder: "Nome da empresa", tipo: "text" },
  { id: "whatsapp", rotulo: "WhatsApp", placeholder: "(11) 98888-7777", tipo: "tel" },
  { id: "email", rotulo: "E-mail", placeholder: "voce@empresa.com.br", tipo: "email" },
  { id: "instagram", rotulo: "Instagram", placeholder: "@suaempresa", tipo: "text" },
];

export const BLOCOS = [
  "A história",
  "O negócio",
  "O mercado",
  "O cliente",
  "A personalidade",
  "O visual",
  "Para fechar",
] as const;

export type Eixo = { id: string; esq: string; dir: string };

export type Pergunta = {
  /** Chave no banco. Não mudar depois de publicado. */
  id: string;
  bloco: number;
  titulo: string;
  apoio?: string;
  placeholder?: string;
  tipo: "texto" | "linha" | "duplo" | "opcao" | "multi" | "eixos" | "tracos";
  /** Duas respostas na mesma tela: chaves `${id}_a` e `${id}_b`. */
  campos?: [CampoDuplo, CampoDuplo];
  opcoes?: readonly string[];
  /** Campo "outro" na múltipla escolha: chave `${id}_outro`. */
  outro?: string;
  /** Limite de características marcadas. */
  max?: number;
  /** Depois de marcar, escolher as 3 principais: chave `${id}_top`. */
  top3?: boolean;
  audio?: boolean;
  /** Aceita imagens: chave `${id}_img`. */
  imagens?: string;
};

type CampoDuplo = { rotulo: string; placeholder: string; linha?: boolean };

export const TRACOS = [
  "Séria",
  "Extrovertida",
  "Alegre",
  "Brincalhona",
  "Conservadora",
  "Moderna",
  "Nerd",
  "Elegante",
  "Discreta",
  "Delicada",
  "Sensível",
  "Madura",
  "Aventureira",
  "Rebelde",
  "Tradicional",
  "Calma",
  "Líder",
  "Energética",
  "Sábia",
  "Acessível",
  "Exclusiva",
  "Criativa",
  "Científica",
  "Ousada",
  "Arrojada",
  "Sóbria",
  "Formal",
  "Futurista",
  "Racional",
  "Determinada",
  "Mente aberta",
  "Divertida",
  "Irreverente",
  "Confiável",
  "Diferente",
  "Curiosa",
  "Persistente",
  "Respeitadora",
  "Analítica",
  "Técnica",
  "Artística",
  "Reservada",
  "Modesta",
  "Esperta",
  "Atual",
  "Estável",
  "Sutil",
  "Casual",
  "Refinada",
  "Promissora",
  "Enigmática",
  "Nostálgica",
  "Disciplinada",
  "Profissional",
  "Sonhadora",
  "Multifacetada",
  "Intuitiva",
  "Emocional",
  "Tranquila",
  "Relaxada",
  "Livre",
  "Agressiva",
  "Simples",
  "Radical",
  "Atrevida",
  "Industrial",
  "Romântica",
] as const;

export const EIXOS: Eixo[] = [
  { id: "humor", esq: "Descontraída", dir: "Séria" },
  { id: "formalidade", esq: "Informal", dir: "Formal" },
  { id: "acesso", esq: "Popular", dir: "Exclusiva" },
  { id: "energia", esq: "Agitada", dir: "Tranquila" },
  { id: "postura", esq: "Ousada", dir: "Discreta" },
  { id: "razao", esq: "Emocional", dir: "Racional" },
];
export const POSICOES = 5;

export const PERGUNTAS: Pergunta[] = [
  // 1. A história
  {
    id: "comeco",
    bloco: 0,
    tipo: "texto",
    audio: true,
    titulo: "Como esse negócio começou?",
    apoio:
      "O que aconteceu, na sua vida ou no mercado, que fez você dar esse passo? Se tiver uma história pessoal por trás, queremos ouvir.",
    placeholder: "Pode ser uma história longa. Não precisa resumir.",
  },
  {
    id: "porque_continua",
    bloco: 0,
    tipo: "texto",
    titulo: "Por que você ainda está nesse negócio?",
    apoio:
      "O motivo de hoje, não o do começo. O que faz você continuar, principalmente quando fica difícil?",
  },
  {
    id: "falta",
    bloco: 0,
    tipo: "texto",
    titulo: "Se esse negócio desaparecesse, o que faria falta, e para quem?",
    apoio: "Pense nos seus melhores clientes. Que problema voltaria a existir na vida deles?",
  },
  {
    id: "nome",
    bloco: 0,
    tipo: "duplo",
    titulo: "Qual é o nome da empresa, e de onde ele veio?",
    campos: [
      { rotulo: "Nome", placeholder: "Nome da empresa", linha: true },
      { rotulo: "De onde veio", placeholder: "A origem ou o significado do nome" },
    ],
  },
  {
    id: "logotipo",
    bloco: 0,
    tipo: "linha",
    titulo: "Como você quer que o nome apareça no logotipo?",
    apoio:
      "Escreva exatamente como deve ficar. Se tiver uma frase curta que acompanha a marca, coloque aqui também.",
  },
  // 2. O negócio
  {
    id: "faz",
    bloco: 1,
    tipo: "texto",
    titulo: "O que a empresa faz, na prática?",
    apoio:
      "Quais são os produtos ou serviços? Se tiver mais de uma frente, diga qual é a principal.",
  },
  {
    id: "processo",
    bloco: 1,
    tipo: "texto",
    audio: true,
    titulo: "Como funciona o trabalho com um cliente, do começo ao fim?",
    apoio: "Como ele chega, como é o primeiro contato, o que acontece durante e como termina.",
  },
  {
    id: "melhor",
    bloco: 1,
    tipo: "texto",
    titulo: "O que você faz melhor que os outros, e o que os clientes dizem quando te escolhem?",
    apoio: "Se a resposta for atendimento ou qualidade, conte uma situação em que isso apareceu.",
  },
  {
    id: "lucro",
    bloco: 1,
    tipo: "texto",
    titulo: "Qual serviço dá mais lucro, e qual você quer vender mais?",
    apoio: "Podem ser serviços diferentes. Se forem, conte por quê.",
  },
  {
    id: "desafios",
    bloco: 1,
    tipo: "texto",
    titulo: "O que ainda não funciona bem, e quais são os maiores desafios hoje?",
    apoio: "Vale falar do mercado, da comunicação e do que trava por dentro.",
  },
  {
    id: "preco",
    bloco: 1,
    tipo: "duplo",
    titulo: "Quanto você cobra, e como se posiciona em relação ao mercado?",
    campos: [
      { rotulo: "Faixa de preço", placeholder: "Pode ser aproximado, por serviço" },
      {
        rotulo: "Em relação ao mercado",
        placeholder: "Mais caro, mais barato ou no meio? Os clientes questionam o preço?",
      },
    ],
  },
  {
    id: "futuro",
    bloco: 1,
    tipo: "texto",
    titulo: "Onde você quer estar daqui a 3 anos? Pensa em mudar ou expandir?",
    apoio:
      "Tamanho, tipo de cliente, novos serviços, novas cidades. Não precisa ser um plano formal.",
  },
  // 3. O mercado
  {
    id: "concorrentes",
    bloco: 2,
    tipo: "texto",
    titulo: "Quem são seus concorrentes?",
    apoio:
      "Os que você acompanha e os que seus clientes comparam com você. Coloque o nome e, se puder, o site ou o Instagram.",
  },
  {
    id: "concorrentes_avaliacao",
    bloco: 2,
    tipo: "duplo",
    titulo: "O que eles fazem bem, e onde falham?",
    campos: [
      { rotulo: "O que fazem bem", placeholder: "O que você respeita neles" },
      { rotulo: "Onde falham", placeholder: "O que eles deixam de entregar" },
    ],
  },
  {
    id: "percepcao",
    bloco: 2,
    tipo: "duplo",
    titulo: "Como sua empresa é vista hoje, e como você gostaria que fosse?",
    campos: [
      { rotulo: "Hoje", placeholder: "O que as pessoas falam quando te indicam" },
      { rotulo: "Como gostaria", placeholder: "O que você quer que passem a falar" },
    ],
  },
  // 4. O cliente
  {
    id: "cliente_ideal",
    bloco: 3,
    tipo: "texto",
    audio: true,
    titulo: "Descreva o cliente que você mais gosta de atender.",
    apoio:
      "Pense em alguém real que você já atendeu. Como é essa pessoa? O que ela valoriza? O que tornou a relação boa?",
  },
  {
    id: "cliente_problema",
    bloco: 3,
    tipo: "texto",
    titulo: "O que esse cliente está tentando resolver quando te contrata?",
    apoio:
      "Além do problema prático, o que está em jogo para ele? O que ele teme que aconteça se não resolver?",
  },
  {
    id: "cliente_depois",
    bloco: 3,
    tipo: "texto",
    titulo: "O que muda na vida dele depois de trabalhar com você?",
    apoio: "O resultado prático e o que ele sente. Como ele contaria isso para um amigo?",
  },
  {
    id: "cliente_duvidas",
    bloco: 3,
    tipo: "texto",
    titulo: "Quais dúvidas ele tem antes de fechar?",
    apoio: "As perguntas que sempre aparecem, e as que você sente que existem mas ninguém fala.",
  },
  {
    id: "cliente_ruim",
    bloco: 3,
    tipo: "texto",
    audio: true,
    titulo: "Conte um atendimento que deu errado ou te desgastou.",
    apoio: "O que aconteceu, e o que você aprendeu com isso? Não precisa citar nomes.",
  },
  {
    id: "cliente_nao",
    bloco: 3,
    tipo: "texto",
    titulo: "Quem você não quer como cliente?",
    apoio: "Comportamentos, expectativas, jeito de pensar.",
  },
  {
    id: "idade",
    bloco: 3,
    tipo: "opcao",
    titulo: "Qual a faixa etária principal do seu público?",
    opcoes: [
      "18 a 24 anos",
      "25 a 34 anos",
      "35 a 44 anos",
      "45 a 54 anos",
      "55 anos ou mais",
      "Várias faixas",
    ],
  },
  {
    id: "genero",
    bloco: 3,
    tipo: "opcao",
    titulo: "Qual o perfil de gênero do seu público?",
    opcoes: ["Mais feminino", "Mais masculino", "Equilibrado", "Não se aplica"],
  },
  {
    id: "canais",
    bloco: 3,
    tipo: "texto",
    titulo: "Como seus clientes chegam até você hoje?",
    apoio:
      "Indicação, redes sociais, Google, eventos? Qual funciona melhor, e qual você ainda não aproveita?",
  },
  // 5. A personalidade
  {
    id: "pessoa",
    bloco: 4,
    tipo: "texto",
    titulo: "Se a sua empresa fosse uma pessoa, como ela seria?",
    apoio: "Como ela fala, se veste e age numa reunião importante? O que ela jamais diria?",
  },
  {
    id: "eixos",
    bloco: 4,
    tipo: "eixos",
    titulo: "Onde a empresa está em cada uma destas linhas?",
    apoio: "Marque como ela é hoje, não como você gostaria que fosse.",
  },
  {
    id: "tracos",
    bloco: 4,
    tipo: "tracos",
    max: 8,
    top3: true,
    titulo: "Quais destas características ela tem?",
    apoio: "Escolha até 8. Depois, marque as 3 principais.",
  },
  {
    id: "tracos_nao",
    bloco: 4,
    tipo: "tracos",
    max: 5,
    titulo: "E quais ela não tem, e não quer ter?",
    apoio: "Escolha até 5.",
  },
  {
    id: "expressoes",
    bloco: 4,
    tipo: "texto",
    titulo: "Tem alguma expressão, frase ou jeito de falar que é só seu?",
    apoio:
      "Palavras do dia a dia, formas de explicar, frases que seus clientes já repetiram de volta.",
  },
  {
    id: "defende",
    bloco: 4,
    tipo: "texto",
    titulo: "O que a empresa defende, mesmo que isso afaste alguém?",
    apoio: "Aquilo de que você não abre mão, mesmo sob pressão.",
  },
  {
    id: "incomoda",
    bloco: 4,
    tipo: "texto",
    titulo: "O que te incomoda no mercado em que você atua?",
    apoio: "Práticas ruins que todo mundo aceita e você não aceitaria.",
  },
  // 6. O visual
  {
    id: "visual",
    bloco: 5,
    tipo: "tracos",
    max: 8,
    top3: true,
    titulo: "Pensando só no visual, o que a marca precisa transmitir à primeira vista?",
    apoio: "Escolha até 8. Depois, marque as 3 principais.",
  },
  {
    id: "onde",
    bloco: 5,
    tipo: "multi",
    outro: "Outros lugares",
    titulo: "Onde a marca vai aparecer?",
    apoio: "Marque tudo que se aplica.",
    opcoes: [
      "Instagram, TikTok e Reels",
      "LinkedIn",
      "Site",
      "Apresentações comerciais",
      "Cartão de visita",
      "Contratos e papel timbrado",
      "Escritório, loja ou clínica",
      "Uniforme",
      "Embalagem",
      "Fachada e placas",
      "Brindes",
      "WhatsApp",
      "E-mail",
      "Podcast ou YouTube",
    ],
  },
  {
    id: "admira",
    bloco: 5,
    tipo: "duplo",
    imagens: "Se quiser, envie imagens de referência",
    titulo: "Tem alguma marca com um visual que você admira?",
    apoio: "Pode ser de qualquer setor.",
    campos: [
      { rotulo: "Quais marcas", placeholder: "Nomes, sites ou perfis" },
      {
        rotulo: "O que te atrai nelas",
        placeholder: "O que elas passam que você também quer passar",
      },
    ],
  },
  {
    id: "nao_parecer",
    bloco: 5,
    tipo: "texto",
    imagens: "Se quiser, envie imagens de exemplo",
    titulo: "Com qual marca você não quer parecer?",
    apoio:
      "Estilos ou elementos que não combinam com o que você quer construir. Pode incluir concorrentes.",
  },
  {
    id: "cores",
    bloco: 5,
    tipo: "texto",
    titulo: "Que cores representam bem a empresa, e quais não servem?",
    apoio: "Se já existe uma cor em uso, diga se ela fica ou se podemos mudar.",
  },
  {
    id: "simbolo",
    bloco: 5,
    tipo: "texto",
    titulo: "Você imagina algum símbolo para a marca, ou prefere deixar em aberto?",
    apoio: "Se tiver alguma ideia ou restrição, conte aqui.",
  },
  {
    id: "espaco",
    bloco: 5,
    tipo: "texto",
    imagens: "Se tiver fotos do espaço, envie aqui",
    titulo: "Se já existe um espaço físico, como ele é?",
    apoio: "Se não existe, pode pular.",
  },
  // 7. Para fechar
  {
    id: "sucesso",
    bloco: 6,
    tipo: "texto",
    titulo: "O que precisa acontecer para este projeto ter valido a pena?",
    apoio: "Pense daqui a um ano, olhando para trás.",
  },
  {
    id: "livre",
    bloco: 6,
    tipo: "texto",
    audio: true,
    titulo: "O que você ainda não disse, e sente que é importante?",
    apoio: "Qualquer coisa que não coube nas perguntas anteriores.",
    placeholder: "Fique à vontade.",
  },
];

/** Chaves aceitas no banco, com o formato de cada uma. */
export const CHAVES: Record<string, "texto" | "lista" | "eixos" | "imagens"> = (() => {
  const c: Record<string, "texto" | "lista" | "eixos" | "imagens"> = {};
  for (const p of PERGUNTAS) {
    if (p.tipo === "duplo") {
      c[`${p.id}_a`] = "texto";
      c[`${p.id}_b`] = "texto";
    } else if (p.tipo === "multi" || p.tipo === "tracos") c[p.id] = "lista";
    else if (p.tipo === "eixos") c[p.id] = "eixos";
    else c[p.id] = "texto";
    if (p.outro) c[`${p.id}_outro`] = "texto";
    if (p.top3) c[`${p.id}_top`] = "lista";
    if (p.imagens) c[`${p.id}_img`] = "imagens";
  }
  return c;
})();

export const txt = (r: Respostas, k: string) => (typeof r[k] === "string" ? (r[k] as string) : "");
export const lista = (r: Respostas, k: string) =>
  Array.isArray(r[k]) ? (r[k] as unknown[]).filter((x): x is string => typeof x === "string") : [];
export const imagens = (r: Respostas, k: string) =>
  Array.isArray(r[k])
    ? (r[k] as unknown[]).filter((x): x is Imagem => !!x && typeof x === "object" && "caminho" in x)
    : [];
export const eixos = (r: Respostas, k: string): Record<string, number> => {
  const v = r[k];
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, number>) : {};
};

export type Parte = { rotulo?: string; texto: string };

/** A resposta em texto, para a revisão, o portal e o PDF. Vazia = não respondida. */
export function lerResposta(p: Pergunta, r: Respostas): Parte[] {
  const partes: Parte[] = [];
  const por = (texto: string, rotulo?: string) => {
    if (texto.trim()) partes.push({ rotulo, texto: texto.trim() });
  };
  if (p.tipo === "duplo") {
    por(txt(r, `${p.id}_a`), p.campos![0].rotulo);
    por(txt(r, `${p.id}_b`), p.campos![1].rotulo);
  } else if (p.tipo === "multi") {
    por([...lista(r, p.id), txt(r, `${p.id}_outro`).trim()].filter(Boolean).join(", "));
  } else if (p.tipo === "tracos") {
    const top = p.top3 ? lista(r, `${p.id}_top`) : [];
    if (top.length) por(top.join(", "), "As principais");
    por(lista(r, p.id).join(", "), top.length ? "Todas" : undefined);
  } else if (p.tipo === "eixos") {
    const v = eixos(r, p.id);
    por(
      EIXOS.filter((e) => v[e.id])
        .map((e) => `${e.esq} / ${e.dir}: ${posicaoEmTexto(e, v[e.id])}`)
        .join("\n"),
    );
  } else por(txt(r, p.id));
  return partes;
}

function posicaoEmTexto(e: Eixo, n: number) {
  return (
    [
      `bem ${e.esq.toLowerCase()}`,
      `mais ${e.esq.toLowerCase()}`,
      "no meio",
      `mais ${e.dir.toLowerCase()}`,
      `bem ${e.dir.toLowerCase()}`,
    ][n - 1] ?? ""
  );
}

export function respondida(p: Pergunta, r: Respostas): boolean {
  if (lerResposta(p, r).length) return true;
  return !!p.imagens && imagens(r, `${p.id}_img`).length > 0;
}

export function briefingUrl(slug: string) {
  return `${window.location.origin}/briefing/${slug}`;
}
