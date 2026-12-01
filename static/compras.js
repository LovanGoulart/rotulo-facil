const produto = document.getElementById("produto");
const limite = document.getElementById("limite");
limite.addEventListener("input", () => limite.setCustomValidity(""));
produto.addEventListener("input", () => produto.setCustomValidity(""));
document.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  const termo = produto.value.trim().replace(/\s+/g, " ");
  if (!termo || /^\.{1,2}$/.test(termo)) {
    produto.setCustomValidity("Digite o nome do produto.");
    produto.reportValidity();
    return;
  }
  let consulta = termo;
  for (const id of ["marca", "modelo", "caracteristicas"]) {
    const valor = document.getElementById(id).value.trim().replace(/\s+/g, " ");
    if (valor && !(" " + consulta.toLowerCase() + " ").includes(" " + valor.toLowerCase() + " ")) {
      consulta += " " + valor;
    }
  }
  const busca = encodeURIComponent(consulta);
  const destino = new URL("https://www.magazinevoce.com.br/magazineinformaticalg/busca/" + busca + "/");
  const valor = limite.value.trim();
  if (valor) {
    const formatoBR = /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(valor);
    const decimal = formatoBR ? valor.replace(/\./g, "").replace(",", ".") : valor;
    const centavos = Math.round(Number(decimal) * 100);
    if (!/^\d+(?:\.\d{1,2})?$/.test(decimal) || !Number.isSafeInteger(centavos) || centavos <= 0) {
      limite.setCustomValidity("Informe um valor maior que zero, como 2.500,00.");
      limite.reportValidity();
      return;
    }
    destino.searchParams.set("filters", "price---0:" + centavos);
  }
  window.location.assign(destino.href);
});
