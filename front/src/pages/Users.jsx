import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Upload,
  X,
  Users as UsersIcon,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  criarUsuario,
  listarResumoGastosUsuarios,
  listarUsuarios,
  obterUrlFotoUsuario,
  uploadFotoUsuario,
} from "../services/usuarioService";

const formularioInicial = {
  nome: "",
  email: "",
  senha: "",
  foto: null,
};

function formatarBRL(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor || 0));
}

function Users() {
  const [usuarios, setUsuarios] = useState([]);
  const [resumoGastos, setResumoGastos] = useState({});
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [salvando, setSalvando] = useState(false);

  async function carregarDados() {
    setCarregando(true);
    setErro("");
    try {
      const [listaUsers, resumos] = await Promise.all([
        listarUsuarios(),
        listarResumoGastosUsuarios(),
      ]);
      setUsuarios(listaUsers);

      const mapaGastos = {};
      for (const item of resumos) {
        mapaGastos[item.usuario_id] = item.total_gasto;
      }
      setResumoGastos(mapaGastos);
    } catch (err) {
      setErro(
        err?.response?.data?.detail || err?.message || "Erro ao carregar usuários."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const usuariosFiltrados = usuarios.filter(
    (usuario) =>
      usuario.nome.toLowerCase().includes(busca.toLowerCase()) ||
      usuario.email.toLowerCase().includes(busca.toLowerCase())
  );

  const totalGeralGasto = Object.values(resumoGastos).reduce(
    (acc, val) => acc + Number(val || 0),
    0
  );

  function fecharModal() {
    setModalAberto(false);
    setFormulario(formularioInicial);
  }

  function abrirCadastro() {
    setFormulario(formularioInicial);
    setModalAberto(true);
  }

  function atualizarFormulario(evento) {
    const { name, value, files } = evento.target;
    if (name === "foto") {
      setFormulario((anterior) => ({
        ...anterior,
        foto: files?.[0] || null,
      }));
      return;
    }
    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  async function salvarUsuario(evento) {
    evento.preventDefault();
    setErro("");

    const nomeNormalizado = formulario.nome.trim();
    const emailNormalizado = formulario.email.trim().toLowerCase();

    if (!nomeNormalizado || !emailNormalizado || formulario.senha.length < 4) {
      alert("Preencha nome, e-mail e senha (mínimo 4 caracteres).");
      return;
    }

    setSalvando(true);
    try {
      const novoUsuario = await criarUsuario({
        nome: nomeNormalizado,
        email: emailNormalizado,
        senha: formulario.senha,
      });

      if (formulario.foto) {
        await uploadFotoUsuario(novoUsuario.id, formulario.foto);
      }

      await carregarDados();
      fecharModal();
    } catch (err) {
      setErro(
        err?.response?.data?.detail ||
          err?.message ||
          "Erro ao cadastrar usuário."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function handleTrocarFotoLinha(usuarioId, evento) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;

    setErro("");
    try {
      await uploadFotoUsuario(usuarioId, arquivo);
      await carregarDados();
    } catch (err) {
      setErro(
        err?.response?.data?.detail || err?.message || "Erro ao enviar foto."
      );
    }
  }

  return (
    <div className="users-page">
      {erro && <div className="currency-error">{erro}</div>}

      <section className="users-summary">
        <div className="users-summary-icon">
          <UsersIcon size={22} />
        </div>

        <div className="users-summary-item">
          <span>Total de usuários</span>
          <h2>{usuarios.length}</h2>
        </div>

        <div className="users-summary-divider" />

        <div className="users-summary-icon">
          <Wallet size={22} />
        </div>

        <div className="users-summary-item">
          <span>Total gasto (todos os usuários)</span>
          <h2>{formatarBRL(totalGeralGasto)}</h2>
        </div>
      </section>

      <section className="users-list-section">
        <div className="users-toolbar">
          <div>
            <h2>Usuários cadastrados</h2>
            <p>Contas registradas no backend e gasto acumulado.</p>
          </div>

          <button
            type="button"
            className="user-add-button"
            onClick={abrirCadastro}
          >
            <Plus size={18} />
            Novo usuário
          </button>
        </div>

        <div className="users-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por nome ou e-mail..."
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>E-mail</th>
                <th>Total gasto</th>
                <th>Foto</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="4" className="users-empty">
                    Carregando usuários...
                  </td>
                </tr>
              ) : usuariosFiltrados.length > 0 ? (
                usuariosFiltrados.map((usuario) => {
                  const fotoUrl = obterUrlFotoUsuario(usuario.foto_url);
                  const gasto = resumoGastos[usuario.id] ?? 0;

                  return (
                    <tr key={usuario.id}>
                      <td>
                        <div className="user-name-cell">
                          <div className="user-avatar">
                            {fotoUrl ? (
                              <img
                                src={fotoUrl}
                                alt={usuario.nome}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                  borderRadius: "50%",
                                }}
                              />
                            ) : (
                              <UserRound size={18} />
                            )}
                          </div>
                          <span>{usuario.nome}</span>
                        </div>
                      </td>

                      <td>{usuario.email}</td>

                      <td>
                        <span className="user-profile">
                          {formatarBRL(gasto)}
                        </span>
                      </td>

                      <td>
                        <label
                          className="user-action-button"
                          title="Enviar ou trocar foto"
                          style={{ display: "inline-flex", cursor: "pointer" }}
                        >
                          <Upload size={17} />
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={(e) => handleTrocarFotoLinha(usuario.id, e)}
                          />
                        </label>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" className="users-empty">
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalAberto && (
        <div className="user-modal-overlay" onClick={fecharModal}>
          <div
            className="user-modal"
            onClick={(evento) => evento.stopPropagation()}
          >
            <div className="user-modal-header">
              <div>
                <h2>Novo usuário</h2>
                <p>Preencha os dados para criar a conta no backend.</p>
              </div>

              <button
                type="button"
                className="user-close-button"
                aria-label="Fechar modal"
                onClick={fecharModal}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarUsuario}>
              <div className="user-form-group">
                <label htmlFor="nome">Nome completo</label>
                <input
                  id="nome"
                  name="nome"
                  type="text"
                  placeholder="Digite o nome do usuário"
                  value={formulario.nome}
                  onChange={atualizarFormulario}
                  maxLength={100}
                  required
                />
              </div>

              <div className="user-form-group">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="exemplo@email.com"
                  value={formulario.email}
                  onChange={atualizarFormulario}
                  maxLength={150}
                  required
                />
              </div>

              <div className="user-form-group">
                <label htmlFor="senha">Senha</label>
                <input
                  id="senha"
                  name="senha"
                  type="password"
                  placeholder="Mínimo 4 caracteres"
                  value={formulario.senha}
                  onChange={atualizarFormulario}
                  minLength={4}
                  required
                />
              </div>

              <div className="user-form-group">
                <label htmlFor="foto">Foto de perfil (opcional)</label>
                <input
                  id="foto"
                  name="foto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={atualizarFormulario}
                />
              </div>

              <div className="user-modal-actions">
                <button
                  type="button"
                  className="user-cancel-button"
                  onClick={fecharModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="user-save-button"
                  disabled={salvando}
                >
                  {salvando ? "Salvando..." : "Cadastrar usuário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Users;