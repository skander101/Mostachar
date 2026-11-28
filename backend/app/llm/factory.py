from __future__ import annotations

from app.config import Settings
from app.llm.base import EmbeddingProvider, LLMProvider
from app.llm.providers.mock import MockEmbeddingProvider, MockLLMProvider
from app.llm.providers.openai_compat import (
    OpenAICompatEmbeddingProvider,
    OpenAICompatLLMProvider,
)


def create_llm_provider(settings: Settings) -> LLMProvider:
    if settings.llm_provider == "mock":
        return MockLLMProvider()
    if settings.llm_provider == "openai_compat":
        return OpenAICompatLLMProvider(
            base_url=settings.llm_base_url,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            timeout=settings.llm_timeout_seconds,
            max_retries=settings.llm_max_retries,
        )
    raise ValueError(f"LLM_PROVIDER inconnu: {settings.llm_provider}")


def create_embedding_provider(settings: Settings) -> EmbeddingProvider:
    if settings.embed_provider == "mock":
        return MockEmbeddingProvider(dimension=settings.embed_dim)
    if settings.embed_provider == "openai_compat":
        return OpenAICompatEmbeddingProvider(
            base_url=settings.llm_base_url,
            model=settings.embed_model,
            dimension=settings.embed_dim,
            api_key=settings.llm_api_key,
            timeout=settings.llm_timeout_seconds,
            max_retries=settings.llm_max_retries,
        )
    raise ValueError(f"EMBED_PROVIDER inconnu: {settings.embed_provider}")


def create_providers(settings: Settings) -> tuple[LLMProvider, EmbeddingProvider]:
    return create_llm_provider(settings), create_embedding_provider(settings)
