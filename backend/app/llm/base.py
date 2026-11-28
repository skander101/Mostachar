from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator, Sequence
from enum import Enum

from pydantic import BaseModel, Field


class ProviderUnavailableError(RuntimeError):
    pass


class MessageRole(str, Enum):
    SYSTEM = "system"
    USER = "user"
    ASSISTANT = "assistant"


class ChatMessage(BaseModel):
    role: MessageRole
    content: str


class Passage(BaseModel):
    text: str
    article: str | None = None
    section: str | None = None
    source: str | None = None
    link: str | None = None
    score: float = 0.0


class LLMResponse(BaseModel):
    text: str
    provider: str
    model: str


class LLMProvider(ABC):
    name: str = "base"
    model: str = "base"

    @abstractmethod
    async def generate(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float = 0.0,
        max_tokens: int = 512,
        context: Sequence[Passage] = (),
        lang: str = "fr",
    ) -> LLMResponse:
        raise NotImplementedError

    @abstractmethod
    def stream(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float = 0.0,
        max_tokens: int = 512,
        context: Sequence[Passage] = (),
        lang: str = "fr",
    ) -> AsyncIterator[str]:
        raise NotImplementedError
        yield ""

    @abstractmethod
    async def check_available(self) -> bool:
        raise NotImplementedError

    async def aclose(self) -> None:
        return None


class EmbeddingProvider(ABC):
    name: str = "base"
    model: str = "base"
    dimension: int = 0

    @abstractmethod
    async def embed(self, texts: Sequence[str]) -> list[list[float]]:
        raise NotImplementedError

    @abstractmethod
    async def check_available(self) -> bool:
        raise NotImplementedError

    async def aclose(self) -> None:
        return None


class AIMode(str, Enum):
    AUTO = "auto"
    EXTRACTIF = "extractif"
    GENERATIF = "generatif"


class Language(str, Enum):
    FR = "fr"
    AR = "ar"


class ChatRequest(BaseModel):
    question: str = Field(min_length=1)
    lang: Language = Language.FR
    top_k: int | None = Field(default=None, ge=1, le=50)
    mode: AIMode = AIMode.AUTO


class ChatResponse(BaseModel):
    answer: str
    mode: AIMode
    provider: str
    model: str
    passages: list[Passage] = Field(default_factory=list)
    warning: str | None = None


class DocumentTask(str, Enum):
    JURIDIQUE_RAG = "juridique_rag"
    PROJET_DOCUMENT = "projet_document"
    RESUME_MARCHE = "resume_marche"
    ANALYSE_OFFRES = "analyse_offres"


class GenerateDocumentRequest(BaseModel):
    task: DocumentTask
    lang: Language = Language.FR
    variables: dict[str, str] = Field(default_factory=dict)
    passages: list[Passage] = Field(default_factory=list)


class GenerateDocumentResponse(BaseModel):
    document: str
    prompt: str
    mode: AIMode
    provider: str
    model: str
    warning: str | None = None


class AIStatus(BaseModel):
    provider: str
    model: str
    available: bool
    status: str
    embedding_provider: str
    embedding_model: str
    embedding_dim: int
    store: str
    warning: str | None = None
