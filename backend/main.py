from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import create_db_and_tables
from modules.categoria import models as categoria_models  # noqa: F401
from modules.categoria.routes import router as categoria_router
from modules.despesa import models as despesa_models  # noqa: F401
from modules.despesa.routes import router as despesa_router
from modules.usuario import models as usuario_models  # noqa: F401
from modules.usuario.routes import router as usuario_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(title="API de Controle Financeiro", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(usuario_router)
app.include_router(categoria_router)
app.include_router(despesa_router)
