from datetime import date
from typing import TYPE_CHECKING, Optional
from sqlmodel import Field, Relationship
from shared.models import TimestampedTable

if TYPE_CHECKING:
    from modules.categoria.models import Categoria
    from modules.usuario.models import Usuario


class Despesa(TimestampedTable, table=True):
    descricao: str
    valor: float = Field(gt=0)
    moeda: str = "BRL"
    data: date
    usuario_id: int = Field(foreign_key="usuario.id")
    categoria_id: int = Field(foreign_key="categoria.id")

    usuario: Optional["Usuario"] = Relationship(back_populates="despesas")
    categoria: Optional["Categoria"] = Relationship(back_populates="despesas")