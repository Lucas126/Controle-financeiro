import { NavLink, useNavigate } from "react-router-dom";

import {
  Wallet,
  LayoutDashboard,
  Receipt,
  Users,
  ArrowLeftRight,
  LogOut,
  Trash2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { deletarUsuario } from "../services/usuarioService";

function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Despesas", path: "/despesas", icon: Receipt },
    { name: "Meu perfil", path: "/usuarios", icon: Users },
    { name: "Conversor", path: "/conversor", icon: ArrowLeftRight },
  ];

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  async function handleExcluirConta() {
    if (!user?.id) return;

    const confirmou = window.confirm(
      "Tem certeza que deseja excluir sua conta? Essa ação não pode ser desfeita."
    );

    if (!confirmou) return;

    try {
      await deletarUsuario(user.id);
      logout();
      navigate("/login", { replace: true });
    } catch (err) {
      const mensagem =
        err?.response?.data?.detail ||
        err?.message ||
        "Não foi possível excluir a conta.";

      alert(mensagem);
    }
  }

  return (
    <aside className="sidebar expanded">
      <div className="sidebar-header">
        <Wallet size={25} />
        <span>Finanças</span>
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {user?.id && (
          <button
            type="button"
            className="menu-item delete-account-button"
            onClick={handleExcluirConta}
          >
            <Trash2 size={20} />
            <span>Excluir conta</span>
          </button>
        )}

        <button
          type="button"
          className="menu-item logout-button"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;