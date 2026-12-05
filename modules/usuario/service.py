from datetime import datetime, timezone
import hashlib
import os
from typing import List
import uuid
from fastapi import HTTPException, UploadFile
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from modules.despesa.models import Despesa
from modules.usuario.constants import (
    AVATAR_DIR,
    BASE_DIR,
    TAMANHO_MAX_BYTES,
    TIPOS_PERMITIDOS,
)
from modules.usuario.models import Usuario
from modules.usuario.schemas import UsuarioCreate, UsuarioTotalGasto


def _gerar_hash_senha(senha: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac(
        "sha256", senha.encode("utf-8"), salt.encode("utf-8"), 100_000
    )
    return f"{salt}${dk.hex()}"


def _calcular_total_usuario(session: Session, usuario_id: int) -> tuple[float, int]:
    despesas = session.exec(
        select(Despesa).where(Despesa.usuario_id == usuario_id)
    ).all()
    total = round(sum(item.valor for item in despesas), 2)
    return total, len(despesas)


def criar_usuario(session: Session, dados: UsuarioCreate) -> Usuario:
    existente = session.exec(
        select(Usuario).where(Usuario.email == dados.email)
    ).first()
    if existente:
        raise HTTPException(
            status_code=400, detail="Já existe um usuário com este e-mail"
        )

    usuario = Usuario(
        nome=dados.nome,
        email=dados.email,
        senha_hash=_gerar_hash_senha(dados.senha),
        foto_url=dados.foto_url,
    )
    try:
        session.add(usuario)
        session.commit()
        session.refresh(usuario)
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=400, detail="Já existe um usuário com este e-mail"
        )
    return usuario


def listar_usuarios(session: Session) -> List[Usuario]:
    return session.exec(select(Usuario)).all()


def buscar_usuario(session: Session, usuario_id: int) -> Usuario:
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return usuario


def obter_total_gasto_usuario(session: Session, usuario_id: int) -> UsuarioTotalGasto:
    usuario = buscar_usuario(session, usuario_id)
    total, qtd = _calcular_total_usuario(session, usuario.id)
    return UsuarioTotalGasto(
        usuario_id=usuario.id,
        nome=usuario.nome,
        email=usuario.email,
        total_gasto=total,
        quantidade_despesas=qtd,
    )


def listar_resumo_gastos_usuarios(session: Session) -> List[UsuarioTotalGasto]:
    usuarios = listar_usuarios(session)
    resumo: List[UsuarioTotalGasto] = []
    for usuario in usuarios:
        total, qtd = _calcular_total_usuario(session, usuario.id)
        resumo.append(
            UsuarioTotalGasto(
                usuario_id=usuario.id,
                nome=usuario.nome,
                email=usuario.email,
                total_gasto=total,
                quantidade_despesas=qtd,
            )
        )
    return resumo


async def salvar_foto_usuario(
    session: Session, usuario_id: int, arquivo: UploadFile
) -> Usuario:
    usuario = buscar_usuario(session, usuario_id)

    if arquivo.content_type not in TIPOS_PERMITIDOS:
        raise HTTPException(
            status_code=400,
            detail="Formato inválido. Envie uma imagem JPG, PNG ou WEBP.",
        )

    conteudo = await arquivo.read()
    if len(conteudo) > TAMANHO_MAX_BYTES:
        raise HTTPException(
            status_code=400, detail="A imagem deve ter no máximo 2 MB."
        )

    AVATAR_DIR.mkdir(parents=True, exist_ok=True)

    if usuario.foto_url:
        caminho_antigo = BASE_DIR / usuario.foto_url.lstrip("/")
        if caminho_antigo.exists():
            caminho_antigo.unlink()

    extensao = TIPOS_PERMITIDOS[arquivo.content_type]
    nome_arquivo = f"{uuid.uuid4().hex}{extensao}"
    caminho_destino = AVATAR_DIR / nome_arquivo
    caminho_destino.write_bytes(conteudo)

    usuario.foto_url = f"/uploads/avatars/{nome_arquivo}"
    usuario.updated_at = datetime.now(timezone.utc)
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario