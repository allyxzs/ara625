// Dados fictícios da demo — os mesmos de exemplo/downloads-demo.json.
// Offline e determinístico: nenhum arquivo real é lido ou movido.
import { planejar, type ArquivoEntrada, type Plano, type Regra } from "./organizador.ts";

export const AGORA_DEMO = "2026-12-15T12:00:00Z";

export const ARQUIVOS_DEMO: ArquivoEntrada[] = [
  { nome: "relatorio-dezembro.pdf", tamanho: 204800, modificado: "2026-12-10T09:00:00Z" },
  { nome: "contrato-aluguel.pdf", tamanho: 153600, modificado: "2026-11-02T09:00:00Z" },
  { nome: "orcamento-2026.xlsx", tamanho: 51200, modificado: "2026-12-01T09:00:00Z" },
  { nome: "planilha-notas.csv", tamanho: 8192, modificado: "2026-12-05T09:00:00Z" },
  { nome: "foto-praia.jpg", tamanho: 3145728, modificado: "2026-12-12T09:00:00Z" },
  { nome: "captura-tela.png", tamanho: 524288, modificado: "2026-12-13T09:00:00Z" },
  { nome: "instalador-editor.dmg", tamanho: 104857600, modificado: "2026-10-20T09:00:00Z" },
  { nome: "backup-fotos.zip", tamanho: 20971520, modificado: "2026-09-15T09:00:00Z" },
  { nome: "musica-ensaio.mp3", tamanho: 6291456, modificado: "2026-12-08T09:00:00Z" },
  { nome: "video-aula.mp4", tamanho: 73400320, modificado: "2026-12-09T09:00:00Z" },
  { nome: "orcamento-viagem.pdf", tamanho: 102400, modificado: "2026-12-03T09:00:00Z" },
  { nome: "copia/relatorio-dezembro.pdf", tamanho: 204800, modificado: "2026-12-10T10:00:00Z" },
  { nome: "arquivo-misterioso.xyz", tamanho: 1234, modificado: "2026-12-14T09:00:00Z" },
  { nome: "nota-antiga.txt", tamanho: 2048, modificado: "2025-01-10T09:00:00Z" },
];

export const REGRAS_DEMO: Regra[] = [
  { nome: "Financeiro", nomeContem: "orcamento", destino: "Financeiro/{ano}", prioridade: 30 },
  { nome: "Arquivo morto", idadeDiasMin: 365, destino: "Arquivo morto/{ano}", prioridade: 20 },
  { nome: "Documentos por ano", extensoes: ["pdf", "txt", "md", "docx"], destino: "Documentos/{ano}", prioridade: 10 },
  { nome: "Planilhas", extensoes: ["xlsx", "csv", "ods"], destino: "Planilhas/{ano}", prioridade: 10 },
  { nome: "Mídia", extensoes: ["jpg", "png", "mp3", "mp4"], destino: "{categoria}/{ano}", prioridade: 10 },
  { nome: "Pacotes e instaladores", extensoes: ["dmg", "exe", "zip"], destino: "Instaladores", prioridade: 10 },
  { nome: "E-books", extensoes: ["epub"], destino: "Livros", prioridade: 10 },
];

export function planoDemo(): Plano {
  return planejar(ARQUIVOS_DEMO, REGRAS_DEMO, AGORA_DEMO);
}

export function formatarBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const unidades = ["KiB", "MiB", "GiB"];
  let valor = bytes / 1024;
  let i = 0;
  while (valor >= 1024 && i < unidades.length - 1) {
    valor /= 1024;
    i += 1;
  }
  return `${valor.toFixed(1).replace(".", ",")} ${unidades[i]}`;
}

export function imprimirPlano(plano: Plano): string {
  const linhas: string[] = [];
  linhas.push(`Arquivos: ${plano.totalArquivos} (${formatarBytes(plano.totalBytes)} no total)`);
  linhas.push(`Sem regra: ${plano.semRegra} · Conflitos de destino: ${plano.conflitos}`);
  if (plano.regrasSemUso.length) {
    linhas.push(`Regras sem uso: ${plano.regrasSemUso.join(", ")}`);
  }
  linhas.push("", "Prateleiras:");
  for (const p of plano.prateleiras) {
    linhas.push(`  ${p.nome.padEnd(18)} ${p.quantidade} arquivo(s), ${formatarBytes(p.bytes)}`);
  }
  linhas.push("", "Plano (nada é movido sem --aplicar):");
  for (const item of plano.itens) {
    const regra = item.regra ?? "sem regra";
    const conflito = item.conflito ? " [conflito: renomeado]" : "";
    linhas.push(`  ${item.nome} → ${item.destino}  (${regra})${conflito}`);
  }
  return linhas.join("\n");
}

export function rodarDemo(): string {
  return [
    "ARA 625 · Organizador Pro — demo offline (pasta de downloads fictícia)",
    "Simulação local: nenhum arquivo real é lido ou movido.",
    "",
    imprimirPlano(planoDemo()),
  ].join("\n");
}
