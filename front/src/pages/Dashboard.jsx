import { useEffect, useState } from "react";
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  Wallet,
  ReceiptText,
  House,
  ChartNoAxesCombined,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { listarDespesas } from "../services/despesaService";
import {
  listarCategorias,
  listarGastosPorCategoria,
} from "../services/categoriaService";
import { listarUsuarios } from "../services/usuarioService";

const PALETA_CORES = [
  "#253B32",
  "#78917F",
  "#B7C9B9",
  "#DCE6DD",
  "#4A6B5C",
  "#96AE9D",
];

const formatarMoeda = (valor, moeda = "BRL") => {
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: moeda || "BRL",
    }).format(Number(valor || 0));
  } catch {
    return `${moeda || "BRL"} ${Number(valor || 0).toFixed(2)}`;
  }
};

function formatarData(data) {
  if (!data) return "-";
  const partes = String(data).split("-");
  if (partes.length !== 3) return data;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

function Dashboard() {
  const { user } = useAuth();

  const [despesas, setDespesas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [gastosCategorias, setGastosCategorias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [filtroUsuarioId, setFiltroUsuarioId] = useState(
    user?.id ? String(user.id) : ""
  );
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  async function carregarDashboard(usuarioIdSelecionado) {
    setCarregando(true);
    setErro("");
    const idNumerico = usuarioIdSelecionado
      ? Number(usuarioIdSelecionado)
      : null;

    try {
      const [listaDespesas, listaCategorias, resumoCats, listaUsuarios] =
        await Promise.all([
          listarDespesas(idNumerico),
          listarCategorias(),
          listarGastosPorCategoria(idNumerico),
          listarUsuarios(),
        ]);

      setDespesas(listaDespesas);
      setCategorias(listaCategorias);
      setGastosCategorias(resumoCats);
      setUsuarios(listaUsuarios);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao carregar dados do dashboard.";
      setErro(msg);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDashboard(filtroUsuarioId);
  }, [filtroUsuarioId]);

  const mapaCategorias = Object.fromEntries(
    categorias.map((c) => [c.id, c.nome])
  );

  const dadosCategorias = gastosCategorias
    .filter((item) => Number(item.total_gasto || 0) > 0)
    .map((item, indice) => ({
      id: item.categoria_id,
      nome: item.nome,
      valor: Number(item.total_gasto || 0),
      quantidade: Number(item.quantidade_despesas || 0),
      cor: PALETA_CORES[indice % PALETA_CORES.length],
    }));

  const totalDespesas = despesas.reduce(
    (total, item) => total + Number(item.valor || 0),
    0
  );

  const quantidadeDespesas = despesas.length;

  const maiorCategoria =
    dadosCategorias.length > 0
      ? dadosCategorias.reduce(
          (maior, atual) => (atual.valor > maior.valor ? atual : maior),
          dadosCategorias[0]
        )
      : null;

  const mediaDespesas =
    quantidadeDespesas > 0 ? totalDespesas / quantidadeDespesas : 0;

  const despesasRecentes = [...despesas]
    .sort(
      (a, b) =>
        String(b.data).localeCompare(String(a.data)) || b.id - a.id
    )
    .slice(0, 5);

  const indicadores = [
    {
      titulo: "Total de despesas",
      valor: formatarMoeda(totalDespesas),
      descricao: filtroUsuarioId ? "Usuário selecionado" : "Todos os usuários",
      icone: Wallet,
    },
    {
      titulo: "Quantidade de despesas",
      valor: quantidadeDespesas,
      descricao: "Lançamentos registrados",
      icone: ReceiptText,
    },
    {
      titulo: "Maior categoria",
      valor: maiorCategoria?.nome ?? "Nenhuma",
      descricao: formatarMoeda(maiorCategoria?.valor ?? 0),
      icone: House,
    },
    {
      titulo: "Média por despesa",
      valor: formatarMoeda(mediaDespesas),
      descricao: "Valor médio por item",
      icone: ChartNoAxesCombined,
    },
  ];

  return (
    <div className="dashboard">
      {erro && <div className="currency-error">{erro}</div>}

      {usuarios.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "10px",
          }}
        >
          <label
            htmlFor="filtro-usuario-dashboard"
            style={{ fontSize: "13px", color: "var(--color-muted)" }}
          >
            Filtrar por usuário:
          </label>
          <select
            id="filtro-usuario-dashboard"
            value={filtroUsuarioId}
            onChange={(e) => setFiltroUsuarioId(e.target.value)}
            style={{
              height: "38px",
              padding: "0 12px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "var(--color-white)",
              color: "var(--color-primary)",
              fontSize: "13px",
            }}
          >
            <option value="">Todos os usuários</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </div>
      )}

      <section className="dashboard-stats">
        {indicadores.map((item) => {
          const Icon = item.icone;

          return (
            <div className="stat-card" key={item.titulo}>
              <div className="stat-card-top">
                <span>{item.titulo}</span>
                <Icon size={20} />
              </div>

              <h2>{carregando ? "..." : item.valor}</h2>

              <p>{item.descricao}</p>
            </div>
          );
        })}
      </section>

      <section className="dashboard-content">
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h3>Despesas por categoria</h3>
              <p>Distribuição dos gastos registrados</p>
            </div>

            <span className="period-label">
              {filtroUsuarioId ? "Filtrado" : "Geral"}
            </span>
          </div>

          {dadosCategorias.length > 0 ? (
            <div className="chart-container">
              <div className="chart-visual">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={dadosCategorias}
                      dataKey="valor"
                      nameKey="nome"
                      innerRadius="62%"
                      outerRadius="85%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {dadosCategorias.map((item) => (
                        <Cell key={item.nome} fill={item.cor} />
                      ))}
                    </Pie>

                    <Tooltip formatter={(valor) => formatarMoeda(valor)} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-legend">
                {dadosCategorias.map((item) => (
                  <div className="legend-item" key={item.nome}>
                    <span
                      className="legend-color"
                      style={{ backgroundColor: item.cor }}
                    />

                    <span className="legend-name">{item.nome}</span>

                    <strong>{formatarMoeda(item.valor)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="expenses-empty">
              {carregando
                ? "Carregando categorias..."
                : "Nenhuma categoria com gastos registrados."}
            </p>
          )}
        </div>

        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h3>Despesas recentes</h3>
              <p>Últimos registros adicionados</p>
            </div>
          </div>

          <div className="recent-expenses">
            {carregando ? (
              <p className="expenses-empty">Carregando despesas...</p>
            ) : despesasRecentes.length > 0 ? (
              despesasRecentes.map((despesa) => (
                <div className="expense-item" key={despesa.id}>
                  <div className="expense-info">
                    <strong>{despesa.descricao}</strong>
                    <span>
                      {mapaCategorias[despesa.categoria_id] ||
                        `Categoria #${despesa.categoria_id}`}{" "}
                      · {formatarData(despesa.data)}
                    </span>
                  </div>

                  <strong className="expense-value">
                    {formatarMoeda(despesa.valor, despesa.moeda)}
                  </strong>
                </div>
              ))
            ) : (
              <p className="expenses-empty">
                Nenhuma despesa cadastrada ainda.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;