import { useEffect, useState } from "react";
import { User as UserIcon, Mail, Lock, Save } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { atualizarUsuario } from "../services/usuarioService";

function Users() {
  const { user, login } = useAuth();

  const [formulario, setFormulario] = useState({
    nome: "",
    email: "",
    senhaAtual: "",
    senha: "",
    confirmarSenha: "",
  });

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (user) {
      setFormulario((anterior) => ({
        ...anterior,
        nome: user.nome || "",
        email: user.email || "",
      }));
    }
  }, [user]);

  function atualizarFormulario(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  async function salvarAlteracoes(evento) {
    evento.preventDefault();
    setMensagem("");
    setErro("");

    if (!user?.id) {
      setErro("Usuário não identificado.");
      return;
    }

    const nomeLimpo = formulario.nome.trim();
    const emailLimpo = formulario.email.trim().toLowerCase();

    if (!nomeLimpo || !emailLimpo) {
      setErro("Preencha o nome e o e-mail.");
      return;
    }

    const querAlterarSenha = Boolean(
      formulario.senhaAtual || formulario.senha || formulario.confirmarSenha
    );

    if (querAlterarSenha) {
      if (!formulario.senhaAtual) {
        setErro("Informe a senha atual para alterar a senha.");
        return;
      }

      if (!formulario.senha || !formulario.confirmarSenha) {
        setErro("Preencha a nova senha e a confirmação.");
        return;
      }

      if (formulario.senha !== formulario.confirmarSenha) {
        setErro("As senhas não coincidem.");
        return;
      }
    }

    const dadosAtualizados = {
      nome: nomeLimpo,
      email: emailLimpo,
      ...(querAlterarSenha && {
        senha_atual: formulario.senhaAtual,
        senha: formulario.senha,
      }),
    };

    try {
      setSalvando(true);
      const usuarioAtualizado = await atualizarUsuario(user.id, dadosAtualizados);

      login({
        ...user,
        ...usuarioAtualizado,
        nome: usuarioAtualizado?.nome ?? nomeLimpo,
        email: usuarioAtualizado?.email ?? emailLimpo,
      });

      setFormulario((anterior) => ({
        ...anterior,
        nome: usuarioAtualizado?.nome ?? nomeLimpo,
        email: usuarioAtualizado?.email ?? emailLimpo,
        senhaAtual: "",
        senha: "",
        confirmarSenha: "",
      }));

      setMensagem("Dados atualizados com sucesso.");
    } catch (error) {
      const detalhe = error.response?.data?.detail;
      const msgErro = Array.isArray(detalhe)
        ? detalhe[0]?.msg || "Dados inválidos."
        : detalhe || "Não foi possível atualizar os dados.";
      setErro(msgErro);
    } finally {
      setSalvando(false);
    }
  }

  if (!user) {
    return (
      <div className="dashboard">
        <div className="dashboard-card">
          <p className="expenses-empty">Nenhum usuário conectado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <section className="dashboard-card">
        <div className="card-header">
          <div>
            <h3>Meu perfil</h3>
            <p>Atualize as informações da sua conta.</p>
          </div>
        </div>

        <form onSubmit={salvarAlteracoes}>
          <div className="user-form-group">
            <label htmlFor="nome">
              <UserIcon size={14} style={{ marginRight: "6px" }} />
              Nome completo
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              value={formulario.nome}
              onChange={atualizarFormulario}
              maxLength={100}
              required
            />
          </div>

          <div className="user-form-group">
            <label htmlFor="email">
              <Mail size={14} style={{ marginRight: "6px" }} />
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formulario.email}
              onChange={atualizarFormulario}
              required
            />
          </div>

          <div className="user-form-group">
            <label htmlFor="senhaAtual">
              <Lock size={14} style={{ marginRight: "6px" }} />
              Senha atual (obrigatória para trocar senha)
            </label>
            <input
              id="senhaAtual"
              name="senhaAtual"
              type="password"
              placeholder="Digite sua senha atual"
              value={formulario.senhaAtual}
              onChange={atualizarFormulario}
            />
          </div>

          <div className="user-form-group">
            <label htmlFor="senha">
              <Lock size={14} style={{ marginRight: "6px" }} />
              Nova senha (opcional)
            </label>
            <input
              id="senha"
              name="senha"
              type="password"
              placeholder="Digite uma nova senha"
              value={formulario.senha}
              onChange={atualizarFormulario}
            />
          </div>

          <div className="user-form-group">
            <label htmlFor="confirmarSenha">Confirmar nova senha</label>
            <input
              id="confirmarSenha"
              name="confirmarSenha"
              type="password"
              placeholder="Confirme a nova senha"
              value={formulario.confirmarSenha}
              onChange={atualizarFormulario}
            />
          </div>

          {erro && (
            <p style={{ color: "#dc2626", fontSize: "13px" }}>{erro}</p>
          )}

          {mensagem && (
            <p style={{ color: "#3b594a", fontSize: "13px" }}>{mensagem}</p>
          )}

          <div className="user-modal-actions">
            <button
              type="submit"
              className="user-save-button"
              disabled={salvando}
            >
              <Save size={16} />
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Users;