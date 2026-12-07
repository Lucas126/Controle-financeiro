/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useState } from "react";

const STORAGE_KEY = "financas_user";
const AuthContext = createContext(null);

function lerUsuarioSalvo() {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(lerUsuarioSalvo);

  const authenticated = Boolean(user);

  function login(usuarioData = null) {
    const usuarioNormalizado =
      usuarioData && typeof usuarioData === "object"
        ? usuarioData
        : { nome: "Usuário" };

    setUser(usuarioNormalizado);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarioNormalizado));
    } catch {
      // Ignora erro de armazenamento
    }
  }

  function logout() {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de armazenamento
    }
  }

  const authValue = {
    user,
    authenticated,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}