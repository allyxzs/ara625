#!/usr/bin/env node
// ARA 625 · Organizador Pro — CLI local, zero dependências (Node 22+).
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { imprimirPlano, planoDemo, rodarDemo, REGRAS_DEMO } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { planejar, validarRegras, type ArquivoEntrada, type Plano, type Regra } from "./organizador.ts";
import { servir } from "./servidor.ts";

const VERSAO = "1.0.0";
const AJUDA = `ARA 625 · Organizador Pro — guarda-roupa de regras vivas
Downloads e pastas organizados por regras, sem mandar nada para a nuvem.

Uso:
  ara625 demo                              arruma a pasta fictícia da demo (offline)
  ara625 planejar <pasta> [--regras regras.json] [--aplicar]
                                           mostra o plano; só move com --aplicar
  ara625 planejar <lista.json> [--json]    planeja a partir de {arquivos, regras, agora}
  ara625 grafico [arquivo.svg]             gráfico das prateleiras da demo
  ara625 serve [--porta 6250]              interface web em http://127.0.0.1:6250
  ara625 --version | --help

Sem --regras, usa as regras da demo. Destino repetido é renomeado (" (2)"),
nunca sobrescrito. Integração externa: nenhuma — só arquivos locais que
você indicar; nenhuma credencial é pedida ou gravada.
`;

function falhar(mensagem: string): never {
  console.error(`ara625: ${mensagem}`);
  process.exit(1);
}

function listarPasta(pasta: string): ArquivoEntrada[] {
  const arquivos: ArquivoEntrada[] = [];
  const andar = (atual: string): void => {
    for (const entrada of readdirSync(atual, { withFileTypes: true })) {
      const caminho = join(atual, entrada.name);
      if (entrada.isDirectory()) andar(caminho);
      else if (entrada.isFile()) {
        const info = statSync(caminho);
        arquivos.push({
          nome: relative(pasta, caminho),
          tamanho: info.size,
          modificado: info.mtime.toISOString(),
        });
      }
    }
  };
  andar(pasta);
  return arquivos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

function aplicar(pasta: string, plano: Plano): void {
  let movidos = 0;
  let pulados = 0;
  for (const item of plano.itens) {
    const origem = join(pasta, item.nome);
    const destino = join(pasta, item.destino);
    if (origem === destino) {
      pulados += 1;
      continue;
    }
    if (existsSync(destino)) {
      console.log(`  pulado (destino já existe): ${item.destino}`);
      pulados += 1;
      continue;
    }
    mkdirSync(dirname(destino), { recursive: true });
    renameSync(origem, destino);
    console.log(`  movido ${item.nome} → ${item.destino}`);
    movidos += 1;
  }
  console.log(`Arrumação pronta: ${movidos} movido(s), ${pulados} pulado(s).`);
}

function comandoPlanejar(args: string[]): void {
  const alvo = args[0];
  if (!alvo) falhar("informe uma pasta ou lista .json");
  let regras: Regra[] = REGRAS_DEMO;
  let aplicarPlano = false;
  let saidaJSON = false;
  for (let i = 1; i < args.length; i += 1) {
    if (args[i] === "--aplicar") aplicarPlano = true;
    else if (args[i] === "--json") saidaJSON = true;
    else if (args[i] === "--regras" && args[i + 1]) {
      try {
        regras = JSON.parse(readFileSync(args[i + 1], "utf8")) as Regra[];
      } catch (e) {
        falhar(`não li as regras de ${args[i + 1]}: ${(e as Error).message}`);
      }
      i += 1;
    } else falhar(`opção desconhecida: ${args[i]}`);
  }
  const erros = validarRegras(regras);
  if (erros.length) falhar(`regras inválidas: ${erros.join("; ")}`);

  let arquivos: ArquivoEntrada[];
  let agora = new Date().toISOString();
  let pasta: string | null = null;
  if (alvo.endsWith(".json")) {
    let dados: { arquivos?: ArquivoEntrada[]; regras?: Regra[]; agora?: string };
    try {
      dados = JSON.parse(readFileSync(alvo, "utf8"));
    } catch (e) {
      falhar(`não li ${alvo}: ${(e as Error).message}`);
    }
    if (!Array.isArray(dados!.arquivos)) falhar(`${alvo}: falta a lista "arquivos"`);
    arquivos = dados!.arquivos;
    if (dados!.regras) {
      const errosLista = validarRegras(dados!.regras);
      if (errosLista.length) falhar(`regras da lista inválidas: ${errosLista.join("; ")}`);
      regras = dados!.regras;
    }
    if (dados!.agora) agora = dados!.agora;
    if (aplicarPlano) falhar("--aplicar só vale para pasta de verdade, não para lista .json");
  } else {
    if (!existsSync(alvo) || !statSync(alvo).isDirectory()) falhar(`${alvo} não é uma pasta`);
    pasta = alvo;
    arquivos = listarPasta(alvo);
  }

  const plano = planejar(arquivos, regras, agora);
  if (saidaJSON) {
    console.log(JSON.stringify(plano, null, 2));
    return;
  }
  console.log(imprimirPlano(plano));
  if (aplicarPlano && pasta) {
    console.log("");
    aplicar(pasta, plano);
  } else if (pasta) {
    console.log("\nNada foi movido. Para arrumar de verdade: ara625 planejar <pasta> --aplicar");
  }
}

const args = process.argv.slice(2);
const comando = args[0];
switch (comando) {
  case undefined:
  case "--help":
  case "-h":
  case "help":
    console.log(AJUDA);
    break;
  case "--version":
  case "-v":
  case "version":
    console.log(`ara625 ${VERSAO}`);
    break;
  case "demo":
    console.log(rodarDemo());
    break;
  case "grafico": {
    const svg = graficoSVG(planoDemo());
    if (args[1]) {
      writeFileSync(args[1], svg);
      console.log(`gráfico gravado em ${args[1]}`);
    } else {
      process.stdout.write(svg);
    }
    break;
  }
  case "planejar":
    comandoPlanejar(args.slice(1));
    break;
  case "serve": {
    let porta = 6250;
    for (let i = 1; i < args.length; i += 1) {
      if (args[i] === "--porta" && args[i + 1]) {
        porta = Number(args[i + 1]);
        i += 1;
      } else falhar(`opção desconhecida: ${args[i]}`);
    }
    servir(porta);
    break;
  }
  default:
    falhar(`comando desconhecido: ${comando} (veja --help)`);
}
