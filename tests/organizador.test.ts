import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AGORA_DEMO, ARQUIVOS_DEMO, REGRAS_DEMO, planoDemo, rodarDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";
import { categoriaDe, extensaoDe, planejar, validarRegras } from "../src/organizador.ts";

test("demo: valores fixos do plano", () => {
  const plano = planoDemo();
  assert.equal(plano.totalArquivos, 14);
  assert.equal(plano.totalBytes, 209_919_186);
  assert.equal(plano.semRegra, 1);
  assert.equal(plano.conflitos, 1);
  assert.deepEqual(plano.regrasSemUso, ["E-books"]);
  const porNome = new Map(plano.prateleiras.map((p) => [p.nome, p.quantidade]));
  assert.equal(porNome.get("Documentos"), 3);
  assert.equal(porNome.get("Financeiro"), 2);
  assert.equal(porNome.get("Imagens"), 2);
  assert.equal(porNome.get("Instaladores"), 2);
  assert.equal(porNome.get("Sem prateleira"), 1);
  assert.equal(plano.prateleiras.length, 9);
});

test("demo: prioridade, conflito e arquivo morto", () => {
  const plano = planoDemo();
  const porArquivo = new Map(plano.itens.map((i) => [i.nome, i]));
  // "orcamento" (prioridade 30) vence a regra de PDF (10)
  assert.equal(porArquivo.get("orcamento-viagem.pdf")?.destino, "Financeiro/2026/orcamento-viagem.pdf");
  assert.equal(porArquivo.get("relatorio-dezembro.pdf")?.destino, "Documentos/2026/relatorio-dezembro.pdf");
  const copia = porArquivo.get("copia/relatorio-dezembro.pdf");
  assert.equal(copia?.conflito, true);
  assert.equal(copia?.destino, "Documentos/2026/relatorio-dezembro (2).pdf");
  assert.equal(porArquivo.get("nota-antiga.txt")?.destino, "Arquivo morto/2025/nota-antiga.txt");
  assert.equal(porArquivo.get("arquivo-misterioso.xyz")?.regra, null);
  assert.equal(porArquivo.get("foto-praia.jpg")?.destino, "Imagens/2026/foto-praia.jpg");
});

test("demo é determinística e o exemplo confere", () => {
  assert.equal(rodarDemo(), rodarDemo());
  const exemplo = JSON.parse(
    readFileSync(new URL("../exemplo/downloads-demo.json", import.meta.url), "utf8"),
  );
  assert.equal(exemplo.agora, AGORA_DEMO);
  assert.deepEqual(exemplo.arquivos, ARQUIVOS_DEMO);
  assert.deepEqual(exemplo.regras, REGRAS_DEMO);
  assert.deepEqual(planejar(exemplo.arquivos, exemplo.regras, exemplo.agora), planoDemo());
});

test("categoria e extensão", () => {
  assert.equal(extensaoDe("Foto.JPEG"), "jpeg");
  assert.equal(extensaoDe("sem-extensao"), "");
  assert.equal(extensaoDe(".oculto"), "");
  assert.equal(categoriaDe("a.pdf"), "Documentos");
  assert.equal(categoriaDe("a.dmg"), "Instaladores");
  assert.equal(categoriaDe("a.xyz"), "Outros");
});

test("condições de tamanho e idade", () => {
  const plano = planejar(
    [
      { nome: "grande.zip", tamanho: 5000, modificado: "2026-12-01T00:00:00Z" },
      { nome: "pequeno.zip", tamanho: 10, modificado: "2026-12-01T00:00:00Z" },
    ],
    [{ nome: "Grandes", extensoes: ["zip"], tamanhoMin: 1000, destino: "Grandes/{ext}" }],
    "2026-12-15T12:00:00Z",
  );
  assert.equal(plano.itens[0].destino, "Grandes/zip/grande.zip");
  assert.equal(plano.itens[1].regra, null);
});

test("validarRegras pega regra perigosa ou vazia", () => {
  assert.deepEqual(validarRegras(REGRAS_DEMO), []);
  const erros = validarRegras([
    { nome: "Fuga", extensoes: ["pdf"], destino: "../fora" },
    { nome: "Tudo", destino: "Tudo" },
    { extensoes: ["pdf"], destino: "X" },
  ]);
  assert.equal(erros.length, 3);
  assert.match(erros[0], /sair da pasta/);
  assert.match(erros[1], /sem nenhuma condição/);
});

test("gráfico determinístico com os valores da demo", () => {
  const a = graficoSVG(planoDemo());
  assert.equal(a, graficoSVG(planoDemo()));
  assert.match(a, /14 arquivos/);
  assert.match(a, /Documentos/);
  assert.match(a, /<svg/);
});
