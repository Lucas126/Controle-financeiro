from datetime import datetime, timezone
from typing import List, Optional
from fastapi import HTTPException
from sqlmodel import Session, select

from modules.categoria.models import Categoria
from modules.despesa.models import Despesa
from modules.despesa.schemas import DespesaCreate
from modules.usuario.models import Usuario


def _validar_referencias(
    session: Session, dados: DespesaCreate
) -> tuple[Usuario, Categoria]:
    usuario = session.get(Usuario, dados.usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    categoria = session.get(Categoria, dados.categoria_id)
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")

    return usuario, categoria


def criar_despesa(session: Session, dados: DespesaCreate) -> Despesa:
    _validar_referencias(session, dados)

    despesa = Despesa(
        descricao=dados.descricao,
        valor=dados.valor,
        moeda=dados.moeda,
        data=dados.data,
        usuario_id=dados.usuario_id,
        categoria_id=dados.categoria_id,
    )
    session.add(despesa)
    session.commit()
    session.refresh(despesa)
    return despesa


def listar_despesas(
    session: Session, usuario_id: Optional[int] = None
) -> List[Despesa]:
    stmt = select(Despesa)
    if usuario_id is not None:
        if not session.get(Usuario, usuario_id):
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        stmt = stmt.where(Despesa.usuario_id == usuario_id)
    return session.exec(stmt).all()


def atualizar_despesa(
    session: Session, despesa_id: int, dados: DespesaCreate
) -> Despesa:
    despesa = session.get(Despesa, despesa_id)
    if not despesa:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")

    if despesa.usuario_id != dados.usuario_id:
        raise HTTPException(
            status_code=403, detail="A despesa não pertence ao usuário informado"
        )

    _validar_referencias(session, dados)

    despesa.descricao = dados.descricao
    despesa.valor = dados.valor
    despesa.moeda = dados.moeda
    despesa.data = dados.data
    despesa.categoria_id = dados.categoria_id
    despesa.updated_at = datetime.now(timezone.utc)

    session.add(despesa)
    session.commit()
    session.refresh(despesa)
    return despesa


def deletar_despesa(session: Session, despesa_id: int) -> dict:
    despesa = session.get(Despesa, despesa_id)
    if not despesa:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")
    session.delete(despesa)
    session.commit()
    return {"ok": True}