import { UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { obterUrlFotoUsuario } from "../services/usuarioService";

function Header({ title = "Dashboard", subtitle = "" }) {
  const { user } = useAuth();
  const fotoUrl = obterUrlFotoUsuario(user?.foto_url);

  return (
    <header className="header">
      <div className="header-title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="header-info">
        {user ? (
          <div className="user-name-cell">
            <div className="user-avatar">
              {fotoUrl ? (
                <img
                  src={fotoUrl}
                  alt={user.nome}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: "50%",
                  }}
                />
              ) : (
                <UserRound size={16} />
              )}
            </div>
            <span>{user.nome}</span>
          </div>
        ) : (
          <span>Controle financeiro</span>
        )}
      </div>
    </header>
  );
}

export default Header;