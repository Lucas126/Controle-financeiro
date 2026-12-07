from typing import TYPE_CHECKING, List, Optional
from sqlalchemy import UniqueConstraint
from sqlmodel import Field, Relationship, SQLModel
from shared.models import TimestampedTable

if TYPE_CHECKING:
    from modules.despesa.models import Despesa


class Categoria(TimestampedTable, table=True):
    __table_args__ = (
        UniqueConstraint("usuario_id", "nome", name="uq_categoria_usuario_nome"),
    )

    nome: str = Field(index=True)
    limite_mensal: Optional[float] = None
    usuario_id: int = Field(foreign_key="usuario.id", index=True)

    despesas: List["Despesa"] = Relationship(back_populates="categoria")