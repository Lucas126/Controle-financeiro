import { useEffect, useMemo, useState } from "react";

import {
  ReceiptText,
  Filter,
  Tag,
  Calendar
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from "recharts";

import { useAuth } from "../context/AuthContext";
import { listarDespesas } from "../services/despesaService";
import { listarCategorias } from "../services/categoriaService";
import { converterMoeda } from "../services/cambioService";

const MOEDA_BASE = "BRL";

const CORES_GRAFICO = [
  "#253b32",
  "#78917f",
  "#a8b9aa",
  "#c6d2c7",
  "#526b5b",
  "#dce5dc",
  "#899e8c"
];

const formatarMoeda = (valor, moeda = MOEDA_BASE) => {
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: moeda || MOEDA_BASE,
    }).format(Number(valor || 0));
  } catch {
    return `${moeda || MOEDA_BASE} ${Number(valor || 0).toFixed(2)}`;
  }
};

function formatarData(data) {
  if (!data) return "-";

  const partes = String(data).slice(0, 10).split("-");

  if (partes.length !== 3) return data;

  const [ano, mes, dia] = partes;

  return `${dia}/${mes}/${ano}`;
}

function extrairNumeroConvertido(resposta) {
  if (typeof resposta === "number" && Number.isFinite(resposta)) {
    return resposta;
  }

  if (resposta && typeof resposta === "object") {
    const candidatos = [
      resposta.valorConvertido,
      resposta.valor_convertido,
      resposta.converted,
      resposta.result,
      resposta.amount,
      resposta.valor,
    ];

    for (const c of candidatos) {
      const n = Number(c);

      if (Number.isFinite(n)) return n;
    }
  }

  return null;
}

function extrairTaxaUnitaria(resposta) {
  if (!resposta || typeof resposta !== "object") return null;

  const candidatos = [
    resposta.taxa,
    resposta.rate,
    resposta.cotacao
  ];

  for (const c of candidatos) {
    const n = Number(c);

    if (Number.isFinite(n) && n > 0) return n;
  }

  return null;
}

function Dashboard() {
  const { user } = useAuth();

  const usuarioId = user?.id ? Number(user.id) : null;

  const [despesas, setDespesas] = useState([]);
  const [despesasConvertidas, setDespesasConvertidas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("TODAS");
  const [carregando, setCarregando] = useState(true);
  const [calculandoTotais, setCalculandoTotais] = useState(false);
  const [erro, setErro] = useState("");
  const [erroConversao, setErroConversao] = useState("");

  async function carregarDados(idUsuario) {
    if (!idUsuario) {
      setDespesas([]);
      setDespesasConvertidas([]);
      setCategorias([]);
      setErro("");
      setErroConversao("");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const [listaDespesas, listaCategorias] = await Promise.all([
        listarDespesas(idUsuario),
        listarCategorias(),
      ]);

      setDespesas(Array.isArray(listaDespesas) ? listaDespesas : []);
      setCategorias(Array.isArray(listaCategorias) ? listaCategorias : []);

    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao carregar despesas.";

      setErro(msg);

    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados(usuarioId);
  }, [usuarioId]);

  useEffect(() => {
    let ativo = true;

    async function converterDespesasParaBRL() {
      if (!Array.isArray(despesas) || despesas.length === 0) {
        if (ativo) {
          setDespesasConvertidas([]);
          setErroConversao("");
          setCalculandoTotais(false);
        }

        return;
      }

      if (ativo) {
        setCalculandoTotais(true);
        setErroConversao("");
      }

      const cacheTaxas = new Map();
      let houveFalha = false;

      const itensProcessados = await Promise.all(
        despesas.map(async (despesa) => {
          const valorOriginal = Number(despesa.valor ?? 0);

          const moedaOrigem = String(
            despesa.moeda || MOEDA_BASE
          ).toUpperCase();

          if (!Number.isFinite(valorOriginal)) {
            houveFalha = true;

            return {
              ...despesa,
              valorBRL: null
            };
          }

          if (valorOriginal === 0 || moedaOrigem === MOEDA_BASE) {
            return {
              ...despesa,
              valorBRL: valorOriginal
            };
          }

          const chaveCache = `${moedaOrigem}_${MOEDA_BASE}`;

          try {
            let taxa = cacheTaxas.get(chaveCache);

            if (taxa === undefined) {
              const cotacaoUnitaria = await converterMoeda(
                1,
                moedaOrigem,
                MOEDA_BASE
              );

              taxa = extrairTaxaUnitaria(cotacaoUnitaria);

              if (taxa) {
                cacheTaxas.set(chaveCache, taxa);
              }
            }

            if (taxa) {
              return {
                ...despesa,
                valorBRL: valorOriginal * taxa
              };
            }

            const convertido = await converterMoeda(
              valorOriginal,
              moedaOrigem,
              MOEDA_BASE
            );

            const valorConvertido = extrairNumeroConvertido(convertido);

            if (valorConvertido === null) {
              houveFalha = true;

              return {
                ...despesa,
                valorBRL: null
              };
            }

            return {
              ...despesa,
              valorBRL: valorConvertido
            };

          } catch {
            houveFalha = true;

            return {
              ...despesa,
              valorBRL: null
            };
          }
        })
      );

      if (ativo) {
        setDespesasConvertidas(itensProcessados);

        setErroConversao(
          houveFalha
            ? "Não foi possível converter uma ou mais despesas estrangeiras para BRL. Elas foram desconsideradas do total."
            : ""
        );

        setCalculandoTotais(false);
      }
    }

    converterDespesasParaBRL();

    return () => {
      ativo = false;
    };
  }, [despesas]);

  const mapaCategorias = useMemo(
    () =>
      Object.fromEntries(
        categorias.map((c) => [String(c.id), c.nome])
      ),
    [categorias]
  );

  const obterNomeCategoria = (categoriaId) =>
    mapaCategorias[String(categoriaId)] || `Categoria #${categoriaId}`;

  // Agrupa as despesas de acordo com suas categorias
  const dadosGrafico = useMemo(() => {
    const totaisPorCategoria = {};

    despesasConvertidas.forEach((despesa) => {
      if (
        typeof despesa.valorBRL !== "number" ||
        !Number.isFinite(despesa.valorBRL)
      ) {
        return;
      }

      const nomeCategoria = obterNomeCategoria(despesa.categoria_id);

      totaisPorCategoria[nomeCategoria] =
        (totaisPorCategoria[nomeCategoria] || 0) + despesa.valorBRL;
    });

    return Object.entries(totaisPorCategoria).map(
      ([categoria, total]) => ({
        categoria,
        total
      })
    );
  }, [despesasConvertidas, mapaCategorias]);

  const despesasFiltradas = useMemo(() => {
    if (categoriaSelecionada === "TODAS") {
      return despesasConvertidas;
    }

    return despesasConvertidas.filter(
      (despesa) =>
        String(despesa.categoria_id) === String(categoriaSelecionada)
    );
  }, [despesasConvertidas, categoriaSelecionada]);

  const totalFiltradoBRL = useMemo(
    () =>
      despesasFiltradas.reduce(
        (acc, despesa) =>
          typeof despesa.valorBRL === "number"
            ? acc + despesa.valorBRL
            : acc,
        0
      ),
    [despesasFiltradas]
  );

  const nomeCategoriaAtiva =
    categoriaSelecionada === "TODAS"
      ? "Todas as categorias"
      : obterNomeCategoria(categoriaSelecionada);

  const exibindoCarregamento = carregando || calculandoTotais;

  return (
    <div className="dashboard">

      {erro && (
        <div className="currency-error" role="alert">
          {erro}
        </div>
      )}

      {!erro && erroConversao && (
        <div className="currency-error" role="alert">
          {erroConversao}
        </div>
      )}

      {/* Indicador de despesas */}
      <section className="dashboard-stats">
        <div className="stat-card">

          <div className="stat-card-top">
            <span>
              {categoriaSelecionada === "TODAS"
                ? "Gasto total (em BRL)"
                : `Total em ${nomeCategoriaAtiva} (em BRL)`}
            </span>

            <ReceiptText size={20} />
          </div>

          <h2>
            {exibindoCarregamento
              ? "..."
              : formatarMoeda(totalFiltradoBRL, MOEDA_BASE)}
          </h2>

          <p>
            {carregando
              ? "Carregando..."
              : `${despesasFiltradas.length} ${
                  despesasFiltradas.length === 1
                    ? "despesa"
                    : "despesas"
                } no filtro`}
          </p>

        </div>
      </section>

      {/* Despesas por categoria */}
      <section className="dashboard-card">

        <div className="card-header">

          <div>
            <h3>Despesas por categoria</h3>
            <p>
              Selecione uma categoria para filtrar os lançamentos
            </p>
          </div>

          <div
            className="expense-form-group"
            style={{ minWidth: "220px", margin: 0 }}
          >
            <label
              htmlFor="filtro-categoria-dashboard"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <Filter size={15} />
              Categoria
            </label>

            <select
              id="filtro-categoria-dashboard"
              value={categoriaSelecionada}
              onChange={(e) => setCategoriaSelecionada(e.target.value)}
            >
              <option value="TODAS">
                Todas as categorias
              </option>

              {categorias.map((categoria) => (
                <option
                  key={categoria.id}
                  value={String(categoria.id)}
                >
                  {categoria.nome}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Gráfico de despesas por categoria */}
        <div
          style={{
            width: "100%",
            height: "320px",
            marginBottom: "25px"
          }}
        >
          {exibindoCarregamento ? (
            <p className="expenses-empty">
              Carregando gráfico...
            </p>
          ) : dadosGrafico.length > 0 ? (

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>

                <Pie
                  data={dadosGrafico}
                  dataKey="total"
                  nameKey="categoria"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={3}
                  label={({ categoria, percent }) =>
                    `${categoria} ${(percent * 100).toFixed(1)}%`
                  }
                >

                  {dadosGrafico.map((entrada, index) => (
                    <Cell
                      key={entrada.categoria}
                      fill={
                        CORES_GRAFICO[
                          index % CORES_GRAFICO.length
                        ]
                      }
                    />
                  ))}

                </Pie>

                <Tooltip
                  formatter={(valor) => [
                    formatarMoeda(valor, MOEDA_BASE),
                    "Total"
                  ]}
                />

                <Legend />

              </PieChart>
            </ResponsiveContainer>

          ) : (
            <p className="expenses-empty">
              Não existem despesas suficientes para gerar o gráfico.
            </p>
          )}
        </div>

        {/* Tabela de despesas */}
        <div className="expenses-table-container">

          <table className="expenses-table">

            <thead>
              <tr>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Data</th>
                <th>Valor</th>
              </tr>
            </thead>

            <tbody>

              {carregando ? (

                <tr>
                  <td colSpan="4" className="expenses-empty">
                    Carregando despesas...
                  </td>
                </tr>

              ) : despesasFiltradas.length > 0 ? (

                despesasFiltradas.map((despesa, index) => (
                  <tr
                    key={
                      despesa.id ??
                      `${despesa.descricao}-${index}`
                    }
                  >

                    <td className="expense-description">
                      {despesa.descricao}
                    </td>

                    <td>
                      <span className="expense-category">
                        <Tag
                          size={13}
                          style={{ marginRight: "4px" }}
                        />

                        {obterNomeCategoria(despesa.categoria_id)}
                      </span>
                    </td>

                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Calendar size={13} />
                        {formatarData(despesa.data)}
                      </span>
                    </td>

                    <td className="expense-value">
                      {formatarMoeda(
                        despesa.valor,
                        despesa.moeda
                      )}
                    </td>

                  </tr>
                ))

              ) : (

                <tr>
                  <td colSpan="4" className="expenses-empty">
                    Nenhuma despesa encontrada para {nomeCategoriaAtiva}.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}

export default Dashboard;