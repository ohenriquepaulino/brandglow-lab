import type { ReactNode } from "react";
import "./acompanhamento.css";
import { Slide, type Chapter } from "../ProposalView";

/**
 * Slides extras de uma proposta específica do CRM, escolhidos pelo slug.
 * Entram depois do investimento e antes de "Como começamos".
 */
interface ProposalExtras {
  chapters: Chapter[];
  /** Função, para não montar os slides na carga do módulo (ProposalView importa este arquivo). */
  slides: () => ReactNode;
}

const ACOMPANHAMENTO = [
  {
    title: "Estruturação do perfil",
    text: "Organizamos o seu Instagram para mostrar quem você é logo no primeiro contato: bio, destaques, posts fixados e o seu diferencial em evidência, tudo alinhado à estratégia da marca.",
  },
  {
    title: "Linha editorial",
    text: "Definimos a linha editorial do seu perfil a partir de 4 pilares estratégicos de marca. Ela orienta todos os conteúdos dos 3 meses, com foco em fortalecer o seu nome, gerar conexão com empresários e dar visibilidade às suas empresas.",
  },
  {
    title: "Vídeos estratégicos",
    text: "2 diárias de gravação presencial para produzir 6 vídeos estratégicos. Os roteiros partem da narrativa e da estratégia definidas no projeto de marca, para que cada vídeo comunique quem você é, o que você faz e onde quer chegar. A captação e a edição ficam com a nossa equipe.",
  },
  {
    title: "Conteúdo recorrente",
    text: "3 posts por semana durante os 3 meses, seguindo a linha editorial. Eles combinam os vídeos estratégicos, artes e fotos, além de conteúdos feitos a partir dos vídeos e materiais que você enviar.",
  },
];

const PROGRAMA_ACOMPANHAMENTO: ProposalExtras = {
  chapters: [{ id: "acompanhamento", label: "Programa de Acompanhamento" }],
  slides: () => (
    <>
      <Slide id="acompanhamento" chap="acompanhamento" tone="surface" className="lbc-acp">
        <div className="lbc-acp-head">
          <div>
            <p className="lbc-kicker">
              <b>Programa de Acompanhamento</b>
            </p>
            <h2 className="lbc-d">
              Sua nova
              <br />
              marca no ar
            </h2>
          </div>
          <p className="lbc-acp-intro">
            Com a marca pronta, acompanhamos você por 3 meses para levar essa nova marca para o
            Instagram, com estratégia e constância.
          </p>
        </div>
        <ol className="lbc-acp-grid">
          {ACOMPANHAMENTO.map((it, i) => (
            <li key={it.title}>
              <small>{String(i + 1).padStart(2, "0")}</small>
              <b>{it.title}</b>
              <p>{it.text}</p>
            </li>
          ))}
        </ol>
        <div className="lbc-acp-bar">
          <div>
            <p className="lab">Início</p>
            <p className="txt">
              Após a entrega e a aprovação da marca, da narrativa e da estratégia, ao fim dos 40
              dias do projeto de marca.
            </p>
          </div>
          <div>
            <p className="lab">Duração</p>
            <p className="big">3 meses</p>
          </div>
          <div className="lbc-acp-inst">
            <p className="lab">Investimento R$ 7.500</p>
            <p className="v">
              <span>2x</span>
              <b>R$ 3.750</b>
            </p>
            <small>No ato e em 40 dias</small>
          </div>
          <div className="lbc-acp-pay">
            <div>
              <span className="lbc-acp-tag">10% OFF</span>
              <small>
                À vista, pagamento
                <br />
                único na contratação
              </small>
            </div>
            <p className="v">
              <span>R$</span>
              <b>6.750</b>
            </p>
          </div>
        </div>
      </Slide>

      <Slide chap="acompanhamento" tone="deep" className="lbc-acp-sum">
        <p className="lbc-kicker">
          <b>Investimento</b>
        </p>
        <h2 className="lbc-d">Resumo do investimento</h2>
        <div className="lbc-acp-cards">
          <SummaryCard
            title="Projeto de Marca"
            text="Estratégia de marca e identidade visual, com 8 entregas em 40 dias."
            total="8.000"
            half="4.000"
            cash="7.200"
          />
          <SummaryCard
            title="Programa de Acompanhamento"
            text="3 meses para colocar a sua marca no ar no Instagram."
            total="7.500"
            half="3.750"
            cash="6.750"
          />
        </div>
        <div className="lbc-acp-total">
          <div>
            <div>
              <p className="lab">Total R$ 15.500</p>
              <p className="sub">Em 2x, no ato e em 40 dias</p>
            </div>
            <p className="amt">
              <small>2x R$</small>7.750
            </p>
          </div>
          <div className="best">
            <div>
              <span className="lbc-acp-tag">10% OFF</span>
              <p className="lab">Total à vista</p>
            </div>
            <p className="amt">
              <small>R$</small>13.950
            </p>
          </div>
        </div>
      </Slide>
    </>
  ),
};

function SummaryCard(props: {
  title: string;
  text: string;
  total: string;
  half: string;
  cash: string;
}) {
  return (
    <div className="lbc-acp-card">
      <h3>{props.title}</h3>
      <p>{props.text}</p>
      <div className="lbc-acp-prices">
        <div>
          <p className="lab">Valor</p>
          <p className="v">
            <small>R$</small>
            {props.total}
          </p>
        </div>
        <div>
          <p className="lab">Em 2x, no ato e em 40 dias</p>
          <p className="v">
            <small>2x R$</small>
            {props.half}
          </p>
        </div>
        <div>
          <p className="lab">À vista, 10% OFF</p>
          <p className="v hl">
            <small>R$</small>
            {props.cash}
          </p>
        </div>
      </div>
    </div>
  );
}

export const PROPOSAL_EXTRAS: Record<string, ProposalExtras> = {
  "claudio-olimpio-ghv8": PROGRAMA_ACOMPANHAMENTO,
};
