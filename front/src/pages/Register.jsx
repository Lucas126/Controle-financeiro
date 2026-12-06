import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { criarUsuario } from "../services/usuarioService";

function extrairMensagemErro(err, fallback) {
  const detalhe = err?.response?.data?.detail;
  if (Array.isArray(detalhe)) {
    return detalhe[0]?.msg || fallback;
  }
  if (typeof detalhe === "string" && detalhe.trim()) {
    return detalhe;
  }
  return err?.message || fallback;
}

function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();
    setErro("");

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (!nomeLimpo || !emailLimpo) {
      setErro("Preencha nome e e-mail.");
      return;
    }

    if (!emailLimpo.includes("@") || !emailLimpo.includes(".")) {
      setErro("Informe um e-mail válido.");
      return;
    }

    if (senha.length < 4) {
      setErro("A senha deve ter pelo menos 4 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setEnviando(true);
    try {
      const usuarioCriado = await criarUsuario({
        nome: nomeLimpo,
        email: emailLimpo,
        senha,
      });

      if (!usuarioCriado) {
        setErro("Resposta inválida do servidor ao criar conta.");
        return;
      }

      login(usuarioCriado);
      navigate("/", { replace: true });
    } catch (err) {
      setErro(extrairMensagemErro(err, "Não foi possível criar a conta."));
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
          <h2>Crie sua conta</h2>
          <p>Preencha os dados para começar.</p>
        </div>

        {erro && <div className="currency-error">{erro}</div>}

        <form onSubmit={handleRegister} className="auth-form">
          <div className="auth-field">
            <label htmlFor="nome">Nome completo</label>
            <input
              id="nome"
              type="text"
              placeholder="Seu nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              placeholder="Mínimo de 4 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              minLength={4}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirmarSenha">Confirmar senha</label>
            <input
              id="confirmarSenha"
              type="password"
              placeholder="Digite a senha novamente"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={enviando}
          >
            {enviando ? "Criando conta..." : "Criar conta"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Já possui uma conta? <Link to="/login">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;