from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.llm.base import (
    AIStatus,
    ChatRequest,
    ChatResponse,
    GenerateDocumentRequest,
    GenerateDocumentResponse,
)
from app.rag.service import RAGService


class IngestRequest(BaseModel):
    text: str = Field(min_length=1)
    source: str = ""
    link: str = ""


class IngestResponse(BaseModel):
    chunks: int
    store: str


router = APIRouter(prefix="/ai", tags=["ai"])


def _service(request: Request) -> RAGService:
    return request.app.state.rag


async def _available(provider: object) -> bool:
    try:
        return bool(await provider.check_available())
    except Exception:
        return False


@router.get("/status", response_model=AIStatus)
async def ai_status(request: Request) -> AIStatus:
    service = _service(request)
    available = await _available(service.llm)
    if service.llm.name == "mock":
        status = "mock"
    elif available:
        status = "local_connecte"
    else:
        status = "indisponible"
    return AIStatus(
        provider=service.llm.name,
        model=service.llm.model,
        available=available,
        status=status,
        embedding_provider=service.embedder.name,
        embedding_model=service.embedder.model,
        embedding_dim=service.embedder.dimension,
        store=service.store.name,
        warning=service.warning,
    )


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest, request: Request) -> ChatResponse:
    return await _service(request).chat(payload)


@router.post("/generate-document", response_model=GenerateDocumentResponse)
async def generate_document(
    payload: GenerateDocumentRequest, request: Request
) -> GenerateDocumentResponse:
    return await _service(request).generate_document(payload)


@router.post("/ingest", response_model=IngestResponse)
async def ingest(payload: IngestRequest, request: Request) -> IngestResponse:
    service = _service(request)
    chunks = await service.ingest(payload.text, payload.source, payload.link)
    return IngestResponse(chunks=chunks, store=service.store.name)
