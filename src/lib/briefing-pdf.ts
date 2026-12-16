import { BLOCOS, PERGUNTAS, imagens, lerResposta, type Dados, type Respostas } from "./briefing";

// PDF das respostas, gerado no navegador (cliente no fim do briefing e portal).
// A fonte padrão do PDF cobre o português, mas não emojis: eles saem do texto.
const limpar = (s: string) =>
  s
    .replace(/[‐-‒−]/g, "-")
    .replace(/\t/g, "  ")
    .replace(/[^\n\x20-\x7E\xA0-\xFF–—‘’“”•…€]/gu, "");

export async function baixarBriefingPdf(
  dados: Dados,
  respostas: Respostas,
  enviadoEm?: string | null,
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const X = 22;
  const L = 210 - X * 2;
  const FIM = 274;
  let y = 30;

  const escrever = (
    texto: string,
    o: {
      tam: number;
      negrito?: boolean;
      cor?: number;
      linha: number;
      depois?: number;
      junto?: number;
    },
  ) => {
    const estilo = () => {
      doc.setFont("helvetica", o.negrito ? "bold" : "normal");
      doc.setFontSize(o.tam);
      doc.setTextColor(o.cor ?? 18);
    };
    estilo();
    const linhas = doc.splitTextToSize(limpar(texto), L) as string[];
    // Não deixa um título sozinho no pé da página.
    if (y + linhas.length * o.linha + (o.junto ?? 0) > FIM && o.junto) novaPagina();
    estilo();
    for (const l of linhas) {
      if (y > FIM) {
        novaPagina();
        estilo();
      }
      doc.text(l, X, y);
      y += o.linha;
    }
    y += o.depois ?? 0;
  };
  const novaPagina = () => {
    doc.addPage();
    y = 26;
  };

  escrever("Legacy BrandCo.", { tam: 10, cor: 110, linha: 5, depois: 4 });
  escrever("Briefing de marca", { tam: 24, negrito: true, linha: 10, depois: 1 });
  if (dados.empresa || dados.nome) {
    escrever(dados.empresa || dados.nome || "", { tam: 14, linha: 7, depois: 3 });
  }
  const contato = [dados.nome, dados.whatsapp, dados.email, dados.instagram].filter(Boolean);
  if (contato.length) escrever(contato.join("  |  "), { tam: 9.5, cor: 90, linha: 5 });
  escrever(
    (enviadoEm ? "Enviado em " : "Cópia de ") +
      new Date(enviadoEm ?? Date.now()).toLocaleDateString("pt-BR"),
    { tam: 9.5, cor: 90, linha: 5, depois: 4 },
  );

  BLOCOS.forEach((bloco, b) => {
    y += 5;
    if (y + 34 > FIM) novaPagina();
    doc.setDrawColor(18);
    doc.setLineWidth(0.3);
    doc.line(X, y, X + L, y);
    y += 9;
    escrever(`${b + 1}. ${bloco}`, { tam: 15, negrito: true, linha: 7, depois: 4 });
    PERGUNTAS.forEach((p, i) => {
      if (p.bloco !== b) return;
      escrever(`${i + 1}. ${p.titulo}`, {
        tam: 10.5,
        negrito: true,
        linha: 5,
        depois: 1.5,
        junto: 12,
      });
      const partes = lerResposta(p, respostas);
      const imgs = p.imagens ? imagens(respostas, `${p.id}_img`) : [];
      if (!partes.length && !imgs.length) {
        escrever("Sem resposta", { tam: 10, cor: 150, linha: 5 });
      }
      for (const parte of partes) {
        if (parte.rotulo) escrever(parte.rotulo, { tam: 9, cor: 110, linha: 4.6, junto: 6 });
        escrever(parte.texto, { tam: 10.5, cor: 45, linha: 5.2, depois: 1.5 });
      }
      if (imgs.length) {
        escrever(`Imagens enviadas: ${imgs.map((x) => x.nome).join(", ")}`, {
          tam: 9,
          cor: 110,
          linha: 4.6,
        });
      }
      y += 5;
    });
  });

  const total = doc.getNumberOfPages();
  for (let n = 1; n <= total; n++) {
    doc.setPage(n);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(140);
    doc.text(`${n} de ${total}`, X + L, 287, { align: "right" });
  }
  const base = (dados.empresa || dados.nome || "marca")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  doc.save(`briefing-${base || "marca"}.pdf`);
}
