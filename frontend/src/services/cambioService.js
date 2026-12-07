const FRANKFURTER_BASE_URL = "https://api.frankfurter.dev/v2";

export async function buscarCotacao(moedaOrigem, moedaDestino) {
  const origem = String(moedaOrigem || "BRL").trim().toUpperCase();
  const destino = String(moedaDestino || "USD").trim().toUpperCase();

  if (origem === destino) {
    return {
      cotacao: 1,
      data: null,
    };
  }

  const resposta = await fetch(
    `${FRANKFURTER_BASE_URL}/rate/${encodeURIComponent(origem)}/${encodeURIComponent(destino)}`
  );

  if (!resposta.ok) {
    throw new Error("Não foi possível consultar essa cotação na Frankfurter API.");
  }

  const dados = await resposta.json();
  const taxa =
    typeof dados.rate === "number"
      ? dados.rate
      : Number(dados.rates?.[destino]);

  if (!Number.isFinite(taxa) || taxa <= 0) {
    throw new Error("Cotação inválida retornada pela API.");
  }

  return {
    cotacao: taxa,
    data: dados.date || null,
  };
}

export async function converterMoeda(valor, moedaOrigem, moedaDestino) {
  const valorNumerico = Number(valor);
  if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
    throw new Error("Informe um valor válido maior que zero.");
  }

  const { cotacao, data } = await buscarCotacao(moedaOrigem, moedaDestino);
  return {
    valorConvertido: valorNumerico * cotacao,
    cotacao,
    data,
  };
}