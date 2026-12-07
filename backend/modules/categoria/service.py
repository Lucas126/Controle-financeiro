from datetime import datetime, timezone
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from modules.categoria.models import Categoria
from modules.categoria.schemas import CategoriaCreate, CategoriaGasto
from modules.despesa.models import Despesa
from modules.usuario.models import Usuario


def _validar_usuario_existe(session: Session, usuario_id: int) -> Usuario:
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return usuario


def _resolver_usuario_id(
    usuario_id: Optional[int], dados_usuario_id: Optional[int] = None
) -> int:
    uid = usuario_id if usuario_id is not None else dados_usuario_id
    if uid is None:
        raise HTTPException(
            status_code=400,
            detail="É obrigatório informar o usuario_id",
        )
    return uid


def _calcular_gasto_categoria(
    session: Session, categoria: Categoria, usuario_id: int
) -> CategoriaGasto:
    despesas = session.exec(
        select(Despesa).where(
            Despesa.categoria_id == categoria.id,
            Despesa.usuario_id == usuario_id,
        )
    ).all()
    total = round(sum(item.valor for item in despesas), 2)

    return CategoriaGasto(
        categoria_id=categoria.id,
        nome=categoria.nome,
        limite_mensal=categoria.limite_mensal,
        usuario_id=usuario_id,
        total_gasto=total,
        quantidade_despesas=len(despesas),
    )


def criar_categoria(
    session: Session, dados: CategoriaCreate, usuario_id: Optional[int] = None
) -> Categoria:
    uid = _resolver_usuario_id(usuario_id, dados.usuario_id)
    _validar_usuario_existe(session, uid)

    duplicada = session.exec(
        select(Categoria).where(
            Categoria.usuario_id == uid,
            Categoria.nome.ilike(dados.nome),
        )
    ).first()
    if duplicada:
        raise HTTPException(
            status_code=400,
            detail="Você já possui essa categoria cadastrada",
        )

    cat = Categoria(
        nome=dados.nome,
        limite_mensal=dados.limite_mensal,
        usuario_id=uid,
    )
    try:
        session.add(cat)
        session.commit()
        session.refresh(cat)
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=400,
            detail="Já existe uma categoria com esse nome para este usuário",
        )

    return cat


def listar_categorias(
    session: Session, usuario_id: Optional[int] = None
) -> List[Categoria]:
    uid = _resolver_usuario_id(usuario_id)
    _validar_usuario_existe(session, uid)

    return session.exec(
        select(Categoria).where(Categoria.usuario_id == uid)
    ).all()


def buscar_categoria(
    session: Session, categoria_id: int, usuario_id: Optional[int] = None
) -> Categoria:
    uid = _resolver_usuario_id(usuario_id)
    _validar_usuario_existe(session, uid)

    cat = session.get(Categoria, categoria_id)
    if not cat or cat.usuario_id != uid:
        raise HTTPException(
            status_code=404,
            detail="Categoria não encontrada para este usuário",
        )

    return cat


def atualizar_categoria(
    session: Session,
    categoria_id: int,
    dados: CategoriaCreate,
    usuario_id: Optional[int] = None,
) -> Categoria:
    uid = _resolver_usuario_id(usuario_id, dados.usuario_id)
    cat = buscar_categoria(session, categoria_id, usuario_id=uid)

    duplicada = session.exec(
        select(Categoria).where(
            Categoria.usuario_id == uid,
            Categoria.nome.ilike(dados.nome),
            Categoria.id != categoria_id,
        )
    ).first()
    if duplicada:
        raise HTTPException(
            status_code=400,
            detail="Já existe uma categoria com esse nome para este usuário",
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
            status_code=400,
            detail="Já existe uma categoria com esse nome para este usuário",
        )
    return cat


def deletar_categoria(
    session: Session, categoria_id: int, usuario_id: Optional[int] = None
) -> dict:
    uid = _resolver_usuario_id(usuario_id)
    cat = buscar_categoria(session, categoria_id, usuario_id=uid)

    possui_despesa = session.exec(
        select(Despesa).where(
            Despesa.categoria_id == categoria_id,
            Despesa.usuario_id == uid,
        )
    ).first()
    if possui_despesa:
        raise HTTPException(
            status_code=400,
            detail="Apague primeiro as despesas dessa categoria antes de excluí-la.",
        )

    session.delete(cat)
    session.commit()
    return {"ok": True}


def listar_gastos_por_categoria(
    session: Session, usuario_id: Optional[int] = None
) -> List[CategoriaGasto]:
    uid = _resolver_usuario_id(usuario_id)
    categorias = listar_categorias(session, usuario_id=uid)
    return [
        _calcular_gasto_categoria(session, cat, usuario_id=uid)
        for cat in categorias
    ]


def obter_gasto_categoria(
    session: Session, categoria_id: int, usuario_id: Optional[int] = None
) -> CategoriaGasto:
    uid = _resolver_usuario_id(usuario_id)
    categoria = buscar_categoria(session, categoria_id, usuario_id=uid)
    return _calcular_gasto_categoria(session, categoria, usuario_id=uid)