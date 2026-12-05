from typing import TYPE_CHECKING, List, Optional
from sqlmodel import Field, Relationship
from shared.models import TimestampedTable

if TYPE_CHECKING:
    from modules.despesa.models import Despesa


class Categoria(TimestampedTable, table=True):
    nome: str = Field(unique=True, index=True)
    limite_mensal: Optional[float] = None

    despesas: List["Despesa"] = Relationship(back_populates="categoria")