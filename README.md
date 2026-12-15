# ARA 625 · Organizador Pro

![Demo do ARA 625](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 625: guarda-roupa com prateleiras e etiqueta">

**Guarda-roupa de regras vivas: cada download na sua prateleira, sem sair da máquina.**

O Organizador Pro arruma downloads e pastas por **regras vivas** — extensão,
trecho do nome, tamanho, idade do arquivo e prioridade — e mostra o plano
antes de mover qualquer coisa. Nada é movido sem `--aplicar`, destino repetido
é renomeado em vez de sobrescrito, e regra que tentaria sair da pasta
(`../fora`, caminho absoluto) é recusada. Tudo local: nenhuma credencial,
nenhuma nuvem, zero dependências.

## O que ele faz

- **Regras combináveis**: `extensoes`, `nomeContem`, `tamanhoMin`,
  `tamanhoMax`, `idadeDiasMin` e `prioridade` (a maior vence; empate fica com
  a primeira da lista).
- **Destino com modelo**: `Documentos/{ano}`, `{categoria}/{ano}`,
  `Financeiro/{ano}`, `Grandes/{ext}`… (`{categoria}`, `{ano}`, `{mes}`, `{ext}`).
- **Plano antes de agir**: prateleiras com contagem e tamanho, arquivo sem
  regra cai em **Sem prateleira**, regra que não pegou nada é apontada como
  **sem uso**.
- **Conflito sem perda**: dois arquivos para o mesmo destino viram
  `relatorio.pdf` e `relatorio (2).pdf`.
- **Aplicação segura**: `--aplicar` cria as pastas e move sem sobrescrever;
  destino já existente é pulado e relatado.

## Demo (offline, determinística)

A demo arruma uma pasta de downloads fictícia — a mesma de
[`exemplo/downloads-demo.json`](exemplo/downloads-demo.json). Simulação local
rotulada como tal; nenhum arquivo real é lido ou movido:

```console
$ ./bin/ara625 demo
ARA 625 · Organizador Pro — demo offline (pasta de downloads fictícia)
Simulação local: nenhum arquivo real é lido ou movido.

Arquivos: 14 (200,2 MiB no total)
Sem regra: 1 · Conflitos de destino: 1
Regras sem uso: E-books

Prateleiras:
  Documentos         3 arquivo(s), 550,0 KiB
  Financeiro         2 arquivo(s), 150,0 KiB
  Imagens            2 arquivo(s), 3,5 MiB
  Instaladores       2 arquivo(s), 120,0 MiB
  Arquivo morto      1 arquivo(s), 2,0 KiB
  Áudio              1 arquivo(s), 6,0 MiB
  Planilhas          1 arquivo(s), 8,0 KiB
  Sem prateleira     1 arquivo(s), 1,2 KiB
  Vídeo              1 arquivo(s), 70,0 MiB

Plano (nada é movido sem --aplicar):
  relatorio-dezembro.pdf → Documentos/2026/relatorio-dezembro.pdf  (Documentos por ano)
  orcamento-viagem.pdf → Financeiro/2026/orcamento-viagem.pdf  (Financeiro)
  copia/relatorio-dezembro.pdf → Documentos/2026/relatorio-dezembro (2).pdf  (Documentos por ano) [conflito: renomeado]
  arquivo-misterioso.xyz → Sem prateleira/arquivo-misterioso.xyz  (sem regra)
  nota-antiga.txt → Arquivo morto/2025/nota-antiga.txt  (Arquivo morto)
  …
```

Repare nas regras trabalhando: `orcamento-viagem.pdf` vai para **Financeiro**
porque a regra do nome (prioridade 30) vence a regra de PDF (10);
`nota-antiga.txt`, com mais de 365 dias, cai no **Arquivo morto**; e a regra
**E-books** aparece como sem uso, porque nenhum `.epub` apareceu.

![Guarda-roupa do ARA 625](assets/print.png)

![Gráfico de arquivos por prateleira](assets/grafico.svg)

## Como rodar

Requer Node 22+ (TypeScript com type stripping nativo, sem build e sem
dependências):

```console
./bin/ara625 demo                                  # arruma a pasta fictícia
./bin/ara625 planejar ~/Downloads                  # plano, sem mover nada
./bin/ara625 planejar ~/Downloads --aplicar        # arruma de verdade
./bin/ara625 planejar ~/Downloads --regras minhas-regras.json
./bin/ara625 planejar exemplo/downloads-demo.json --json
./bin/ara625 grafico assets/grafico.svg            # gráfico da demo
./bin/ara625 serve                                 # http://127.0.0.1:6250
./bin/ara625 --help
```

Sem `--regras`, valem as regras da demo. Um arquivo de regras é uma lista
JSON como esta:

```json
[
  { "nome": "Financeiro", "nomeContem": "orcamento", "destino": "Financeiro/{ano}", "prioridade": 30 },
  { "nome": "Arquivo morto", "idadeDiasMin": 365, "destino": "Arquivo morto/{ano}", "prioridade": 20 },
  { "nome": "Mídia", "extensoes": ["jpg", "png", "mp3", "mp4"], "destino": "{categoria}/{ano}" }
]
```

## Interface web

`./bin/ara625 serve` sobe o guarda-roupa em
[http://127.0.0.1:6250](http://127.0.0.1:6250) — só localhost. As prateleiras
mostram as peças de cada categoria (clique para filtrar o plano), as
**etiquetas vivas** penduradas no cabideiro são as regras (a sem uso aparece
riscada) e dá para curar uma etiqueta nova — extensão + destino — e ver o
armário se rearrumar na hora.

### API JSON (local)

| Rota | O que devolve |
| --- | --- |
| `GET /api/health` | `{"ok": true, "agente": "ara625", …}` |
| `GET /api/demo` | plano completo da pasta fictícia |
| `POST /api/planejar` | corpo `{"arquivos": […], "regras": […], "agora": "…"}` → plano |

## Testes

```console
make test    # node --test (10 testes)
make check   # testes + gráfico byte a byte + demo + plano do exemplo
```

Os testes cobrem os valores fixos da demo (14 arquivos, 200,2 MiB, 1 sem
regra, 1 conflito, E-books sem uso), prioridade, conflito renomeado, arquivo
morto por idade, validação de regras perigosas, gráfico determinístico, o
exemplo conferindo com a demo e o servidor (health, demo, planejamento e
recusa de regra que sai da pasta).

## Privacidade

Local e privado por construção: sem nuvem, sem CDN, sem telemetria. O agente
só lê os metadados (nome, tamanho, data) da pasta que você indicar e só move
arquivos com `--aplicar` explícito. Nenhuma credencial é pedida ou gravada.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.
