import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Wallet,
  LayoutDashboard,
  Receipt,
  Users,
  ArrowLeftRight,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Trash2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { deletarUsuario } from "../services/usuarioService";

function Sidebar() {
  const [expanded, setExpanded] = useState(true);
  const [excluindo, setExcluindo] = useState(false);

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
    if (!user?.id || excluindo) return;

    const confirmou = window.confirm(
      "Tem certeza que deseja excluir sua conta? Essa ação não pode ser desfeita."
    );
    if (!confirmou) return;

    setExcluindo(true);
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
    } finally {
      setExcluindo(false);
    }
  }

  function toggleSidebar() {
    setExpanded((previous) => !previous);
  }

  return (
    <aside className={`sidebar ${expanded ? "expanded" : "collapsed"}`}>
      <div className="sidebar-header">
        <Wallet size={25} />

        {expanded && <span>Finanças</span>}

        <button
          type="button"
          className="toggle-button"
          onClick={toggleSidebar}
          title={expanded ? "Recolher menu" : "Expandir menu"}
          aria-label={expanded ? "Recolher menu" : "Expandir menu"}
        >
          {expanded ? (
            <PanelLeftClose size={20} />
          ) : (
            <PanelLeftOpen size={20} />
          )}
        </button>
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
              title={!expanded ? item.name : undefined}
            >
              <Icon size={20} />
              {expanded && <span>{item.name}</span>}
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
            disabled={excluindo}
            title={!expanded ? "Excluir conta" : undefined}
            aria-label="Excluir conta"
          >
            <Trash2 size={20} />
            {expanded && (
              <span>{excluindo ? "Excluindo..." : "Excluir conta"}</span>
            )}
          </button>
        )}

        <button
          type="button"
          className="menu-item logout-button"
          onClick={handleLogout}
          title={!expanded ? "Sair" : undefined}
          aria-label="Sair"
        >
          <LogOut size={20} />
          {expanded && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;