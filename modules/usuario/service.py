import hashlib
from pathlib import Path
from typing import List
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlmodel import Session, select

from modules.usuario.models import Usuario
from modules.usuario.schemas import (
    UsuarioCreate,
    UsuarioLogin,
    UsuarioTotalGasto,
    UsuarioUpdate,
)

UPLOAD_DIR = Path("uploads/usuarios")
EXTENSOES_PERMITIDAS = {".jpg", ".jpeg", ".png", ".webp"}


def gerar_hash_senha(senha: str) -> str:
    return hashlib.sha256(senha.encode("utf-8")).hexdigest()


def verificar_senha(senha_plana: str, senha_hash: str) -> bool:
    if not senha_hash:
        return False
    return gerar_hash_senha(senha_plana) == senha_hash


def criar_usuario(session: Session, dados: UsuarioCreate) -> Usuario:
    email_normalizado = dados.email.strip().lower()

    usuario_existente = session.exec(
        select(Usuario).where(Usuario.email == email_normalizado)
    ).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Já existe um usuário cadastrado com este e-mail.",
        )

    usuario = Usuario(
        nome=dados.nome.strip(),
        email=email_normalizado,
        senha_hash=gerar_hash_senha(dados.senha),
    )

    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


def autenticar_usuario(session: Session, dados: UsuarioLogin) -> Usuario:
    email_normalizado = dados.email.strip().lower()

    usuario = session.exec(
        select(Usuario).where(Usuario.email == email_normalizado)
    ).first()

    if not usuario or not verificar_senha(dados.senha, usuario.senha_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos.",
        )

    return usuario


def criar_ou_autenticar_usuario(session: Session, dados: UsuarioCreate) -> Usuario:
    email_normalizado = dados.email.strip().lower()

    usuario_existente = session.exec(
        select(Usuario).where(Usuario.email == email_normalizado)
    ).first()

    if usuario_existente:
        if not verificar_senha(dados.senha, usuario_existente.senha_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="E-mail ou senha inválidos.",
            )
        return usuario_existente

    usuario = Usuario(
        nome=dados.nome.strip(),
        email=email_normalizado,
        senha_hash=gerar_hash_senha(dados.senha),
    )

    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


def listar_usuarios(session: Session) -> List[Usuario]:
    return session.exec(select(Usuario)).all()


def buscar_usuario(session: Session, usuario_id: int) -> Usuario:
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )
    return usuario


def obter_total_gasto_usuario(session: Session, usuario_id: int) -> UsuarioTotalGasto:
    usuario = buscar_usuario(session, usuario_id)

    despesas = getattr(usuario, "despesas", []) or []
    total_gasto = float(sum(getattr(item, "valor", 0) or 0 for item in despesas))

    return UsuarioTotalGasto(
        usuario_id=usuario.id,
        nome=usuario.nome,
        email=usuario.email,
        total_gasto=total_gasto,
        quantidade_despesas=len(despesas),
    )


def listar_resumo_gastos_usuarios(session: Session) -> List[UsuarioTotalGasto]:
    usuarios = listar_usuarios(session)
    return [obter_total_gasto_usuario(session, usuario.id) for usuario in usuarios]


def atualizar_usuario(
    session: Session, usuario_id: int, dados: UsuarioUpdate
) -> Usuario:
    usuario = buscar_usuario(session, usuario_id)

    if dados.email is not None:
        email_normalizado = dados.email.strip().lower()
        outro_usuario = session.exec(
            select(Usuario).where(
                Usuario.email == email_normalizado, Usuario.id != usuario_id
            )
        ).first()
        if outro_usuario:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Já existe um usuário cadastrado com este e-mail.",
            )
        usuario.email = email_normalizado

    if dados.nome is not None:
        nome_limpo = dados.nome.strip()
        if not nome_limpo:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="O nome de usuário não pode ficar em branco.",
            )
        usuario.nome = nome_limpo

    if dados.senha is not None:
        if not dados.senha_atual or not verificar_senha(
            dados.senha_atual, usuario.senha_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Senha atual incorreta.",
            )
        usuario.senha_hash = gerar_hash_senha(dados.senha)

    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


async def salvar_foto_usuario(
    session: Session, usuario_id: int, arquivo: UploadFile
) -> Usuario:
    usuario = buscar_usuario(session, usuario_id)

    extensao = Path(arquivo.filename or "").suffix.lower()
    if extensao not in EXTENSOES_PERMITIDAS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato de imagem inválido. Use JPG, JPEG, PNG ou WEBP.",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    nome_arquivo = f"{usuario_id}_{uuid4().hex}{extensao}"
    caminho_arquivo = UPLOAD_DIR / nome_arquivo

    conteudo = await arquivo.read()
    caminho_arquivo.write_bytes(conteudo)

    usuario.foto_url = f"/uploads/usuarios/{nome_arquivo}"
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


def deletar_usuario(session: Session, usuario_id: int) -> None:
    usuario = buscar_usuario(session, usuario_id)
    session.delete(usuario)
    session.commit()