from typing import Optional
from pydantic import BaseModel, field_validator


class CategoriaCreate(BaseModel):
    nome: str
    limite_mensal: Optional[float] = None

    @field_validator("nome")
    @classmethod
    def validar_nome(cls, valor: str) -> str:
        limpo = valor.strip()
        if not limpo:
            raise ValueError("O nome da categoria não pode ser vazio")
        return limpo

    @field_validator("limite_mensal")
    @classmethod
    def validar_limite(cls, valor: Optional[float]) -> Optional[float]:
        if valor is not None and valor < 0:
            raise ValueError("O limite mensal não pode ser negativo")
        return valor


class CategoriaRead(BaseModel):
    id: int
    nome: str
    limite_mensal: Optional[float] = None


class CategoriaGasto(BaseModel):
    categoria_id: int
    nome: str
    limite_mensal: Optional[float] = None
    usuario_id: Optional[int] = None
    total_gasto: float
    quantidade_despesas: int