from datetime import date
from pydantic import BaseModel, field_validator


class DespesaCreate(BaseModel):
    descricao: str
    valor: float
    moeda: str = "BRL"
    data: date
    usuario_id: int
    categoria_id: int

    @field_validator("descricao")
    @classmethod
    def validar_descricao(cls, valor: str) -> str:
        limpo = valor.strip()
        if not limpo:
            raise ValueError("A descrição da despesa não pode ser vazia")
        return limpo

    @field_validator("valor")
    @classmethod
    def validar_valor(cls, valor: float) -> float:
        if valor <= 0:
            raise ValueError("O valor da despesa deve ser maior que zero")
        return valor

    @field_validator("moeda")
    @classmethod
    def validar_moeda(cls, valor: str) -> str:
        moeda_limpa = valor.strip().upper()
        if len(moeda_limpa) != 3:
            raise ValueError("A moeda deve ter 3 letras (ex.: BRL, USD, EUR)")
        return moeda_limpa


class DespesaRead(BaseModel):
    id: int
    descricao: str
    valor: float
    moeda: str
    data: date
    usuario_id: int
    categoria_id: int