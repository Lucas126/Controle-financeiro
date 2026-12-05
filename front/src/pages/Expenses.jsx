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
  listarDespesas,
} from "../services/despesaService";
import {
  criarCategoria,
  listarCategorias,
} from "../services/categoriaService";
import { listarUsuarios } from "../services/usuarioService";

const formularioInicial = {
  descricao: "",
  categoria_id: "",
  usuario_id: "",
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

function Expenses() {
  const { user } = useAuth();

  const [despesas, setDespesas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [despesaEditando, setDespesaEditando] = useState(null);
  const [formulario, setFormulario] = useState({ ...formularioInicial });

  const [novaCategoriaNome, setNovaCategoriaNome] = useState("");
  const [criandoCategoria, setCriandoCategoria] = useState(false);

  async function carregarTudo() {
    setCarregando(true);
    setErro("");
    try {
      const [listaDespesas, listaCategorias, listaUsuarios] =
        await Promise.all([
          listarDespesas(),
          listarCategorias(),
          listarUsuarios(),
        ]);
      setDespesas(listaDespesas);
      setCategorias(listaCategorias);
      setUsuarios(listaUsuarios);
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
    carregarTudo();
  }, []);

  const mapaCategorias = Object.fromEntries(
    categorias.map((c) => [c.id, c.nome])
  );
  const mapaUsuarios = Object.fromEntries(
    usuarios.map((u) => [u.id, u.nome])
  );

  const despesasFiltradas = despesas.filter((despesa) => {
    const nomeCat = (mapaCategorias[despesa.categoria_id] || "").toLowerCase();
    const nomeUsr = (mapaUsuarios[despesa.usuario_id] || "").toLowerCase();
    const termo = busca.toLowerCase();
    return (
      despesa.descricao.toLowerCase().includes(termo) ||
      nomeCat.includes(termo) ||
      nomeUsr.includes(termo)
    );
  });

  const totalDespesas = despesas.reduce(
    (total, despesa) => total + Number(despesa.valor || 0),
    0
  );

  function obterUsuarioPadraoId() {
    if (user?.id) return String(user.id);
    if (usuarios.length > 0) return String(usuarios[0].id);
    return "";
  }

  function obterCategoriaPadraoId() {
    if (categorias.length > 0) return String(categorias[0].id);
    return "";
  }

  function fecharModal() {
    setModalAberto(false);
    setDespesaEditando(null);
    setNovaCategoriaNome("");
    setFormulario({ ...formularioInicial });
  }

  function abrirCadastro() {
    setDespesaEditando(null);
    setNovaCategoriaNome("");
    setFormulario({
      ...formularioInicial,
      categoria_id: obterCategoriaPadraoId(),
      usuario_id: obterUsuarioPadraoId(),
    });
    setModalAberto(true);
  }

  function abrirEdicao(despesa) {
    setDespesaEditando(despesa.id);
    setNovaCategoriaNome("");
    setFormulario({
      descricao: despesa.descricao,
      categoria_id: String(despesa.categoria_id),
      usuario_id: String(despesa.usuario_id),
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

    setCriandoCategoria(true);
    setErro("");
    try {
      const criada = await criarCategoria({ nome: nomeLimpo });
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

  async function salvarDespesa(evento) {
    evento.preventDefault();
    setErro("");

    const descricao = formulario.descricao.trim();
    const valor = Number(formulario.valor);
    const categoriaId = Number(formulario.categoria_id);
    const usuarioId = Number(formulario.usuario_id);

    if (!descricao || !Number.isFinite(valor) || valor <= 0) {
      window.alert("Informe uma descrição e um valor válido.");
      return;
    }

    if (!categoriaId) {
      window.alert("Selecione ou crie uma categoria.");
      return;
    }

    if (!usuarioId) {
      window.alert("Selecione um usuário.");
      return;
    }

    const payload = {
      descricao,
      valor,
      moeda: formulario.moeda || "BRL",
      data: formulario.data,
      usuario_id: usuarioId,
      categoria_id: categoriaId,
    };

    setSalvando(true);
    try {
      if (despesaEditando !== null) {
        await atualizarDespesa(despesaEditando, payload);
      } else {
        await criarDespesa(payload);
      }
      await carregarTudo();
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
      await carregarTudo();
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao excluir despesa.";
      setErro(msg);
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
          <span>Valor total registrado</span>
          <h2>{formatarMoeda(totalDespesas)}</h2>
        </div>
      </section>

      <section className="expenses-list-section">
        <div className="expenses-toolbar">
          <div>
            <h2>Suas despesas</h2>
            <p>Consulte e organize seus lançamentos financeiros.</p>
          </div>

          <button
            type="button"
            className="expense-add-button"
            onClick={abrirCadastro}
          >
            <Plus size={18} />
            Nova despesa
          </button>
        </div>

        <div className="expenses-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por descrição, categoria ou usuário..."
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
                <th>Usuário</th>
                <th>Data</th>
                <th>Valor</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="6" className="expenses-empty">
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
                        {mapaCategorias[despesa.categoria_id] ||
                          `Categoria #${despesa.categoria_id}`}
                      </span>
                    </td>

                    <td>
                      {mapaUsuarios[despesa.usuario_id] ||
                        `Usuário #${despesa.usuario_id}`}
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
                  <td colSpan="6" className="expenses-empty">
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
                <p>Lançamento único vinculado a usuário e categoria.</p>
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

              <div className="expense-form-row">
                <div className="expense-form-group">
                  <label htmlFor="categoria_id">Categoria</label>
                  <select
                    id="categoria_id"
                    name="categoria_id"
                    value={formulario.categoria_id}
                    onChange={atualizarFormulario}
                    required
                  >
                    <option value="">Selecione uma categoria</option>
                    {categorias.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="expense-form-group">
                  <label htmlFor="usuario_id">Usuário</label>
                  <select
                    id="usuario_id"
                    name="usuario_id"
                    value={formulario.usuario_id}
                    onChange={atualizarFormulario}
                    required
                  >
                    <option value="">Selecione um usuário</option>
                    {usuarios.map((usuario) => (
                      <option key={usuario.id} value={usuario.id}>
                        {usuario.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="expense-form-group">
                <label htmlFor="novaCategoria">
                  Nova categoria compartilhada (opcional)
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