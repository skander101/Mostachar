from __future__ import annotations

import httpx
import pytest

from app.config import Settings
from app.llm.base import AIMode, ChatMessage, ChatRequest, ProviderUnavailableError
from app.llm.providers.mock import MockEmbeddingProvider, MockLLMProvider
from app.llm.providers.openai_compat import OpenAICompatLLMProvider
from app.rag.service import RAGService
from app.rag.store import InMemoryVectorStore

TEXT = "Article 12 — Le délai de recours est de deux mois. https://exemple.fr/article-12"


def make_service(llm=None) -> RAGService:
    return RAGService(
        llm=llm or MockLLMProvider(),
        embedder=MockEmbeddingProvider(dimension=32),
        store=InMemoryVectorStore(),
        settings=Settings(embed_dim=32, rag_top_k=3),
    )


class UnavailableLLM(MockLLMProvider):
    name = "ko"

    async def check_available(self) -> bool:
        return False


class RaisingLLM(MockLLMProvider):
    name = "erreur"

    async def generate(self, messages, **kwargs):
        raise RuntimeError("provider down")


async def test_extractive_mode_needs_no_llm() -> None:
    service = make_service(llm=UnavailableLLM())
    assert await service.ingest(TEXT, source="Code", link="https://exemple.fr/article-12") == 1
    response = await service.chat(
        ChatRequest(question="Quel est le délai ?", mode=AIMode.EXTRACTIF)
    )
    assert response.mode == AIMode.EXTRACTIF
    assert response.provider == "extractif"
    assert "Article 12" in response.answer
    assert "https://exemple.fr/article-12" in response.answer
    assert f"{response.passages[0].score:.3f}" in response.answer
    assert len(response.passages) == 1


async def test_auto_mode_falls_back_when_provider_unavailable() -> None:
    service = make_service(llm=UnavailableLLM())
    await service.ingest(TEXT, source="Code")
    response = await service.chat(ChatRequest(question="Quel est le délai ?"))
    assert response.mode == AIMode.EXTRACTIF
    assert "ko indisponible" in (response.warning or "")


async def test_auto_mode_falls_back_when_generation_raises() -> None:
    service = make_service(llm=RaisingLLM())
    await service.ingest(TEXT, source="Code")
    response = await service.chat(ChatRequest(question="Quel est le délai ?"))
    assert response.mode == AIMode.EXTRACTIF
    assert "provider down" in (response.warning or "")


async def test_auto_mode_uses_llm_when_available() -> None:
    service = make_service()
    await service.ingest(TEXT, source="Code")
    response = await service.chat(ChatRequest(question="Quel est le délai ?"))
    assert response.mode == AIMode.GENERATIF
    assert response.provider == "mock"
    assert "[MODE MOCK]" in response.answer
    assert response.warning is None


async def test_retrieval_failure_falls_back_to_empty_extractive_mode() -> None:
    service = make_service()
    service.embedder = UnavailableEmbedder()
    response = await service.chat(ChatRequest(question="Quel est le délai ?"))
    assert response.mode == AIMode.EXTRACTIF
    assert response.passages == []
    assert "Recherche vectorielle indisponible" in (response.warning or "")


class UnavailableEmbedder(MockEmbeddingProvider):
    async def embed(self, texts):
        raise RuntimeError("embed KO")


async def test_openai_compat_provider_down_triggers_fallback() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/models"):
            return httpx.Response(503, json={"error": "down"})
        return httpx.Response(503, json={"error": "down"})

    provider = OpenAICompatLLMProvider("http://local/v1", "modele", max_retries=0)
    await provider._client.aclose()
    provider._client = httpx.AsyncClient(
        base_url="http://local/v1", transport=httpx.MockTransport(handler)
    )
    service = make_service(llm=provider)
    await service.ingest(TEXT, source="Code")
    response = await service.chat(ChatRequest(question="Quel est le délai ?"))
    assert response.mode == AIMode.EXTRACTIF
    assert "openai_compat indisponible" in (response.warning or "")
    await provider.aclose()


async def test_openai_compat_generate_raises_after_retries() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, json={"error": "boom"})

    provider = OpenAICompatLLMProvider("http://local/v1", "modele", max_retries=0)
    await provider._client.aclose()
    provider._client = httpx.AsyncClient(
        base_url="http://local/v1", transport=httpx.MockTransport(handler)
    )
    with pytest.raises(ProviderUnavailableError):
        await provider.generate([ChatMessage(role="user", content="test")])


async def test_openai_compat_stream_parses_sse() -> None:
    content = (
        b'data: {"choices": [{"delta": {"content": "Bon"}}]}\n\n'
        b'data: {"choices": [{"delta": {"content": "jour"}}]}\n\n'
        b"data: [DONE]\n\n"
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=content)

    provider = OpenAICompatLLMProvider("http://local/v1", "modele", max_retries=0)
    await provider._client.aclose()
    provider._client = httpx.AsyncClient(
        base_url="http://local/v1", transport=httpx.MockTransport(handler)
    )
    chunks = [chunk async for chunk in provider.stream([ChatMessage(role="user", content="test")])]
    assert chunks == ["Bon", "jour"]
