import { ARQUIVOS_DEMO, REGRAS_DEMO, planoDemo } from "./demo.ts";

// Guarda-roupa de madeira com prateleiras, cabideiro e etiquetas vivas
// (as regras). Sem CDN, sem fonte externa; dados reais da demo.
export function paginaHTML(): string {
  const dados = JSON.stringify({
    plano: planoDemo(),
    arquivos: ARQUIVOS_DEMO,
    regras: REGRAS_DEMO,
  });
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 625 · Organizador Pro</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#3a2812;
background:linear-gradient(#e8dcc4,#d9c8a6)}
.quarto{max-width:1160px;margin:0 auto;padding:26px 22px 42px}
h1{margin:0;font-size:34px;color:#4a3018}
.slogan{font-style:italic;color:#7a5c40;margin:4px 0 20px}
.armario{background:linear-gradient(90deg,#6e4625,#7d512c 8%,#7d512c 92%,#6e4625);
border:8px solid #54331a;border-radius:10px;padding:18px 18px 8px;
box-shadow:0 18px 36px rgba(60,35,10,.35);position:relative}
.armario:before{content:"";position:absolute;top:-26px;left:-8px;right:-8px;height:20px;
background:#54331a;border-radius:6px 6px 0 0}
.interior{display:grid;grid-template-columns:1fr 300px;gap:18px}
@media(max-width:880px){.interior{grid-template-columns:1fr}}
.prateleira{background:#5d3c1e;border-bottom:10px solid #8a5a33;border-radius:4px;
padding:12px 14px 10px;margin-bottom:14px;cursor:pointer;color:#f7ecd2;text-align:left;
width:100%;font-family:inherit}
.prateleira:hover,.prateleira.ativa{outline:3px solid #e8c87e}
.prateleira .nome{font-variant:small-caps;font-weight:bold;font-size:18px}
.pilhas{display:flex;gap:10px;margin-top:8px;flex-wrap:wrap}
.peca{height:34px;min-width:56px;border-radius:4px;border:1px solid rgba(0,0,0,.25);
display:grid;place-items:center;font-size:12px;color:#2e1f0e;padding:0 8px}
.cabideiro{background:#5d3c1e;border-radius:4px;padding:14px;color:#f7ecd2}
.cabideiro h2{margin:0 0 6px;font-size:18px;font-variant:small-caps}
.varao{height:6px;background:#c8ccd2;border-radius:3px;margin:14px 0 4px}
.etiqueta{display:inline-block;background:#fdf6e3;color:#3a2812;border:1px solid #c9ab7c;
border-radius:3px;padding:6px 10px;margin:8px 6px 0 0;font-size:13px;position:relative;
transform:rotate(-2deg)}
.etiqueta:before{content:"";position:absolute;top:-9px;left:10px;width:2px;height:9px;background:#c9ab7c}
.etiqueta.sem-uso{opacity:.55;text-decoration:line-through}
.etiqueta small{display:block;color:#7a5c40}
.placa{background:#fdf6e3;border:1px solid #c9ab7c;border-radius:4px;margin-top:22px;
padding:18px 20px;box-shadow:0 8px 18px rgba(60,35,10,.2)}
.placa h2{margin:0 0 10px;font-size:20px}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{border-bottom:1px dotted #c9ab7c;padding:7px 6px;text-align:left}
code{font-family:ui-monospace,Menlo,monospace;font-size:12.5px}
.alerta{color:#b3543f;font-weight:bold}
form{display:flex;gap:10px;flex-wrap:wrap;align-items:end}
label{font-size:14px}input{display:block;margin-top:4px;padding:8px;border:1px solid #c9ab7c;
border-radius:4px;background:#fffdf6;font-family:inherit}
button.acao{background:#3f7d4e;color:#fdf6e3;border:0;border-radius:4px;padding:10px 20px;
font-family:inherit;font-size:15px;cursor:pointer}
button.acao:hover{background:#34683f}
#aviso{color:#7a5c40;font-style:italic}
</style></head><body><div class="quarto">
<h1>ARA 625 · Organizador Pro</h1>
<p class="slogan">Guarda-roupa de regras vivas: cada download na sua prateleira, sem sair da máquina. Nada é movido sem você mandar.</p>
<div class="armario"><div class="interior">
  <div id="prateleiras"></div>
  <div class="cabideiro"><h2>Etiquetas vivas (regras)</h2>
    <div class="varao"></div><div id="etiquetas"></div>
    <p id="resumo"></p>
  </div>
</div></div>
<div class="placa"><h2>Plano de arrumação <span id="filtro"></span></h2>
<table><thead><tr><th>Arquivo</th><th>Vai para</th><th>Regra</th><th>Tamanho</th></tr></thead>
<tbody id="linhas"></tbody></table></div>
<div class="placa"><h2>Curar uma etiqueta nova</h2>
<p>Adicione uma regra e veja o guarda-roupa se rearrumar na hora (a classificação roda
localmente, em <code>127.0.0.1</code>, sobre a pasta fictícia da demo).</p>
<form id="nova-regra">
  <label>Extensão<input id="ext" placeholder="xyz" size="8" required></label>
  <label>Prateleira de destino<input id="destino" placeholder="Curiosidades/{ano}" size="24" required></label>
  <button class="acao" type="submit">Pendurar etiqueta</button>
</form>
<p id="aviso"></p></div>
</div>
<script>
const DADOS = __DADOS__;
let plano = DADOS.plano;
let regras = DADOS.regras.slice();
let filtro = null;
const CORES = ['#d9a05b','#8fbc94','#93a8c4','#d98c7a','#b39ddb','#c9b458','#7fb3b0','#b8b0a4','#c48fb1'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function bytes(n){ if(n<1024) return n+' B'; const u=['KiB','MiB','GiB']; let v=n/1024,i=0;
  while(v>=1024&&i<2){v/=1024;i++;} return v.toFixed(1).replace('.',',')+' '+u[i]; }
function desenhar(){
  document.getElementById('prateleiras').innerHTML = plano.prateleiras.map((p,i)=>{
    const itens = plano.itens.filter(x=>x.destino.split('/')[0]===p.nome);
    return '<button class="prateleira'+(filtro===p.nome?' ativa':'')+'" data-nome="'+esc(p.nome)+'">'+
      '<span class="nome">'+esc(p.nome)+'</span> · '+p.quantidade+' peça(s) · '+bytes(p.bytes)+
      '<span class="pilhas">'+itens.map((x,j)=>'<span class="peca" style="background:'+
        CORES[(i+j)%CORES.length]+'">'+esc(x.categoria)+'</span>').join('')+'</span></button>';
  }).join('');
  document.querySelectorAll('.prateleira').forEach(el=>el.onclick=()=>{
    filtro = filtro===el.dataset.nome ? null : el.dataset.nome; desenhar();});
  document.getElementById('etiquetas').innerHTML = regras.map(r=>{
    const semUso = plano.regrasSemUso.includes(r.nome);
    const cond = [r.extensoes?'.'+r.extensoes.join(' .'):'', r.nomeContem?'nome contém "'+r.nomeContem+'"':'',
      r.idadeDiasMin?'mais de '+r.idadeDiasMin+' dias':''].filter(Boolean).join(' · ');
    return '<span class="etiqueta'+(semUso?' sem-uso':'')+'">'+esc(r.nome)+
      '<small>'+esc(cond)+' → '+esc(r.destino)+(semUso?' (sem uso)':'')+'</small></span>';
  }).join('');
  document.getElementById('resumo').textContent =
    plano.totalArquivos+' arquivos · '+bytes(plano.totalBytes)+' · '+
    plano.semRegra+' sem regra · '+plano.conflitos+' conflito(s) renomeado(s).';
  document.getElementById('filtro').textContent = filtro ? '— só '+filtro : '';
  document.getElementById('linhas').innerHTML = plano.itens
    .filter(x=>!filtro || x.destino.split('/')[0]===filtro)
    .map(x=>'<tr><td>'+esc(x.nome)+'</td><td><code>'+esc(x.destino)+'</code>'+
      (x.conflito?' <span class="alerta">conflito</span>':'')+'</td><td>'+
      esc(x.regra ?? 'sem regra')+'</td><td>'+bytes(x.tamanho)+'</td></tr>').join('');
}
document.getElementById('nova-regra').onsubmit = async (ev) => {
  ev.preventDefault();
  const ext = document.getElementById('ext').value.trim().replace(/^\\./,'');
  const destino = document.getElementById('destino').value.trim();
  const aviso = document.getElementById('aviso');
  const novas = regras.concat([{nome:'Etiqueta .'+ext, extensoes:[ext], destino, prioridade:40}]);
  const r = await fetch('/api/planejar', {method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({arquivos: DADOS.arquivos, regras: novas, agora: plano.agora})});
  const dados = await r.json();
  if(!r.ok){ aviso.textContent = 'Etiqueta recusada: ' + (dados.erro || r.status); return; }
  regras = novas; plano = dados; filtro = null; desenhar();
  aviso.textContent = 'Etiqueta pendurada: agora são ' + plano.semRegra + ' arquivo(s) sem regra.';
};
desenhar();
</script></body></html>`.replace("__DADOS__", dados);
}
