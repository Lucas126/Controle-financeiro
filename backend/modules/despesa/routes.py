from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session

from database import get_session
from modules.despesa.schemas import DespesaCreate, DespesaRead
from modules.despesa.service import (
    atualizar_despesa,
    criar_despesa,
    deletar_despesa,
    listar_despesas,
)

router = APIRouter(prefix="/despesas", tags=["Despesas"])


@router.post("/", response_model=DespesaRead, status_code=201)
def rota_criar_despesa(dados: DespesaCreate, session: Session = Depends(get_session)):
    return criar_despesa(session, dados)


@router.get("/", response_model=List[DespesaRead])
def rota_listar_despesas(
    usuario_id: Optional[int] = Query(default=None),
    session: Session = Depends(get_session),
):
    return listar_despesas(session, usuario_id=usuario_id)


@router.put("/{despesa_id}", response_model=DespesaRead)
def rota_atualizar_despesa(
    despesa_id: int,
    dados: DespesaCreate,
    session: Session = Depends(get_session),
):
    return atualizar_despesa(session, despesa_id, dados)


@router.delete("/{despesa_id}")
def rota_deletar_despesa(despesa_id: int, session: Session = Depends(get_session)):
    return deletar_despesa(session, despesa_id)