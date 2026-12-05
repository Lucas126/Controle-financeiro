import api from "./api";

export async function listarCategorias() {
  const { data } = await api.get("/categorias/");
  return data;
}

export async function criarCategoria({ nome, limite_mensal = null }) {
  const { data } = await api.post("/categorias/", {
    nome: nome.trim(),
    limite_mensal: limite_mensal ? Number(limite_mensal) : null,
  });
  return data;
}

export async function listarGastosPorCategoria(usuarioId = null) {
  const params = usuarioId ? { usuario_id: usuarioId } : {};
  const { data } = await api.get("/categorias/gastos", { params });
  return data;
}