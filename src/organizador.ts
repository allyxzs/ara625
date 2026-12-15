// ARA 625 · Organizador Pro — núcleo puro: regras vivas que classificam
// arquivos em prateleiras. Sem rede, sem dependência, determinístico.

export interface ArquivoEntrada {
  nome: string;
  tamanho: number;
  modificado: string; // ISO 8601
}

export interface Regra {
  nome: string;
  extensoes?: string[];
  nomeContem?: string;
  tamanhoMin?: number;
  tamanhoMax?: number;
  idadeDiasMin?: number;
  destino: string; // modelo: {categoria} {ano} {mes} {ext}
  prioridade?: number;
}

export interface ItemPlano {
  nome: string;
  tamanho: number;
  modificado: string;
  categoria: string;
  regra: string | null;
  destino: string;
  conflito: boolean;
}

export interface Prateleira {
  nome: string;
  quantidade: number;
  bytes: number;
}

export interface Plano {
  agora: string;
  itens: ItemPlano[];
  prateleiras: Prateleira[];
  totalArquivos: number;
  totalBytes: number;
  semRegra: number;
  conflitos: number;
  regrasSemUso: string[];
}

const CATEGORIAS: Record<string, string> = {
  pdf: "Documentos", doc: "Documentos", docx: "Documentos", txt: "Documentos",
  md: "Documentos", odt: "Documentos", rtf: "Documentos",
  csv: "Planilhas", xls: "Planilhas", xlsx: "Planilhas", ods: "Planilhas",
  png: "Imagens", jpg: "Imagens", jpeg: "Imagens", gif: "Imagens",
  webp: "Imagens", svg: "Imagens",
  zip: "Compactados", tar: "Compactados", gz: "Compactados", "7z": "Compactados", rar: "Compactados",
  mp3: "Áudio", wav: "Áudio", ogg: "Áudio", flac: "Áudio",
  mp4: "Vídeo", mov: "Vídeo", mkv: "Vídeo", webm: "Vídeo",
  exe: "Instaladores", dmg: "Instaladores", msi: "Instaladores", deb: "Instaladores", appimage: "Instaladores",
};

export function extensaoDe(nome: string): string {
  const base = nome.split("/").pop() ?? nome;
  const ponto = base.lastIndexOf(".");
  if (ponto <= 0) return "";
  return base.slice(ponto + 1).toLowerCase();
}

export function categoriaDe(nome: string): string {
  return CATEGORIAS[extensaoDe(nome)] ?? "Outros";
}

export function validarRegras(regras: unknown): string[] {
  const erros: string[] = [];
  if (!Array.isArray(regras)) return ["regras deve ser uma lista"];
  regras.forEach((r, i) => {
    const regra = r as Partial<Regra>;
    if (!regra || typeof regra !== "object") {
      erros.push(`regra ${i + 1}: não é um objeto`);
      return;
    }
    if (!regra.nome) erros.push(`regra ${i + 1}: falta "nome"`);
    if (!regra.destino) erros.push(`regra ${i + 1} (${regra.nome ?? "?"}): falta "destino"`);
    if (regra.destino && (regra.destino.includes("..") || regra.destino.startsWith("/"))) {
      erros.push(`regra ${i + 1} (${regra.nome ?? "?"}): destino não pode sair da pasta (sem ".." nem caminho absoluto)`);
    }
    if (
      !regra.extensoes?.length && !regra.nomeContem &&
      regra.tamanhoMin === undefined && regra.tamanhoMax === undefined &&
      regra.idadeDiasMin === undefined
    ) {
      erros.push(`regra ${i + 1} (${regra.nome ?? "?"}): sem nenhuma condição, pegaria tudo`);
    }
    if (
      regra.tamanhoMin !== undefined && regra.tamanhoMax !== undefined &&
      regra.tamanhoMin > regra.tamanhoMax
    ) {
      erros.push(`regra ${i + 1} (${regra.nome ?? "?"}): tamanhoMin maior que tamanhoMax`);
    }
  });
  return erros;
}

function casaRegra(arquivo: ArquivoEntrada, regra: Regra, agora: Date): boolean {
  if (regra.extensoes?.length) {
    const exts = regra.extensoes.map((e) => e.replace(/^\./, "").toLowerCase());
    if (!exts.includes(extensaoDe(arquivo.nome))) return false;
  }
  if (regra.nomeContem) {
    if (!arquivo.nome.toLowerCase().includes(regra.nomeContem.toLowerCase())) return false;
  }
  if (regra.tamanhoMin !== undefined && arquivo.tamanho < regra.tamanhoMin) return false;
  if (regra.tamanhoMax !== undefined && arquivo.tamanho > regra.tamanhoMax) return false;
  if (regra.idadeDiasMin !== undefined) {
    const idadeDias = (agora.getTime() - new Date(arquivo.modificado).getTime()) / 86_400_000;
    if (!(idadeDias >= regra.idadeDiasMin)) return false;
  }
  return true;
}

function montarDestino(arquivo: ArquivoEntrada, modelo: string): string {
  const data = new Date(arquivo.modificado);
  const ano = Number.isNaN(data.getTime()) ? "sem-data" : String(data.getUTCFullYear());
  const mes = Number.isNaN(data.getTime())
    ? "sem-data"
    : String(data.getUTCMonth() + 1).padStart(2, "0");
  const pasta = modelo
    .replaceAll("{categoria}", categoriaDe(arquivo.nome))
    .replaceAll("{ano}", ano)
    .replaceAll("{mes}", mes)
    .replaceAll("{ext}", extensaoDe(arquivo.nome) || "sem-extensao")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/|\/$/g, "");
  const base = arquivo.nome.split("/").pop() ?? arquivo.nome;
  return pasta ? `${pasta}/${base}` : base;
}

/**
 * Planeja para onde cada arquivo iria, sem mover nada.
 * Regra de maior prioridade vence; empate fica com a primeira da lista.
 * Destino repetido ganha " (2)", " (3)"… em vez de sobrescrever.
 */
export function planejar(
  arquivos: ArquivoEntrada[],
  regras: Regra[],
  agoraISO: string,
): Plano {
  const agora = new Date(agoraISO);
  const ordenadas = regras
    .map((regra, ordem) => ({ regra, ordem }))
    .sort((a, b) => (b.regra.prioridade ?? 0) - (a.regra.prioridade ?? 0) || a.ordem - b.ordem)
    .map(({ regra }) => regra);

  const usados = new Map<string, number>();
  const usadas = new Set<string>();
  const itens: ItemPlano[] = arquivos.map((arquivo) => {
    const regra = ordenadas.find((r) => casaRegra(arquivo, r, agora)) ?? null;
    let destino = regra
      ? montarDestino(arquivo, regra.destino)
      : montarDestino(arquivo, "Sem prateleira");
    let conflito = false;
    const chave = destino.toLowerCase();
    const vezes = usados.get(chave) ?? 0;
    if (vezes > 0) {
      conflito = true;
      const ponto = destino.lastIndexOf(".");
      const barra = destino.lastIndexOf("/");
      destino =
        ponto > barra
          ? `${destino.slice(0, ponto)} (${vezes + 1})${destino.slice(ponto)}`
          : `${destino} (${vezes + 1})`;
    }
    usados.set(chave, vezes + 1);
    if (regra) usadas.add(regra.nome);
    return {
      nome: arquivo.nome,
      tamanho: arquivo.tamanho,
      modificado: arquivo.modificado,
      categoria: categoriaDe(arquivo.nome),
      regra: regra?.nome ?? null,
      destino,
      conflito,
    };
  });

  const porPrateleira = new Map<string, Prateleira>();
  for (const item of itens) {
    const nome = item.destino.split("/")[0];
    const p = porPrateleira.get(nome) ?? { nome, quantidade: 0, bytes: 0 };
    p.quantidade += 1;
    p.bytes += item.tamanho;
    porPrateleira.set(nome, p);
  }
  const prateleiras = [...porPrateleira.values()].sort(
    (a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR"),
  );

  return {
    agora: agoraISO,
    itens,
    prateleiras,
    totalArquivos: itens.length,
    totalBytes: itens.reduce((soma, i) => soma + i.tamanho, 0),
    semRegra: itens.filter((i) => i.regra === null).length,
    conflitos: itens.filter((i) => i.conflito).length,
    regrasSemUso: regras.filter((r) => !usadas.has(r.nome)).map((r) => r.nome),
  };
}
