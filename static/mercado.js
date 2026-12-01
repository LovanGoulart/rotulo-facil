const tipos = {
  comprimento: {exemplo:"Neve", quantidade:"Rolos no pacote", medida:"Por rolo", base:"m", unidades:{m:1, cm:0.01}},
  volume: {exemplo:"Brahma", quantidade:"Garrafas ou latas no pacote", medida:"Por recipiente", base:"L", unidades:{ml:0.001, L:1}},
  peso: {exemplo:"Arroz Tio João", quantidade:"Itens no pacote", medida:"Peso por item", base:"kg", unidades:{g:0.001, kg:1}},
  unidades: {exemplo:"Fraldas Pampers", quantidade:"Unidades no pacote", base:"unidade", unidades:{}}
};
const tipo = document.querySelector("#tipo");
const resultado = document.querySelector("#resultado");
const numero = new Intl.NumberFormat("pt-BR", {minimumFractionDigits:2, maximumFractionDigits:2});
const moeda = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"});
const abas = document.querySelector("#abas");
const opcoes = [];
let ativa;

function selecionar(opcao) {
  if (ativa) {
    ativa.campo.hidden = true;
    ativa.campo.disabled = true;
    ativa.botao.setAttribute("aria-pressed", "false");
  }
  ativa = opcao;
  ativa.campo.hidden = false;
  ativa.campo.disabled = false;
  ativa.botao.setAttribute("aria-pressed", "true");
  ativa.botao.scrollIntoView({block:"nearest", inline:"nearest"});
  mostrar();
}
function adicionar() {
  const campo = document.querySelector("#opcao").content.firstElementChild.cloneNode(true);
  const t = tipos[tipo.value];
  let indice = opcoes.length + 1;
  let letras = "";
  while (indice > 0) {
    indice--;
    letras = String.fromCharCode(65 + indice % 26) + letras;
    indice = Math.floor(indice / 26);
  }
  const nome = "Opção " + letras;
  campo.querySelector("legend").textContent = nome;
  campo.querySelector(".contagem").textContent = t.quantidade;
  campo.querySelector(".conteudo").textContent = t.medida || "";
  campo.querySelector(".linha").style.display = t.medida ? "" : "none";
  campo.elements.marca.placeholder = "Ex.: " + t.exemplo;
  campo.elements.medida.disabled = !t.medida;
  campo.elements.unidade.replaceChildren(...Object.keys(t.unidades).map(u => new Option(u,u)));
  document.querySelector("#opcoes").append(campo);
  const botao = document.createElement("button");
  botao.type = "button";
  botao.textContent = nome;
  abas.insertBefore(botao, document.getElementById("adicionar"));
  const opcao = {campo, botao, nome, calculo:null};
  campo.elements.marca.addEventListener("input", () => {
    opcao.nome = campo.elements.marca.value.trim() || nome;
    botao.textContent = opcao.nome;
    campo.querySelector("legend").textContent = opcao.nome;
  });
  opcoes.push(opcao);
  botao.onclick = () => selecionar(opcao);
  selecionar(opcao);
}
document.querySelector("#adicionar").onclick = () => {
  adicionar();
  document.getElementById("adicionar").scrollIntoView({block:"nearest", inline:"nearest"});
  ativa.campo.elements.preco.focus({preventScroll:true});
};
tipo.onchange = () => {
  opcoes.length = 0;
  ativa = null;
  abas.replaceChildren(document.getElementById("adicionar"));
  document.querySelector("#opcoes").replaceChildren();
  adicionar();
};

function positivo(input, casas) {
  const bruto = input.value.trim();
  const formato = new RegExp("^(?:[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+)(?:,[0-9]{1," + casas + "})?$");
  const decimal = formato.test(bruto) ? bruto.replace(/\./g,"").replace(",",".") : bruto;
  const valor = Number(decimal);
  return new RegExp("^[0-9]+(?:\\.[0-9]{1," + casas + "})?$").test(decimal) && valor > 0 ? valor : null;
}
function calcular(validar) {
  const t = tipos[tipo.value];
  const e = ativa.campo.elements;
  const preco = positivo(e.preco,2);
  const medida = t.medida ? positivo(e.medida,3) : 1;
  const quantidade = e.quantidade.valueAsNumber;
  ativa.calculo = null;
  if (preco === null || medida === null || !e.quantidade.validity.valid) {
    if (validar) {
      const campo = preco === null ? e.preco : medida === null ? e.medida : e.quantidade;
      campo.setCustomValidity("Informe uma quantidade ou valor válido, maior que zero.");
      campo.reportValidity();
    }
  } else {
    const total = quantidade * medida * (t.unidades[e.unidade.value] || 1);
    ativa.calculo = {total, custo:preco / total};
  }
  mostrar();
}
const quantidadeFormatada = new Intl.NumberFormat("pt-BR", {maximumFractionDigits:6});
const comparacao = document.querySelector("#comparacao");
function mostrar() {
  const item = ativa.calculo;
  const base = tipos[tipo.value].base;
  resultado.hidden = !item;
  if (item) {
    const unidade = base === "unidade" && item.total !== 1 ? "unidades" : base;
    resultado.querySelector("span").textContent = ativa.nome + " · " + quantidadeFormatada.format(item.total) + " " + unidade + " no pacote";
    resultado.querySelector("strong").textContent = moeda.format(item.custo) + "/" + base;
  }
  const calculadas = opcoes.filter(o => o.calculo);
  comparacao.hidden = calculadas.length < 2;
  if (comparacao.hidden) return;
  const custos = calculadas.map(o => o.calculo.custo);
  const menor = custos.reduce((a,b) => Math.min(a,b));
  const maior = custos.reduce((a,b) => Math.max(a,b));
  const melhores = calculadas.filter(o => Math.abs(o.calculo.custo-menor) <= menor*1e-12);
  const empate = melhores.length === calculadas.length;
  const nomes = melhores.map(o => o.nome).join(", ");
  comparacao.querySelector("h2").textContent = empate ? "Mesmo preço por " + base :
    (melhores.length === 1 ? "Mais econômica: " : "Mais econômicas: ") + nomes;
  comparacao.querySelector("strong").textContent = empate ? moeda.format(menor) + "/" + base :
    numero.format(100 * (maior-menor)/maior) + "% de economia";
  comparacao.querySelector("span").textContent = empate ? " para " + nomes + "." :
    " para a mesma quantidade, comparando com " + calculadas.find(o => o.calculo.custo === maior).nome + ".";
}
const form = document.querySelector("form");
form.addEventListener("input", event => {
  if (!ativa.campo.contains(event.target)) return;
  event.target.setCustomValidity("");
  calcular(false);
});
form.onsubmit = event => {
  event.preventDefault();
  calcular(true);
};
adicionar();
