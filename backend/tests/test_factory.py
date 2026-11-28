from __future__ import annotations

import asyncio

from app.config import Settings
from app.llm.factory import (
    create_embedding_provider,
    create_llm_provider,
    create_providers,
)
from app.llm.providers.mock import MockEmbeddingProvider, MockLLMProvider
from app.llm.providers.openai_compat import (
    OpenAICompatEmbeddingProvider,
    OpenAICompatLLMProvider,
)


def test_factory_defaults_to_mock() -> None:
    settings = Settings()
    llm, embedder = create_providers(settings)
    assert isinstance(llm, MockLLMProvider)
    assert isinstance(embedder, MockEmbeddingProvider)
    assert embedder.dimension == settings.embed_dim


def test_factory_openai_compat() -> None:
    settings = Settings(
        llm_provider="openai_compat",
        embed_provider="openai_compat",
        llm_base_url="http://127.0.0.1:11434/v1/",
        llm_model="test-model",
        embed_model="test-embed",
        embed_dim=64,
        llm_max_retries=0,
    )
    llm = create_llm_provider(settings)
    embedder = create_embedding_provider(settings)
    assert isinstance(llm, OpenAICompatLLMProvider)
    assert isinstance(embedder, OpenAICompatEmbeddingProvider)
    assert llm.model == "test-model"
    assert llm.base_url == "http://127.0.0.1:11434/v1"
    assert embedder.model == "test-embed"
    assert embedder.dimension == 64
    asyncio.run(llm.aclose())
    asyncio.run(embedder.aclose())


def test_factory_rejects_unknown_provider() -> None:
    settings = Settings()
    settings.llm_provider = "inconnu"
    try:
        create_llm_provider(settings)
    except ValueError as exc:
        assert "LLM_PROVIDER" in str(exc)
    else:
        raise AssertionError("Un provider inconnu doit être refusé")
