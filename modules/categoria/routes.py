from typing import List
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session

from database import get_session
from modules.categoria.schemas import CategoriaCreate, CategoriaGasto, CategoriaRead
from modules.categoria.service import (
    atualizar_categoria,
    buscar_categoria,
    criar_categoria,
    deletar_categoria,
    listar_categorias,
    listar_gastos_por_categoria,
    obter_gasto_categoria,
)

router = APIRouter(prefix="/categorias", tags=["Categorias"])


@router.post("/", response_model=CategoriaRead, status_code=201)
def rota_criar_categoria(
    dados: CategoriaCreate,
    session: Session = Depends(get_session),
):
    return criar_categoria(session, dados)


@router.get("/", response_model=List[CategoriaRead])
def rota_listar_categorias(
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return listar_categorias(session, usuario_id=usuario_id)


@router.get("/gastos", response_model=List[CategoriaGasto])
def rota_gastos_por_categoria(
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return listar_gastos_por_categoria(session, usuario_id=usuario_id)


@router.get("/{categoria_id}", response_model=CategoriaRead)
def rota_buscar_categoria(
    categoria_id: int,
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return buscar_categoria(session, categoria_id, usuario_id=usuario_id)


@router.get("/{categoria_id}/gastos", response_model=CategoriaGasto)
def rota_gasto_categoria(
    categoria_id: int,
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return obter_gasto_categoria(session, categoria_id, usuario_id=usuario_id)


@router.put("/{categoria_id}", response_model=CategoriaRead)
def rota_atualizar_categoria(
    categoria_id: int,
    dados: CategoriaCreate,
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return atualizar_categoria(session, categoria_id, dados, usuario_id=usuario_id)


@router.delete("/{categoria_id}")
def rota_deletar_categoria(
    categoria_id: int,
    usuario_id: int = Query(...),
    session: Session = Depends(get_session),
):
    return deletar_categoria(session, categoria_id, usuario_id=usuario_id)