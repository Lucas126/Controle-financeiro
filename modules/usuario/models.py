from typing import TYPE_CHECKING, List, Optional
from sqlmodel import Field, Relationship
from shared.models import TimestampedTable

if TYPE_CHECKING:
    from modules.despesa.models import Despesa


class Usuario(TimestampedTable, table=True):
    nome: str
    email: str = Field(unique=True, index=True)
    senha_hash: str
    foto_url: Optional[str] = None

    despesas: List["Despesa"] = Relationship(back_populates="usuario")