from datetime import datetime, timezone
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from modules.categoria.models import Categoria
from modules.categoria.schemas import CategoriaCreate, CategoriaGasto
from modules.despesa.models import Despesa
from modules.usuario.models import Usuario


def _calcular_gasto_categoria(
    session: Session, categoria: Categoria, usuario_id: Optional[int] = None
) -> CategoriaGasto:
    stmt = select(Despesa).where(Despesa.categoria_id == categoria.id)
    if usuario_id is not None:
        stmt = stmt.where(Despesa.usuario_id == usuario_id)

    despesas = session.exec(stmt).all()
    total = round(sum(item.valor for item in despesas), 2)

    return CategoriaGasto(
        categoria_id=categoria.id,
        nome=categoria.nome,
        limite_mensal=categoria.limite_mensal,
        usuario_id=usuario_id,
        total_gasto=total,
        quantidade_despesas=len(despesas),
    )


def criar_categoria(session: Session, dados: CategoriaCreate) -> Categoria:
    existente = session.exec(
        select(Categoria).where(Categoria.nome.ilike(dados.nome))
    ).first()
    if existente:
        raise HTTPException(
            status_code=400, detail="Já existe uma categoria com esse nome"
        )

    cat = Categoria(nome=dados.nome, limite_mensal=dados.limite_mensal)
    try:
        session.add(cat)
        session.commit()
        session.refresh(cat)
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=400, detail="Já existe uma categoria com esse nome"
        )
    return cat


def listar_categorias(session: Session) -> List[Categoria]:
    return session.exec(select(Categoria)).all()


def buscar_categoria(session: Session, categoria_id: int) -> Categoria:
    cat = session.get(Categoria, categoria_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    return cat


def atualizar_categoria(
    session: Session, categoria_id: int, dados: CategoriaCreate
) -> Categoria:
    cat = buscar_categoria(session, categoria_id)

    duplicada = session.exec(
        select(Categoria).where(
            Categoria.nome.ilike(dados.nome),
            Categoria.id != categoria_id,
        )
    ).first()
    if duplicada:
        raise HTTPException(
            status_code=400, detail="Já existe uma categoria com esse nome"
        )

    cat.nome = dados.nome
    cat.limite_mensal = dados.limite_mensal
    cat.updated_at = datetime.now(timezone.utc)
    try:
        session.add(cat)
        session.commit()
        session.refresh(cat)
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=400, detail="Já existe uma categoria com esse nome"
        )
    return cat


def deletar_categoria(session: Session, categoria_id: int) -> dict:
    cat = buscar_categoria(session, categoria_id)
    session.delete(cat)
    session.commit()
    return {"ok": True}


def listar_gastos_por_categoria(
    session: Session, usuario_id: Optional[int] = None
) -> List[CategoriaGasto]:
    if usuario_id is not None and not session.get(Usuario, usuario_id):
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    categorias = listar_categorias(session)
    return [
        _calcular_gasto_categoria(session, cat, usuario_id=usuario_id)
        for cat in categorias
    ]


def obter_gasto_categoria(
    session: Session, categoria_id: int, usuario_id: Optional[int] = None
) -> CategoriaGasto:
    categoria = buscar_categoria(session, categoria_id)
    if usuario_id is not None and not session.get(Usuario, usuario_id):
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return _calcular_gasto_categoria(session, categoria, usuario_id=usuario_id)