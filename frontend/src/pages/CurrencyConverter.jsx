import { useState } from "react";
import {
  ArrowDownUp,
  ArrowRightLeft,
  RefreshCw,
  Coins,
} from "lucide-react";
import { converterMoeda } from "../services/cambioService";

const moedas = [
  { codigo: "BRL", nome: "Real brasileiro" },
  { codigo: "USD", nome: "Dólar americano" },
  { codigo: "EUR", nome: "Euro" },
  { codigo: "GBP", nome: "Libra esterlina" },
  { codigo: "JPY", nome: "Iene japonês" },
  { codigo: "CAD", nome: "Dólar canadense" },
  { codigo: "AUD", nome: "Dólar australiano" },
];

function formatarValor(valor, moeda) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: moeda,
  });
}

function formatarDataCotacao(dataIso) {
  if (!dataIso) return null;
  const dataObj = new Date(`${dataIso}T12:00:00`);
  if (Number.isNaN(dataObj.getTime())) return null;
  return dataObj.toLocaleDateString("pt-BR");
}

function CurrencyConverter() {
  const [valor, setValor] = useState("100");
  const [moedaOrigem, setMoedaOrigem] = useState("BRL");
  const [moedaDestino, setMoedaDestino] = useState("USD");

  const [resultado, setResultado] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function converter() {
    const valorNumerico = Number(valor);

    if (!valor || !Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setErro("Informe um valor válido maior que zero.");
      setResultado(null);
      return;
    }

    setErro("");
    setResultado(null);
    setCarregando(true);

    try {
      const dados = await converterMoeda(
        valorNumerico,
        moedaOrigem,
        moedaDestino
      );
      setResultado(dados);
    } catch (erroConsulta) {
      setErro(
        erroConsulta?.message ||
          "Ocorreu um erro ao consultar a cotação. Tente novamente."
      );
    } finally {
      setCarregando(false);
    }
  }

  function inverterMoedas() {
    setMoedaOrigem(moedaDestino);
    setMoedaDestino(moedaOrigem);
    setResultado(null);
    setErro("");
  }

  function atualizarValor(evento) {
    setValor(evento.target.value);
    setResultado(null);
    setErro("");
  }

  const dataFormatada = formatarDataCotacao(resultado?.data);

  return (
    <div className="currency-page">
      <section className="currency-intro">
        <div className="currency-intro-icon">
          <Coins size={23} />
        </div>

        <div>
          <h2>Conversor de moedas</h2>
          <p>
            Consulte cotações e converta valores entre diferentes moedas.
          </p>
        </div>
      </section>

      <section className="currency-card">
        <div className="currency-card-header">
          <div>
            <h2>Realizar conversão</h2>
            <p>Informe o valor e selecione as moedas desejadas.</p>
          </div>

          <ArrowRightLeft size={22} />
        </div>

        <div className="currency-form">
          <div className="currency-field">
            <label htmlFor="valor-conversao">Valor para converter</label>

            <input
              id="valor-conversao"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Digite o valor"
              value={valor}
              onChange={atualizarValor}
            />
          </div>

          <div className="currency-selection">
            <div className="currency-field">
              <label htmlFor="moeda-origem">Moeda de origem</label>

              <select
                id="moeda-origem"
                value={moedaOrigem}
                onChange={(evento) => {
                  setMoedaOrigem(evento.target.value);
                  setResultado(null);
                  setErro("");
                }}
              >
                {moedas.map((moeda) => (
                  <option key={moeda.codigo} value={moeda.codigo}>
                    {moeda.codigo} - {moeda.nome}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="currency-swap-button"
              onClick={inverterMoedas}
              title="Inverter moedas"
              aria-label="Inverter moedas"
            >
              <ArrowDownUp size={20} />
            </button>

            <div className="currency-field">
              <label htmlFor="moeda-destino">Moeda de destino</label>

              <select
                id="moeda-destino"
                value={moedaDestino}
                onChange={(evento) => {
                  setMoedaDestino(evento.target.value);
                  setResultado(null);
                  setErro("");
                }}
              >
                {moedas.map((moeda) => (
                  <option key={moeda.codigo} value={moeda.codigo}>
                    {moeda.codigo} - {moeda.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            className="currency-convert-button"
            onClick={converter}
            disabled={carregando}
          >
            {carregando ? (
              <>
                <RefreshCw size={17} className="currency-loading-icon" />
                Consultando cotação...
              </>
            ) : (
              <>
                Converter valor
                <ArrowRightLeft size={17} />
              </>
            )}
          </button>

          {erro && (
            <div className="currency-error" role="alert">
              {erro}
            </div>
          )}

          {resultado && (
            <div className="currency-result">
              <span className="currency-result-label">
                Resultado da conversão
              </span>

              <h2>{formatarValor(resultado.valorConvertido, moedaDestino)}</h2>

              <p>
                {formatarValor(Number(valor), moedaOrigem)}
                {" = "}
                {formatarValor(resultado.valorConvertido, moedaDestino)}
              </p>

              <div className="currency-rate">
                <span>
                  1 {moedaOrigem} ={" "}
                  {resultado.cotacao.toLocaleString("pt-BR", {
                    maximumFractionDigits: 6,
                  })}{" "}
                  {moedaDestino}
                </span>

                {dataFormatada && <span>Data da cotação: {dataFormatada}</span>}
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="currency-disclaimer">
        As cotações são taxas de referência fornecidas pela Frankfurter API.
        Elas podem diferir das taxas praticadas por instituições financeiras.
      </p>
    </div>
  );
}

export default CurrencyConverter;