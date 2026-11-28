from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.api.ai import router as ai_router
from app.config import Settings, get_settings
from app.llm.factory import create_providers
from app.rag.service import RAGService

FRONT_DIR = Path(__file__).resolve().parents[2] / "front"


def create_app(settings: Settings | None = None, service: RAGService | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()
    rag = service or RAGService(*create_providers(resolved_settings), settings=resolved_settings)

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        await rag.initialize()
        yield
        await rag.llm.aclose()
        await rag.embedder.aclose()

    application = FastAPI(title="Mostachar - IA locale", lifespan=lifespan)
    application.state.rag = rag
    application.state.settings = resolved_settings
    application.include_router(ai_router)
    if FRONT_DIR.is_dir():
        application.mount("/front", StaticFiles(directory=str(FRONT_DIR)), name="front")

        @application.get("/", include_in_schema=False)
        async def index() -> RedirectResponse:
            return RedirectResponse(url="/front/index.html")

    return application


app = create_app()
