const el = id => document.getElementById(id);
const dinheiro = new Intl.NumberFormat("pt-BR", {style:"currency",currency:"BRL"});
for (const uf of "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ")) {
  el("uf").add(new Option(uf,uf));
}
for (const id of ["produto","loja"]) el(id).oninput = () => el("produto").setCustomValidity("");
function localManual() {
  el("status").textContent = "Digite a cidade e selecione a UF para continuar.";
  el("gps").disabled = false;
  el("buscar").disabled = false;
}
el("gps").onclick = () => {
  if (!navigator.geolocation) return localManual();
  el("gps").disabled = el("buscar").disabled = true;
  el("status").textContent = "Identificando a cidade…";
  navigator.geolocation.getCurrentPosition(async ({coords}) => {
    try {
      const params = new URLSearchParams({latitude:coords.latitude, longitude:coords.longitude, localityLanguage:"pt"});
      const r = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?" + params, {signal:AbortSignal.timeout(12000)});
      if (!r.ok) throw new Error();
      const d = await r.json();
      const uf = (d.principalSubdivisionCode || "").split("-")[1];
      if (d.countryCode !== "BR" || !d.city || !Array.from(el("uf").options).some(o=>o.value===uf)) throw new Error();
      el("cidade").value=d.city;
      el("uf").value=uf;
      carregarMercados();
      el("status").textContent="Confira a cidade antes de buscar.";
      el("gps").disabled = el("buscar").disabled = false;
    } catch { localManual(); }
  },localManual,{timeout:12000});
};
function linha(card,tag,valor) {
  const node=document.createElement(tag);
  node.textContent=valor;
  card.append(node);
  return node;
}
let versaoCidade = 0;
let mercadosCarregados = false;
function limparCidade() {
  versaoCidade++;
  mercadosCarregados = false;
  el("loja").replaceChildren(new Option("Todos os mercados cadastrados",""));
  el("oficiais").replaceChildren();
  el("lista").replaceChildren();
  el("status").textContent="";
  el("produto").setCustomValidity("");
}
async function carregarMercados() {
  limparCidade();
  const versao=versaoCidade;
  const cidade=el("cidade").value.trim(), uf=el("uf").value;
  if (!uf || cidade.length<2) return;
  try {
    const r=await fetch("/api/promocoes/mercados?"+new URLSearchParams({cidade,uf}));
    if(!r.ok) throw new Error();
    const redes=await r.json();
    if(versao!==versaoCidade) return;
    mercadosCarregados = redes.length > 0;
    linha(el("oficiais"),"p",redes.length ? "Canais oficiais · "+cidade+" – "+uf : "Ainda não há mercados cadastrados para esta cidade.");
    for(const rede of redes) {
      el("loja").add(new Option(rede.nome,rede.nome));
      const a=linha(linha(el("oficiais"),"p",""),"a","Ver ofertas · "+rede.nome);
      a.href=rede.url; a.target="_blank"; a.rel="noopener noreferrer";
    }
  } catch {
    if(versao===versaoCidade) el("oficiais").textContent="Não foi possível carregar os mercados desta cidade.";
  }
}
el("cidade").oninput=limparCidade;
el("cidade").onchange=carregarMercados;
el("uf").onchange=carregarMercados;
document.querySelector("form").onsubmit=async event=>{
  event.preventDefault();
  if (!mercadosCarregados) {
    await carregarMercados();
    if (!mercadosCarregados) return;
  }
  const produto=el("produto").value.trim(), supermercado=el("loja").value.trim();
  if (!produto && !supermercado) {
    el("produto").setCustomValidity("Informe um produto ou supermercado.");
    el("produto").reportValidity(); return;
  }
  const cidade=el("cidade").value.trim(), uf=el("uf").value;
  const versao=versaoCidade;
  el("buscar").disabled=el("gps").disabled=true;
  el("lista").replaceChildren();
  el("status").textContent="Consultando preços e encartes locais…";
  try {
    const r=await fetch("/api/promocoes",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({produto,supermercado,cidade,uf})});
    const d=await r.json();
    if (versao!==versaoCidade) return;
    if (!r.ok) throw new Error(typeof d.detail==="string"?d.detail:"Confira os campos da pesquisa.");
    for (const item of d.itens) {
      const card=document.createElement("article");
      linha(card,"h2",item.produto);
      linha(card,"p",[item.supermercado,item.local,item.embalagem].filter(Boolean).join(" · "));
      linha(card,"strong",dinheiro.format(item.preco)).className="preco";
      linha(card,"p",item.promocao?"Promoção anunciada":"Preço sem promoção indicada");
      if(item.condicao) linha(card,"p",item.condicao);
      if(item.validade) linha(card,"p","Válido até "+item.validade.split("-").reverse().join("/"));
      const a=linha(card,"a","Consultar anúncio"); a.href=item.url; a.target="_blank"; a.rel="noopener noreferrer";
      el("lista").append(card);
    }
    el("status").textContent=d.itens.length ? d.itens.length+" resultado(s) em "+cidade+" – "+uf+", com promoções primeiro." :
      "Não encontramos preço publicado para essa busca na região, mesmo incluindo produtos sem promoção.";
  } catch (erro) {
    el("status").textContent = erro instanceof TypeError || erro instanceof SyntaxError ? "Não foi possível acessar a pesquisa online." : erro.message;
  } finally { el("buscar").disabled=el("gps").disabled=false; }
};
