import { UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Header({ title = "Dashboard", subtitle = "" }) {
  const { user } = useAuth();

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
              <UserRound size={18} />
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