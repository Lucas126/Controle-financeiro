import api from "./api";

export async function listarDespesas(usuarioId = null) {
  const params = usuarioId ? { usuario_id: usuarioId } : {};
  const { data } = await api.get("/despesas/", { params });
  return data;
}

export async function criarDespesa({
  descricao,
  valor,
  moeda = "BRL",
  data: dataDespesa,
  usuario_id,
  categoria_id,
}) {
  const { data } = await api.post("/despesas/", {
    descricao: descricao.trim(),
    valor: Number(valor),
    moeda: (moeda || "BRL").trim().toUpperCase(),
    data: dataDespesa,
    usuario_id: Number(usuario_id),
    categoria_id: Number(categoria_id),
  });
  return data;
}

export async function atualizarDespesa(
  despesaId,
  { descricao, valor, moeda = "BRL", data: dataDespesa, usuario_id, categoria_id }
) {
  const { data } = await api.put(`/despesas/${despesaId}`, {
    descricao: descricao.trim(),
    valor: Number(valor),
    moeda: (moeda || "BRL").trim().toUpperCase(),
    data: dataDespesa,
    usuario_id: Number(usuario_id),
    categoria_id: Number(categoria_id),
  });
  return data;
}

export async function excluirDespesaApi(despesaId) {
  const { data } = await api.delete(`/despesas/${despesaId}`);
  return data;
}

export async function excluirTodasDespesasApi(despesas) {
  const resultados = await Promise.allSettled(
    despesas.map((despesa) => excluirDespesaApi(despesa.id))
  );

  const falhas = resultados.filter((r) => r.status === "rejected");
  if (falhas.length > 0) {
    throw new Error(`Não foi possível excluir ${falhas.length} despesa(s).`);
  }
}