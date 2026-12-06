import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Receipt,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  atualizarDespesa,
  criarDespesa,
  excluirDespesaApi,
  excluirTodasDespesasApi,
  listarDespesas,
} from "../services/despesaService";
import {
  atualizarCategoria,
  criarCategoria,
  excluirCategoria,
  listarCategorias,
} from "../services/categoriaService";
import { converterMoeda } from "../services/cambioService";

const MOEDA_BASE = "BRL";

const formularioInicial = {
  descricao: "",
  categoria_id: "",
  valor: "",
  moeda: "BRL",
  data: "",
};

function formatarMoeda(valor, moeda = "BRL") {
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: moeda || "BRL",
    }).format(Number(valor || 0));
  } catch {
    return `${moeda || "BRL"} ${Number(valor || 0).toFixed(2)}`;
  }
}

function formatarData(data) {
  if (!data) return "-";
  const partes = String(data).split("-");
  if (partes.length !== 3) return data;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

function extrairNumeroConvertido(resposta, valorFallback) {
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
  return valorFallback;
}

function extrairTaxaUnitaria(resposta) {
  if (!resposta || typeof resposta !== "object") return null;
  const candidatos = [resposta.taxa, resposta.rate, resposta.cotacao];
  for (const c of candidatos) {
    const n = Number(c);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function Expenses() {
  const { user } = useAuth();
  const usuarioId = user?.id ? Number(user.id) : null;

  const [despesas, setDespesas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [calculandoTotal, setCalculandoTotal] = useState(false);
  const [totalDespesasBRL, setTotalDespesasBRL] = useState(0);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [excluindoTodas, setExcluindoTodas] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [despesaEditando, setDespesaEditando] = useState(null);
  const [formulario, setFormulario] = useState({ ...formularioInicial });

  const [novaCategoriaNome, setNovaCategoriaNome] = useState("");
  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const [excluindoCategoria, setExcluindoCategoria] = useState(false);

  const [editandoCategoriaNome, setEditandoCategoriaNome] = useState("");
  const [salvandoCategoriaNome, setSalvandoCategoriaNome] = useState(false);

  async function carregarTudo(idUsuario) {
    setCarregando(true);
    setErro("");
    try {
      const [listaDespesas, listaCategorias] = await Promise.all([
        listarDespesas(idUsuario),
        listarCategorias(idUsuario),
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
    carregarTudo(usuarioId);
  }, [usuarioId]);

  useEffect(() => {
    let ativo = true;

    async function calcularTotalEmBRL() {
      if (!Array.isArray(despesas) || despesas.length === 0) {
        if (ativo) {
          setTotalDespesasBRL(0);
          setCalculandoTotal(false);
        }
        return;
      }

      if (ativo) setCalculandoTotal(true);

      const cacheTaxas = new Map();

      const valoresEmBRL = await Promise.all(
        despesas.map(async (despesa) => {
          const valor = Number(despesa.valor || 0);
          const moedaOrigem = String(despesa.moeda || MOEDA_BASE).toUpperCase();

          if (!Number.isFinite(valor) || valor === 0) return 0;
          if (moedaOrigem === MOEDA_BASE) return valor;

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
              return valor * taxa;
            }

            const convertido = await converterMoeda(
              valor,
              moedaOrigem,
              MOEDA_BASE
            );
            return extrairNumeroConvertido(convertido, valor);
          } catch {
            return valor;
          }
        })
      );

      if (ativo) {
        const soma = valoresEmBRL.reduce(
          (acc, atual) => acc + Number(atual || 0),
          0
        );
        setTotalDespesasBRL(soma);
        setCalculandoTotal(false);
      }
    }

    calcularTotalEmBRL();

    return () => {
      ativo = false;
    };
  }, [despesas]);

  const mapaCategorias = Object.fromEntries(
    categorias.map((c) => [String(c.id), c.nome])
  );

  const categoriaSelecionadaTemDespesa = despesas.some(
    (despesa) =>
      Number(despesa.categoria_id) === Number(formulario.categoria_id)
  );

  useEffect(() => {
    if (!modalAberto) return;

    if (
      !formulario.categoria_id &&
      categorias.length > 0 &&
      despesaEditando === null
    ) {
      setFormulario((anterior) => ({
        ...anterior,
        categoria_id: String(categorias[0].id),
      }));
    }

    const encontrada = categorias.find(
      (c) => String(c.id) === String(formulario.categoria_id)
    );
    setEditandoCategoriaNome(encontrada ? encontrada.nome : "");
  }, [modalAberto, formulario.categoria_id, categorias, despesaEditando]);

  const despesasFiltradas = despesas.filter((despesa) => {
    const nomeCat = (
      mapaCategorias[String(despesa.categoria_id)] || ""
    ).toLowerCase();
    const termo = busca.toLowerCase();
    return (
      String(despesa.descricao || "")
        .toLowerCase()
        .includes(termo) || nomeCat.includes(termo)
    );
  });

  function obterCategoriaPadraoId() {
    if (categorias.length > 0) return String(categorias[0].id);
    return "";
  }

  function fecharModal() {
    setModalAberto(false);
    setDespesaEditando(null);
    setNovaCategoriaNome("");
    setEditandoCategoriaNome("");
    setFormulario({ ...formularioInicial });
  }

  function abrirCadastro() {
    setDespesaEditando(null);
    setNovaCategoriaNome("");
    setFormulario({
      ...formularioInicial,
      categoria_id: obterCategoriaPadraoId(),
    });
    setModalAberto(true);
  }

  function abrirEdicao(despesa) {
    setDespesaEditando(despesa.id);
    setNovaCategoriaNome("");
    setFormulario({
      descricao: despesa.descricao,
      categoria_id: String(despesa.categoria_id),
      valor: String(despesa.valor),
      moeda: despesa.moeda || "BRL",
      data: despesa.data,
    });
    setModalAberto(true);
  }

  function atualizarFormulario(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  async function handleCriarCategoriaRapida() {
    const nomeLimpo = novaCategoriaNome.trim();
    if (!nomeLimpo) return;

    if (!usuarioId) {
      setErro("Usuário não identificado para criar a categoria.");
      return;
    }

    setCriandoCategoria(true);
    setErro("");
    try {
      const criada = await criarCategoria({
        nome: nomeLimpo,
        usuario_id: usuarioId,
      });
      setCategorias((anteriores) => [...anteriores, criada]);
      setFormulario((anterior) => ({
        ...anterior,
        categoria_id: String(criada.id),
      }));
      setNovaCategoriaNome("");
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Não foi possível criar a categoria.";
      setErro(msg);
    } finally {
      setCriandoCategoria(false);
    }
  }

  async function handleRenomearCategoria() {
    const categoriaIdSelecionada = formulario.categoria_id;
    const nomeLimpo = editandoCategoriaNome.trim();
    if (!categoriaIdSelecionada || !nomeLimpo) return;

    if (!usuarioId) {
      setErro("Usuário não identificado para renomear a categoria.");
      return;
    }

    const categoriaAtual = categorias.find(
      (c) => String(c.id) === String(categoriaIdSelecionada)
    );

    setSalvandoCategoriaNome(true);
    setErro("");
    try {
      const atualizada = await atualizarCategoria(
        categoriaIdSelecionada,
        {
          nome: nomeLimpo,
          limite_mensal: categoriaAtual?.limite_mensal ?? null,
          usuario_id: usuarioId,
        },
        usuarioId
      );

      setCategorias((anteriores) =>
        anteriores.map((c) =>
          String(c.id) === String(categoriaIdSelecionada)
            ? { ...c, ...atualizada, nome: atualizada?.nome || nomeLimpo }
            : c
        )
      );
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Não foi possível renomear a categoria.";
      setErro(msg);
    } finally {
      setSalvandoCategoriaNome(false);
    }
  }

  function removerCategoriaDoEstadoLocal(categoriaIdSelecionada) {
    const restantes = categorias.filter(
      (c) => String(c.id) !== String(categoriaIdSelecionada)
    );
    const proximoId = restantes.length > 0 ? String(restantes[0].id) : "";

    setCategorias(restantes);
    setFormulario((anterior) => ({
      ...anterior,
      categoria_id:
        String(anterior.categoria_id) === String(categoriaIdSelecionada)
          ? proximoId
          : anterior.categoria_id,
    }));
  }

  async function handleExcluirCategoria() {
    const categoriaIdSelecionada = formulario.categoria_id;
    if (!categoriaIdSelecionada) return;

    if (!usuarioId) {
      setErro("Usuário não identificado para remover a categoria.");
      return;
    }

    const temDespesaVinculada = despesas.some(
      (despesa) =>
        Number(despesa.categoria_id) === Number(categoriaIdSelecionada)
    );
    if (temDespesaVinculada) {
      setErro(
        "Apague primeiro as despesas dessa categoria antes de excluí-la."
      );
      return;
    }

    const nomeCategoria =
      mapaCategorias[String(categoriaIdSelecionada)] || "esta categoria";

    const confirmar = window.confirm(
      `Deseja realmente apagar a categoria "${nomeCategoria}" para o seu usuário?`
    );
    if (!confirmar) return;

    setExcluindoCategoria(true);
    setErro("");
    try {
      await excluirCategoria(categoriaIdSelecionada, usuarioId);
      removerCategoriaDoEstadoLocal(categoriaIdSelecionada);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        removerCategoriaDoEstadoLocal(categoriaIdSelecionada);
      }

      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Não foi possível apagar a categoria.";
      setErro(msg);
    } finally {
      setExcluindoCategoria(false);
    }
  }

  async function salvarDespesa(evento) {
    evento.preventDefault();
    setErro("");

    const descricao = formulario.descricao.trim();
    const valor = Number(formulario.valor);
    const categoriaId = Number(formulario.categoria_id);

    if (!descricao || !Number.isFinite(valor) || valor <= 0) {
      window.alert("Informe uma descrição e um valor válido.");
      return;
    }

    if (!categoriaId) {
      window.alert("Selecione ou crie uma categoria.");
      return;
    }

    const payload = {
      descricao,
      valor,
      moeda: formulario.moeda || "BRL",
      data: formulario.data,
      categoria_id: categoriaId,
      ...(usuarioId ? { usuario_id: usuarioId } : {}),
    };

    setSalvando(true);
    try {
      if (despesaEditando !== null) {
        await atualizarDespesa(despesaEditando, payload);
      } else {
        await criarDespesa(payload);
      }
      await carregarTudo(usuarioId);
      fecharModal();
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao salvar despesa.";
      setErro(msg);
    } finally {
      setSalvando(false);
    }
  }

  async function excluirDespesa(id) {
    const confirmar = window.confirm(
      "Deseja realmente excluir esta despesa?"
    );
    if (!confirmar) return;

    setErro("");
    try {
      await excluirDespesaApi(id);
      await carregarTudo(usuarioId);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao excluir despesa.";
      setErro(msg);
    }
  }

  async function excluirTodasDespesas() {
    if (despesas.length === 0 || excluindoTodas) return;

    const confirmar = window.confirm(
      `Deseja realmente excluir TODAS as ${despesas.length} despesas? Essa ação não pode ser desfeita.`
    );
    if (!confirmar) return;

    setExcluindoTodas(true);
    setErro("");
    try {
      await excluirTodasDespesasApi(despesas);
      await carregarTudo(usuarioId);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao excluir todas as despesas.";
      setErro(msg);
    } finally {
      setExcluindoTodas(false);
    }
  }

  return (
    <div className="expenses-page">
      {erro && <div className="currency-error">{erro}</div>}

      <section className="expenses-summary">
        <div className="expenses-summary-icon">
          <Receipt size={22} />
        </div>

        <div>
          <span>Total de despesas</span>
          <h2>{despesas.length}</h2>
        </div>

        <div className="expenses-summary-divider" />

        <div>
          <span>Valor total registrado (em BRL)</span>
          <h2>
            {calculandoTotal ? "..." : formatarMoeda(totalDespesasBRL, MOEDA_BASE)}
          </h2>
        </div>
      </section>

      <section className="expenses-list-section">
        <div className="expenses-toolbar">
          <div>
            <h2>Suas despesas</h2>
            <p>Consulte e organize seus lançamentos financeiros.</p>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            {despesas.length > 0 && (
              <button
                type="button"
                className="expense-cancel-button"
                style={{ color: "#dc2626", borderColor: "#fecaca" }}
                onClick={excluirTodasDespesas}
                disabled={excluindoTodas || carregando}
              >
                <Trash2 size={18} />
                {excluindoTodas ? "Apagando..." : "Apagar todas"}
              </button>
            )}

            <button
              type="button"
              className="expense-add-button"
              onClick={abrirCadastro}
              disabled={excluindoTodas}
            >
              <Plus size={18} />
              Nova despesa
            </button>
          </div>
        </div>

        <div className="expenses-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por descrição ou categoria..."
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <div className="expenses-table-container">
          <table className="expenses-table">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Data</th>
                <th>Valor</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="5" className="expenses-empty">
                    Carregando despesas...
                  </td>
                </tr>
              ) : despesasFiltradas.length > 0 ? (
                despesasFiltradas.map((despesa) => (
                  <tr key={despesa.id}>
                    <td className="expense-description">
                      {despesa.descricao}
                    </td>

                    <td>
                      <span className="expense-category">
                        {mapaCategorias[String(despesa.categoria_id)] ||
                          `Categoria #${despesa.categoria_id}`}
                      </span>
                    </td>

                    <td>{formatarData(despesa.data)}</td>

                    <td className="expense-value">
                      {formatarMoeda(despesa.valor, despesa.moeda)}
                    </td>

                    <td>
                      <div className="expense-actions">
                        <button
                          type="button"
                          className="expense-action-button"
                          title="Editar despesa"
                          aria-label={`Editar ${despesa.descricao}`}
                          onClick={() => abrirEdicao(despesa)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className="expense-action-button delete"
                          title="Excluir despesa"
                          aria-label={`Excluir ${despesa.descricao}`}
                          onClick={() => excluirDespesa(despesa.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="expenses-empty">
                    Nenhuma despesa encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalAberto && (
        <div className="expense-modal-overlay" onClick={fecharModal}>
          <div
            className="expense-modal"
            onClick={(evento) => evento.stopPropagation()}
          >
            <div className="expense-modal-header">
              <div>
                <h2>
                  {despesaEditando !== null
                    ? "Editar despesa"
                    : "Nova despesa"}
                </h2>
                <p>Preencha os dados da despesa e escolha uma categoria.</p>
              </div>

              <button
                type="button"
                className="expense-close-button"
                onClick={fecharModal}
                aria-label="Fechar formulário"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarDespesa}>
              <div className="expense-form-group">
                <label htmlFor="descricao">Descrição</label>
                <input
                  id="descricao"
                  name="descricao"
                  type="text"
                  placeholder="Ex.: Compra no supermercado"
                  value={formulario.descricao}
                  onChange={atualizarFormulario}
                  required
                  maxLength={100}
                />
              </div>

              <div className="expense-form-group">
                <label htmlFor="categoria_id">Categoria</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <select
                    id="categoria_id"
                    name="categoria_id"
                    value={formulario.categoria_id}
                    onChange={atualizarFormulario}
                    required
                    style={{ flex: 1 }}
                  >
                    <option value="">Selecione uma categoria</option>
                    {categorias.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nome}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="expense-cancel-button"
                    style={{ color: "#dc2626", borderColor: "#fecaca" }}
                    disabled={
                      !formulario.categoria_id ||
                      excluindoCategoria ||
                      categoriaSelecionadaTemDespesa
                    }
                    onClick={handleExcluirCategoria}
                    title={
                      categoriaSelecionadaTemDespesa
                        ? "Categoria possui despesas vinculadas"
                        : "Apagar categoria selecionada"
                    }
                    aria-label="Apagar categoria selecionada"
                  >
                    <Trash2 size={16} />
                    {excluindoCategoria ? "Apagando..." : "Apagar"}
                  </button>
                </div>
              </div>

              {formulario.categoria_id && (
                <div className="expense-form-group">
                  <label htmlFor="renomearCategoria">
                    Renomear categoria selecionada
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      id="renomearCategoria"
                      type="text"
                      placeholder="Novo nome da categoria"
                      value={editandoCategoriaNome}
                      onChange={(e) => setEditandoCategoriaNome(e.target.value)}
                    />
                    <button
                      type="button"
                      className="expense-cancel-button"
                      disabled={
                        salvandoCategoriaNome || !editandoCategoriaNome.trim()
                      }
                      onClick={handleRenomearCategoria}
                    >
                      {salvandoCategoriaNome ? "Salvando..." : "Salvar nome"}
                    </button>
                  </div>
                </div>
              )}

              <div className="expense-form-group">
                <label htmlFor="novaCategoria">
                  Adicionar nova categoria (opcional)
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    id="novaCategoria"
                    type="text"
                    placeholder="Ex.: Alimentação"
                    value={novaCategoriaNome}
                    onChange={(e) => setNovaCategoriaNome(e.target.value)}
                  />
                  <button
                    type="button"
                    className="expense-cancel-button"
                    disabled={criandoCategoria}
                    onClick={handleCriarCategoriaRapida}
                  >
                    {criandoCategoria ? "Adicionando..." : "Criar"}
                  </button>
                </div>
              </div>

              <div className="expense-form-row">
                <div className="expense-form-group">
                  <label htmlFor="valor">Valor</label>
                  <input
                    id="valor"
                    name="valor"
                    type="number"
                    placeholder="0,00"
                    value={formulario.valor}
                    onChange={atualizarFormulario}
                    min="0.01"
                    step="0.01"
                    required
                  />
                </div>

                <div className="expense-form-group">
                  <label htmlFor="moeda">Moeda</label>
                  <select
                    id="moeda"
                    name="moeda"
                    value={formulario.moeda}
                    onChange={atualizarFormulario}
                  >
                    <option value="BRL">BRL</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>

                <div className="expense-form-group">
                  <label htmlFor="data">Data</label>
                  <input
                    id="data"
                    name="data"
                    type="date"
                    value={formulario.data}
                    onChange={atualizarFormulario}
                    required
                  />
                </div>
              </div>

              <div className="expense-modal-actions">
                <button
                  type="button"
                  className="expense-cancel-button"
                  onClick={fecharModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="expense-save-button"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : despesaEditando !== null
                      ? "Salvar alterações"
                      : "Cadastrar despesa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;