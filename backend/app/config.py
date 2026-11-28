from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ProviderName = Literal["mock", "openai_compat"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    llm_provider: ProviderName = "mock"
    llm_base_url: str = "http://127.0.0.1:11434/v1"
    llm_model: str = "llama3.1"
    llm_api_key: str = "local"
    llm_timeout_seconds: float = 30.0
    llm_max_retries: int = 2

    embed_provider: ProviderName = "mock"
    embed_model: str = "bge-m3"
    embed_dim: int = 1024

    database_url: str | None = None
    rag_top_k: int = Field(default=5, ge=1, le=50)


@lru_cache
def get_settings() -> Settings:
    return Settings()
