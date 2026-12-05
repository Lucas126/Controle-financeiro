import { Routes, Route, useLocation, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Users from "./pages/Users";
import CurrencyConverter from "./pages/CurrencyConverter";
import Login from "./pages/Login";
import Register from "./pages/Register";

import { useAuth } from "./context/AuthContext";

const pageInfo = {
  "/": {
    title: "Dashboard",
    subtitle: "Visão geral das suas finanças",
  },
  "/despesas": {
    title: "Despesas",
    subtitle: "Gerencie e organize suas despesas",
  },
  "/usuarios": {
    title: "Usuários",
    subtitle: "Gerencie as contas do sistema",
  },
  "/conversor": {
    title: "Conversor de moedas",
    subtitle: "Consulte cotações e converta valores",
  },
};

function App() {
  const location = useLocation();
  const { authenticated } = useAuth();

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/cadastro";

  if (!authenticated && !isAuthPage) {
    return <Navigate to="/login" replace />;
  }

  if (authenticated && isAuthPage) {
    return <Navigate to="/" replace />;
  }

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Register />} />
      </Routes>
    );
  }

  const currentPage = pageInfo[location.pathname] || pageInfo["/"];

  return (
    <div className="app">
      <Sidebar />

      <main className="main-content">
        <Header title={currentPage.title} subtitle={currentPage.subtitle} />

        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/despesas" element={<Expenses />} />
            <Route path="/usuarios" element={<Users />} />
            <Route path="/conversor" element={<CurrencyConverter />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;