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
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Sidebar() {
  const [expanded, setExpanded] = useState(true);

  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Despesas", path: "/despesas", icon: Receipt },
    { name: "Usuários", path: "/usuarios", icon: Users },
    { name: "Conversor", path: "/conversor", icon: ArrowLeftRight },
  ];

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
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