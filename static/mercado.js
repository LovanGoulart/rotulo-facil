const tipos = {
  comprimento: {quantidade:"Rolos no pacote", medida:"Por rolo", base:"m", unidades:{m:1, cm:0.01}},
  volume: {quantidade:"Garrafas ou latas no pacote", medida:"Por recipiente", base:"L", unidades:{mL:0.001, L:1}},
  peso: {quantidade:"Itens no pacote", medida:"Peso por item", base:"kg", unidades:{g:0.001, kg:1}},
  unidades: {quantidade:"Unidades no pacote", base:"unidade", unidades:{}}
};
const tipo = document.querySelector("#tipo");
const resultado = document.querySelector("#resultado");
const numero = new Intl.NumberFormat("pt-BR", {maximumFractionDigits:6});
const moeda = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL", maximumFractionDigits:6});
const campos = ["A","B"].map(letra => {
  const campo = document.querySelector("#opcao").content.firstElementChild.cloneNode(true);
  campo.querySelector("legend").textContent = "Opção " + letra;
  document.querySelector("#opcoes").append(campo);
  return campo;
});
function configurar() {
  const t = tipos[tipo.value];
  for (const campo of campos) {
    const e = campo.elements;
    campo.querySelector(".contagem").textContent = t.quantidade;
    campo.querySelector(".conteudo").textContent = t.medida || "";
    campo.querySelector(".linha").style.display = t.medida ? "" : "none";
    e.medida.disabled = !t.medida;
    e.unidade.replaceChildren(...Object.keys(t.unidades).map(u => new Option(u,u)));
    e.medida.value = e.preco.value = "";
    e.quantidade.value = "1";
    for (const input of campo.querySelectorAll("input")) input.setCustomValidity("");
  }
  resultado.hidden = true;
}
tipo.addEventListener("change", configurar);
configurar();
const form = document.querySelector("form");
form.addEventListener("input", event => {
  event.target.setCustomValidity("");
  resultado.hidden = true;
});
function positivo(input, casas) {
  const bruto = input.value.trim();
  const formato = new RegExp("^(?:[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+)(?:,[0-9]{1," + casas + "})?$");
  const decimal = formato.test(bruto) ? bruto.replace(/\./g,"").replace(",",".") : bruto;
  const valor = Number(decimal);
  if (!new RegExp("^[0-9]+(?:\\.[0-9]{1," + casas + "})?$").test(decimal) || valor <= 0) {
    input.setCustomValidity("Informe um valor maior que zero. Use vírgula para os decimais.");
    input.reportValidity();
    return null;
  }
  return valor;
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const t = tipos[tipo.value];
  const itens = [];
  for (const campo of campos) {
    const e = campo.elements;
    const preco = positivo(e.preco,2);
    if (preco === null) return;
    const medida = t.medida ? positivo(e.medida,3) : 1;
    if (medida === null) return;
    const total = e.quantidade.valueAsNumber * medida * (t.unidades[e.unidade.value] || 1);
    itens.push({total, custo:preco/total});
  }
  const [a,b] = itens.map(i=>i.custo);
  const maior = Math.max(a,b);
  const empate = Math.abs(a-b) <= maior * 1e-12;
  const economia = 100 * Math.abs(a-b) / maior;
  resultado.querySelector("h2").textContent = empate ? "Mesmo preço por " + t.base : "Opção " + (a<b?"A":"B") + " sai mais em conta";
  resultado.querySelector("p").textContent = empate ? "Para a mesma quantidade, as duas opções custam o mesmo." : "Para a mesma quantidade, você paga " + numero.format(Math.round(economia*100)/100) + "% menos.";
  resultado.querySelector("ul").replaceChildren(...itens.map((item,index)=>{
    const li = document.createElement("li");
    li.textContent = "Opção " + (index===0?"A":"B") + " · " + numero.format(item.total) + " " + t.base + " no pacote · " + moeda.format(item.custo) + "/" + t.base;
    return li;
  }));
  resultado.hidden = false;
  resultado.focus();
});
