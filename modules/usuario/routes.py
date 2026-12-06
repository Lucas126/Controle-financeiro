from typing import List
from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlmodel import Session

from database import get_session
from modules.usuario import service
from modules.usuario.schemas import (
    UsuarioCreate,
    UsuarioLogin,
    UsuarioRead,
    UsuarioTotalGasto,
    UsuarioUpdate,
)
from modules.usuario.service import (
    atualizar_usuario,
    autenticar_usuario,
    buscar_usuario,
    criar_usuario,
    listar_resumo_gastos_usuarios,
    listar_usuarios,
    obter_total_gasto_usuario,
    salvar_foto_usuario,
)

router = APIRouter(prefix="/usuarios", tags=["Usuários"])


@router.post("/login", response_model=UsuarioRead)
def rota_login_usuario(dados: UsuarioLogin, session: Session = Depends(get_session)):
    return autenticar_usuario(session, dados)


@router.post("/", response_model=UsuarioRead, status_code=status.HTTP_201_CREATED)
def rota_criar_usuario(dados: UsuarioCreate, session: Session = Depends(get_session)):
    return criar_usuario(session, dados)


@router.get("/", response_model=List[UsuarioRead])
def rota_listar_usuarios(session: Session = Depends(get_session)):
    return listar_usuarios(session)


@router.get("/resumo-gastos", response_model=List[UsuarioTotalGasto])
def rota_resumo_gastos(session: Session = Depends(get_session)):
    return listar_resumo_gastos_usuarios(session)


@router.get("/{usuario_id}", response_model=UsuarioRead)
def rota_buscar_usuario(usuario_id: int, session: Session = Depends(get_session)):
    return buscar_usuario(session, usuario_id)


@router.get("/{usuario_id}/total-gasto", response_model=UsuarioTotalGasto)
def rota_total_gasto_usuario(
    usuario_id: int, session: Session = Depends(get_session)
):
    return obter_total_gasto_usuario(session, usuario_id)


@router.put("/{usuario_id}", response_model=UsuarioRead)
def rota_atualizar_usuario(
    usuario_id: int,
    dados: UsuarioUpdate,
    session: Session = Depends(get_session),
):
    return atualizar_usuario(session, usuario_id, dados)


@router.post("/{usuario_id}/foto", response_model=UsuarioRead)
async def rota_upload_foto(
    usuario_id: int,
    arquivo: UploadFile = File(...),
    session: Session = Depends(get_session),
):
    return await salvar_foto_usuario(session, usuario_id, arquivo)


@router.delete("/{usuario_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_usuario(usuario_id: int, session: Session = Depends(get_session)):
    service.deletar_usuario(session, usuario_id)