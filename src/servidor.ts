import { createServer, type Server } from "node:http";
import { planoDemo } from "./demo.ts";
import { planejar, validarRegras, type ArquivoEntrada, type Regra } from "./organizador.ts";
import { paginaHTML } from "./pagina.ts";

function json(res: import("node:http").ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(valor));
}

/** Servidor local do guarda-roupa: UI, health, demo e planejamento. */
export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(paginaHTML());
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/health") {
      json(res, 200, { ok: true, agente: "ara625", nome: "Organizador Pro", porta: 6250 });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/demo") {
      json(res, 200, planoDemo());
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/planejar") {
      let corpo = "";
      req.on("data", (trecho) => {
        corpo += trecho;
        if (corpo.length > 2_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          const pedido = JSON.parse(corpo) as {
            arquivos?: ArquivoEntrada[];
            regras?: Regra[];
            agora?: string;
          };
          if (!Array.isArray(pedido.arquivos) || !Array.isArray(pedido.regras)) {
            json(res, 400, { erro: 'envie JSON {"arquivos": [...], "regras": [...]}' });
            return;
          }
          const erros = validarRegras(pedido.regras);
          if (erros.length) {
            json(res, 400, { erro: erros.join("; ") });
            return;
          }
          json(res, 200, planejar(pedido.arquivos, pedido.regras, pedido.agora ?? new Date().toISOString()));
        } catch {
          json(res, 400, { erro: "JSON inválido" });
        }
      });
      return;
    }
    json(res, 404, { erro: "rota não encontrada" });
  });
}

export function servir(porta: number): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 625 · Organizador Pro em http://127.0.0.1:${porta} (só localhost, Ctrl+C para sair)`);
  });
  return servidor;
}
