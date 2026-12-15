import { formatarBytes } from "./demo.ts";
import type { Plano } from "./organizador.ts";

const CORES = ["#7a4a2b", "#3f7d4e", "#3f6391", "#b3543f", "#6b4e8e", "#8e6b2e", "#4e7d7a", "#666666", "#9c6b8e"];

/** Gráfico das prateleiras da demo. Determinístico byte a byte. */
export function graficoSVG(plano: Plano): string {
  const maior = Math.max(1, ...plano.prateleiras.map((p) => p.quantidade));
  const linhas: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460">`,
    `<rect width="820" height="460" fill="#f6ead6"/>`,
    `<text x="40" y="52" font-family="Georgia,serif" font-size="28" fill="#43301c">ARA 625 · Arquivos por prateleira</text>`,
    `<text x="40" y="80" font-family="Georgia,serif" font-size="15" fill="#7a5c40">${plano.totalArquivos} arquivos · ${formatarBytes(plano.totalBytes)} · ${plano.semRegra} sem regra · ${plano.conflitos} conflito(s)</text>`,
  ];
  let y = 112;
  plano.prateleiras.forEach((p, i) => {
    const larguraBarra = Math.round((420 * p.quantidade) / maior);
    linhas.push(
      `<text x="40" y="${y + 19}" font-family="Georgia,serif" font-size="15" fill="#43301c">${p.nome}</text>`,
      `<rect x="210" y="${y}" width="420" height="26" fill="#e6d5b8"/>`,
      `<rect x="210" y="${y}" width="${larguraBarra}" height="26" fill="${CORES[i % CORES.length]}"/>`,
      `<text x="645" y="${y + 19}" font-family="Georgia,serif" font-size="15" fill="#43301c">${p.quantidade} · ${formatarBytes(p.bytes)}</text>`,
    );
    y += 38;
  });
  linhas.push(
    `<text x="40" y="438" font-family="Georgia,serif" font-size="13" fill="#7a5c40">Gerado pelo próprio ara625 (comando grafico), a partir da pasta fictícia da demo.</text>`,
    `</svg>`,
    ``,
  );
  return linhas.join("\n");
}
