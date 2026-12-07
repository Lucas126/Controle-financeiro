import api from "./api";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function obterUrlFotoUsuario(fotoUrl) {
  if (!fotoUrl) return null;
  if (fotoUrl.startsWith("http://") || fotoUrl.startsWith("https://")) {
    return fotoUrl;
  }
  const caminhoLimpo = fotoUrl.startsWith("/") ? fotoUrl : `/${fotoUrl}`;
  return `${API_BASE_URL}${caminhoLimpo}`;
}

export async function listarUsuarios() {
  const { data } = await api.get("/usuarios/");
  return data;
}

export async function criarUsuario({ nome, email, senha }) {
  const { data } = await api.post("/usuarios/", {
    nome: nome.trim(),
    email: email.trim().toLowerCase(),
    senha,
  });
  return data;
}

export async function listarResumoGastosUsuarios() {
  const { data } = await api.get("/usuarios/resumo-gastos");
  return data;
}

export async function uploadFotoUsuario(usuarioId, arquivo) {
  const formData = new FormData();
  formData.append("arquivo", arquivo);

  const { data } = await api.post(`/usuarios/${usuarioId}/foto`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function autenticarUsuario({ email, senha }) {
  const { data } = await api.post("/usuarios/login", {
    email: email.trim().toLowerCase(),
    senha,
  });
  return data;
}

export async function deletarUsuario(usuarioId) {
  await api.delete(`/usuarios/${usuarioId}`);
}


export async function atualizarUsuario(usuarioId, dados) {
  const resposta = await api.put(`/usuarios/${usuarioId}`, dados);
  return resposta.data;
}