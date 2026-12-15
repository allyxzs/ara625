import assert from "node:assert/strict";
import { test } from "node:test";
import { ARQUIVOS_DEMO, REGRAS_DEMO } from "../src/demo.ts";
import { criarServidor } from "../src/servidor.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  const porta = typeof endereco === "object" && endereco ? endereco.port : 0;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.close();
  }
}

test("health, demo e página do guarda-roupa", async () => {
  await comServidor(async (base) => {
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara625");

    const demo = await (await fetch(`${base}/api/demo`)).json();
    assert.equal(demo.totalArquivos, 14);
    assert.equal(demo.semRegra, 1);

    const pagina = await (await fetch(`${base}/`)).text();
    assert.match(pagina, /guarda-roupa/i);
    assert.match(pagina, /etiquetas vivas/i);
    assert.match(pagina, /relatorio-dezembro\.pdf/);
  });
});

test("POST /api/planejar com etiqueta nova zera o sem-regra", async () => {
  await comServidor(async (base) => {
    const regras = [
      ...REGRAS_DEMO,
      { nome: "Curiosidades", extensoes: ["xyz"], destino: "Curiosidades/{ano}", prioridade: 40 },
    ];
    const resposta = await fetch(`${base}/api/planejar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ arquivos: ARQUIVOS_DEMO, regras, agora: "2026-12-15T12:00:00Z" }),
    });
    assert.equal(resposta.status, 200);
    const plano = await resposta.json();
    assert.equal(plano.semRegra, 0);
    const misterioso = plano.itens.find((i: { nome: string }) => i.nome === "arquivo-misterioso.xyz");
    assert.equal(misterioso.destino, "Curiosidades/2026/arquivo-misterioso.xyz");
  });
});

test("POST /api/planejar recusa regra que sai da pasta", async () => {
  await comServidor(async (base) => {
    const resposta = await fetch(`${base}/api/planejar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        arquivos: ARQUIVOS_DEMO,
        regras: [{ nome: "Fuga", extensoes: ["pdf"], destino: "../fora" }],
      }),
    });
    assert.equal(resposta.status, 400);
    const corpo = await resposta.json();
    assert.match(corpo.erro, /sair da pasta/);
  });
});
