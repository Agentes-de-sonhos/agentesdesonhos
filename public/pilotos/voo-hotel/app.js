"use strict";
const states={SP:"São Paulo",RJ:"Rio de Janeiro",BA:"Bahia",CE:"Ceará",DF:"Distrito Federal",ES:"Espírito Santo",GO:"Goiás",MG:"Minas Gerais",PE:"Pernambuco",PR:"Paraná",RS:"Rio Grande do Sul"};
const bases={GRU:["SP","Guarulhos"],CGH:["SP","Congonhas"],VCP:["SP","Campinas"],SJP:["SP","São José do Rio Preto"],RAO:["SP","Ribeirão Preto"],GIG:["RJ","Galeão"],SDU:["RJ","Santos Dumont"],SSA:["BA","Salvador"],FOR:["CE","Fortaleza"],BSB:["DF","Brasília"],VIX:["ES","Vitória"],GYN:["GO","Goiânia"],CNF:["MG","Belo Horizonte"],REC:["PE","Recife"],CWB:["PR","Curitiba"],POA:["RS","Porto Alegre"]};
const cities={"REC": "Recife", "FOR": "Fortaleza", "BPS": "Porto Seguro", "SSA": "Salvador", "NAT": "Natal", "MCZ": "Maceió", "SCL": "Santiago", "BCN": "Barcelona", "MAD": "Madri", "CUN": "Cancún", "PUJ": "Punta Cana", "IGU": "Foz do Iguaçu", "POA": "Porto Alegre", "AJU": "Aracaju", "AEP": "Buenos Aires", "EZE": "Buenos Aires", "NVT": "Navegantes", "JPA": "João Pessoa", "JJD": "Jericoacoara", "CLV": "Caldas Novas", "USH": "Ushuaia", "PMW": "Palmas", "BRC": "Bariloche", "SDU": "Rio de Janeiro", "GIG": "Rio de Janeiro", "IOS": "Ilhéus", "MDZ": "Mendoza", "FLN": "Florianópolis", "BYO": "Bonito", "MCO": "Orlando", "MAO": "Manaus", "AUA": "Aruba", "LAX": "Los Angeles", "LIS": "Lisboa", "CFB": "Cabo Frio", "CMN": "Casablanca", "FCO": "Roma", "LIM": "Lima"};
const photoKey = d => ({ EZE: "AEP", GIG: "SDU" }[d] || d);
const $=id=>document.getElementById(id), fmtDate=d=>d.split("-").reverse().join("/"), fmtMoney=x=>"R$ "+x.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
let type="BRL", limit=6, current=null, trigger=null;
// Presentation only. The fragment grants no access and carries no agency data.
if (location.hash === "#imm") {
  document.documentElement.classList.add("theme-imm");
  document.title = "Voo + hotel | IMM Turismo — piloto";
  $("agency-name").textContent = "IMM Viagens e Turismo";
  $("agency-footer").textContent = "IMM Viagens e Turismo";
}
let lastFx=fxLatest([fxReadCache(),FX_VERIFIED_SEED]), fxBusy=false, fxAttempt=0;
const currentFx=()=>fxFresh(lastFx)?lastFx:null;
function totalBRL(a){return a.currency==="USD"?fxBrl(a.total,currentFx()):a.total;}
function displayPrice(a){
 const value=totalBRL(a);
 return value===null?"Preço sob consulta":fmtMoney(value);
}
async function refreshFx(force=false){
 if(fxBusy||(!force&&Date.now()-fxAttempt<5*60*1000))return;
 fxBusy=true;fxAttempt=Date.now();
 if(type==="USD"&&!currentFx()&&!$("quote").open)render();
 try{
  const latest=await fxFetch();
  if(latest){lastFx=fxLatest([latest,lastFx]);if(lastFx)fxWriteCache(lastFx);}
 }finally{
  fxBusy=false;
  if(type==="USD"&&!$("quote").open)render();
 }
}
const order=(a,b)=>a[1].localeCompare(b[1],"pt-BR");
let stateOpts=[];
const getStates=()=>Object.entries(states).filter(([x])=>DATA.some(a=>bases[a.o][0]===x)).sort(order);
function fill(el, values, value=""){
  el.replaceChildren(...values.map(([id,label])=>new Option(label,id)));
  if(values.some(v=>v[0]===value)) el.value=value;
}
function options(clear=false){
  const st=$("state"),ap=$("airport"),dest=$("destination"),month=$("month"),only=$("only").checked;
  const old=[st.value,ap.value,dest.value,month.value];
  const state=$("home").value;
  fill(st,only&&state?[[state,states[state]]]:[["","Todas as origens"],...stateOpts],clear||only?state:old[0]);
  st.disabled=only;
  const sample=DATA.filter(a=>(!st.value||bases[a.o][0]===st.value));
  fill(ap,[["","Todos os aeroportos"],...Array.from(new Set(sample.map(a=>a.o))).map(o=>[o,bases[o][1]+" ("+o+")"]).sort(order)],clear?"":old[1]);
  const subset=sample.filter(a=>(!ap.value||a.o===ap.value)&&a.market===type);
  fill(dest,[["","Qualquer destino"],...Array.from(new Set(subset.map(a=>a.d))).map(d=>[d,cities[d]+" ("+d+")"]).sort(order)],clear?"":old[2]);
  fill(month,[["","Todos os meses"],...Array.from(new Set(subset.filter(a=>!dest.value||a.d===dest.value).map(a=>a.out.slice(0,7)))).sort().map(m=>[m,new Date(m+"-15T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})])],clear?"":old[3]);
}
function matches(){
  return DATA.filter(a=>a.market===type&&(!$("state").value||bases[a.o][0]===$("state").value)&&(!$("airport").value||a.o===$("airport").value)&&(!$("destination").value||a.d===$("destination").value)&&(!$("month").value||a.out.startsWith($("month").value))).sort((a,b)=>(a.total??Infinity)-(b.total??Infinity)||a.out.localeCompare(b.out));
}
const route=a=>bases[a.o][1]+" ("+a.o+") → "+cities[a.d]+" ("+a.d+")";
const plane='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4.5c.8 1-1.3 3-2.5 4l-2.3 2 1.2 8.1-1.8 1.5-3.3-6.2-3.3 2.8-.3 2.8-1.3 1.1-1.4-3.2-3.5-1 .9-1.5 2.9-.7 2.7-3.6-6.8-2.8 1.4-1.9 8.4.8 2.2-2.3C16.5 3.4 20.2 3.4 21 4.5Z"/></svg>';
function render(){
  const data=matches(), domestic=type==="BRL";
  $("title").textContent=domestic?"Passagens nacionais":"Passagens internacionais";
  $("count").textContent=(data.length===1?"1 saída nesta seleção":data.length+" saídas nesta seleção") +(domestic?"":currentFx()
    ?" · Estimativa em reais com base na PTAX de "+fmtDate(currentFx().date)
    :fxBusy?" · Consultando o câmbio":" · Câmbio indisponível. Consulte a agência.");
  $("cards").innerHTML=data.length?data.slice(0,limit).map(a=>`<article class="card"><div class="card-photo">${PHOTOS[photoKey(a.d)]?'<img src="photos/'+photoKey(a.d).toLowerCase()+'.webp" alt="'+PHOTOS[photoKey(a.d)].alt+'" width="760" height="430" loading="lazy" decoding="async">':''}</div><div class="card-top"><h3>${cities[a.d]}</h3><p class="origin">${plane}<span>Saída de ${bases[a.o][1]} (${a.o})</span></p></div><div class="card-body"><div class="dates"><div><span>Ida</span><time datetime="${a.out}">${fmtDate(a.out)}</time></div><div><span>Volta</span><time datetime="${a.back}">${fmtDate(a.back)}</time></div></div><div class="price">${displayPrice(a)} ${totalBRL(a)===null?"":"<small>por pessoa</small>"}</div><p class="fees">${a.total==null?"Consulte valores e disponibilidade com a agência":a.currency==="USD"?"Estimativa do aéreo com taxa de embarque":"Aéreo com taxa de embarque"}</p><p class="instalment">Consulte pagamento em até 10×</p><p class="card-rule"><b>Tarifa exclusiva em pacote.</b> Hospedagem e traslados cotados à parte.</p><button class="primary" type="button" data-id="${a.id}">Solicitar cotação de voo + hotel</button></div></article>`).join(""):'<div class="empty"><b>Nenhuma saída nesta combinação.</b><p>Troque os filtros ou veja a outra categoria de viagem. Algumas origens podem não ter saídas no período escolhido.</p></div>';
  $("more").hidden=data.length<=limit;
  document.querySelectorAll("[data-type]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.type===type));
}
fill($("home"),stateOpts,"SP");
for(let n=2;n<=10;n++) $("quote-form").elements.payment.add(new Option("Em "+n+"×"));
options(true);render();
const update=(clear=false)=>{limit=6;options(clear);render()};
["state","airport","destination","month"].forEach(id=>$(id).addEventListener("change",()=>update()));
$("home").addEventListener("change",()=>update(true));$("only").addEventListener("change",()=>update(true));
$("reset").addEventListener("click",()=>{for(const id of ["state","airport","destination","month"]) $(id).value="";update()});
$("more").addEventListener("click",()=>{const previous=limit;limit+=6;render();$("cards").children[previous]?.querySelector("button")?.focus()});
$("filters").addEventListener("submit",e=>{e.preventDefault();update();$("result").scrollIntoView({block:"start"})});
document.querySelectorAll("[data-type]").forEach(b=>b.addEventListener("click",()=>{type=b.dataset.type;$("destination").value="";$("month").value="";update();if(type==="USD")void refreshFx()}));
const dialog=$("quote"), form=$("quote-form");
$("cards").addEventListener("click",e=>{
  const b=e.target.closest("[data-id]");if(!b)return;trigger=b;
  current=DATA.find(a=>a.id===Number(b.dataset.id));if(!current)return;
  form.reset();form.hidden=false;$("done").hidden=true;
  const a=current;
  $("selection").innerHTML=`<strong>${route(a)}</strong>${a.air} · Ida ${fmtDate(a.out)} · Volta ${fmtDate(a.back)}<br><b> ${displayPrice(a)}${totalBRL(a)===null?"":" por pessoa"}</b> · Aéreo com taxa, sem hospedagem e traslados<br><span>${a.currency==="USD"&&currentFx()?"Estimativa com PTAX de "+fmtDate(currentFx().date)+". ":""}Horários e valor final confirmados pela agência na cotação.</span>`;
  dialog.showModal();
});
form.addEventListener("submit",e=>{
  e.preventDefault();if(!current||!form.reportValidity())return;
  const p=new FormData(form);
  $("confirmation").textContent=route(current)+". Ida "+fmtDate(current.out)+", volta "+fmtDate(current.back)+". Adultos: "+p.get("adults")+". Crianças: "+p.get("kids")+". Hospedagem: "+p.get("hotel")+". Pagamento: "+p.get("payment")+".";
  if(p.get("notes").trim()) $("confirmation").textContent+=" Observações: "+p.get("notes").trim();
  form.hidden=true;$("done").hidden=false;$("done-title").focus();
});
$("close").addEventListener("click",()=>dialog.close());
$("again").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()}});
dialog.addEventListener("close",()=>{current=null;form.reset();$("confirmation").textContent="";trigger?.focus()});

$("catalog-file").addEventListener("change", async (event)=>{
 const file=event.target.files?.[0];
 if(!file)return;
 try{
  if(file.size>1500000)throw new Error("Arquivo muito grande.");
  const next=parseLocalFlightCatalog(JSON.parse(await file.text()),bases,cities);
  DATA.splice(0,DATA.length,...next);
  stateOpts=getStates();
  fill($("home"),stateOpts,stateOpts.some(([key])=>key==="SP")?"SP":stateOpts[0]?.[0]||"");
  $("only").checked=false;type="BRL";update(true);
  $("catalog-status").textContent=DATA.length+" saídas carregadas só nesta aba.";
 }catch(err){$("catalog-status").textContent="Não foi possível ler o catálogo. O catálogo anterior não foi alterado.";}
 event.target.value="";
});
for(const [code, asset] of Object.entries(PHOTOS)){
 const li=document.createElement("li"),link=document.createElement("a"),original=document.createElement("a"),license=document.createElement("a");
 link.href=asset.authorUrl||asset.source;link.textContent=asset.author;link.target="_blank";link.rel="noopener";
 original.href=asset.source;original.textContent="arquivo original";original.target="_blank";original.rel="noopener";
 license.href=asset.licenseUrl;license.textContent=asset.license;license.target="_blank";license.rel="noopener";
 li.append((code==="HERO"?"Foto de abertura (Recife)":cities[code])+": "+(asset.title?asset.title+" · ":""),link," · ",original," · ",license," · imagem redimensionada e enquadrada.");
 $("credits-list").append(li);
}

// Reconsulta ao voltar para a aba ou a cada 30 min durante o uso. Só dados cambiais públicos são consultados.
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&type==="USD")void refreshFx()});
window.setInterval(()=>{if(!document.hidden&&type==="USD")void refreshFx(true)},30*60*1000);
