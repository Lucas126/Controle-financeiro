import api from "./api";

function normalizarUsuarioId(usuarioId) {
  if (usuarioId === undefined || usuarioId === null || usuarioId === "") {
    return null;
  }
  const numero = Number(usuarioId);
  return Number.isNaN(numero) ? null : numero;
}

function montarParamsUsuario(usuarioId, extras = {}) {
  const params = { ...extras };
  const uid = normalizarUsuarioId(usuarioId);
  if (uid !== null) {
    params.usuario_id = uid;
  }
  return params;
}

export async function listarCategorias(usuarioId = null) {
  const { data } = await api.get("/categorias/", {
    params: montarParamsUsuario(usuarioId),
  });
  return data;
}

export async function criarCategoria({
  nome,
  limite_mensal = null,
  usuario_id = null,
}) {
  const uid = normalizarUsuarioId(usuario_id);

  const payload = {
    nome: nome.trim(),
    limite_mensal:
      limite_mensal !== null && limite_mensal !== ""
        ? Number(limite_mensal)
        : null,
    ...(uid !== null ? { usuario_id: uid } : {}),
  };

  const { data } = await api.post("/categorias/", payload);
  return data;
}

export async function atualizarCategoria(
  id,
  { nome, limite_mensal = null, usuario_id = null }
) {
  const uid = normalizarUsuarioId(usuario_id);

  const payload = {
    nome: nome.trim(),
    limite_mensal:
      limite_mensal !== null && limite_mensal !== ""
        ? Number(limite_mensal)
        : null,
    ...(uid !== null ? { usuario_id: uid } : {}),
  };

  const { data } = await api.put(`/categorias/${id}`, payload, {
    params: montarParamsUsuario(uid),
  });
  return data;
}

export async function excluirCategoria(id, usuarioId = null) {
  const { data } = await api.delete(`/categorias/${id}`, {
    params: montarParamsUsuario(usuarioId),
  });
  return data;
}

export async function listarGastosPorCategoria(usuarioId = null) {
  const { data } = await api.get("/categorias/gastos", {
    params: montarParamsUsuario(usuarioId),
  });
  return data;
}