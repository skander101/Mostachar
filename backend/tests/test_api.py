from __future__ import annotations

from fastapi.testclient import TestClient

from app.config import Settings
from app.llm.providers.mock import MockEmbeddingProvider, MockLLMProvider
from app.main import create_app
from app.rag.service import RAGService
from app.rag.store import InMemoryVectorStore


def build_client() -> TestClient:
    service = RAGService(
        llm=MockLLMProvider(),
        embedder=MockEmbeddingProvider(dimension=32),
        store=InMemoryVectorStore(),
        settings=Settings(embed_dim=32, rag_top_k=3),
    )
    return TestClient(create_app(settings=Settings(embed_dim=32), service=service))


def test_status_endpoint_reports_mock() -> None:
    with build_client() as client:
        response = client.get("/ai/status")
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "mock"
        assert payload["provider"] == "mock"
        assert payload["available"] is True
        assert payload["embedding_dim"] == 32
        assert payload["store"] == "memory"


def test_chat_endpoint_returns_mock_answer_with_passages() -> None:
    with build_client() as client:
        ingested = client.post(
            "/ai/ingest",
            json={
                "text": "Article 7 — Le recours est ouvert.",
                "source": "Code",
                "link": "https://exemple.fr/article-7",
            },
        )
        assert ingested.status_code == 200
        assert ingested.json()["chunks"] == 1
        response = client.post("/ai/chat", json={"question": "Le recours est-il ouvert ?"})
        assert response.status_code == 200
        payload = response.json()
        assert payload["mode"] == "generatif"
        assert "[MODE MOCK]" in payload["answer"]
        assert payload["passages"][0]["article"] == "Article 7"
        assert payload["passages"][0]["link"] == "https://exemple.fr/article-7"


def test_generate_document_endpoint_marks_mock() -> None:
    with build_client() as client:
        response = client.post(
            "/ai/generate-document",
            json={"task": "projet_document", "variables": {"titre": "Recours"}},
        )
        assert response.status_code == 200
        payload = response.json()
        assert "[MODE MOCK]" in payload["document"]
        assert payload["prompt"].startswith("PROJET - à valider")
        assert "Recours" in payload["prompt"]
