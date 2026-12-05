from typing import Optional
from pydantic import BaseModel, field_validator


class UsuarioCreate(BaseModel):
    nome: str
    email: str
    senha: str
    foto_url: Optional[str] = None

    @field_validator("nome", "email")
    @classmethod
    def validar_texto_obrigatorio(cls, valor: str) -> str:
        limpo = valor.strip()
        if not limpo:
            raise ValueError("Campo obrigatório não pode ser vazio")
        return limpo

    @field_validator("email")
    @classmethod
    def normalizar_email(cls, valor: str) -> str:
        email_limpo = valor.strip().lower()
        if "@" not in email_limpo or "." not in email_limpo.split("@")[-1]:
            raise ValueError("Informe um e-mail válido")
        return email_limpo

    @field_validator("senha")
    @classmethod
    def validar_senha(cls, valor: str) -> str:
        if len(valor) < 4:
            raise ValueError("A senha deve ter pelo menos 4 caracteres")
        return valor


class UsuarioRead(BaseModel):
    id: int
    nome: str
    email: str
    foto_url: Optional[str] = None


class UsuarioTotalGasto(BaseModel):
    usuario_id: int
    nome: str
    email: str
    total_gasto: float
    quantidade_despesas: int