import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { listarUsuarios } from "../services/usuarioService";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setErro("");

    const emailNormalizado = email.trim().toLowerCase();

    if (!emailNormalizado || !senha.trim()) {
      setErro("Preencha e-mail e senha.");
      return;
    }

    setEnviando(true);
    try {
      const usuarios = await listarUsuarios();
      const usuarioEncontrado = usuarios.find(
        (u) => u.email.toLowerCase() === emailNormalizado
      );

      if (!usuarioEncontrado) {
        setErro(
          "Usuário não encontrado. Crie uma conta ou cadastre em Usuários."
        );
        return;
      }

      login(usuarioEncontrado);
      navigate("/", { replace: true });
    } catch (err) {
      const mensagemApi =
        err?.response?.data?.detail ||
        err?.message ||
        "Erro ao conectar com o servidor.";
      setErro(mensagemApi);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <Wallet size={25} />
          </div>

          <h1>Controle Financeiro</h1>
          <p>Organize suas finanças com simplicidade.</p>
        </div>

        <div className="auth-heading">
          <h2>Bem-vindo de volta</h2>
          <p>Entre com seus dados para continuar.</p>
        </div>

        {erro && <div className="currency-error">{erro}</div>}

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={enviando}
          >
            {enviando ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Ainda não possui uma conta? <Link to="/cadastro">Criar conta</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;