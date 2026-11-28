from __future__ import annotations

import hashlib
import math
import re
from collections.abc import AsyncIterator, Sequence

from app.llm.base import (
    ChatMessage,
    EmbeddingProvider,
    LLMProvider,
    LLMResponse,
    Passage,
)
from app.llm.prompts.loader import PromptLoader

_WORD_CHUNKS = re.compile(r"\S+\s*|\s+")


class MockLLMProvider(LLMProvider):
    name = "mock"

    def __init__(self, model: str = "mock-template", prompts: PromptLoader | None = None) -> None:
        self.model = model
        self._prompts = prompts or PromptLoader()

    async def generate(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float = 0.0,
        max_tokens: int = 512,
        context: Sequence[Passage] = (),
        lang: str = "fr",
    ) -> LLMResponse:
        question = next(
            (message.content for message in reversed(messages) if message.role == "user"), ""
        )
        text = self._prompts.render(
            "mock_reponse",
            lang,
            question=question,
            passages=[passage.model_dump() for passage in context],
        )
        return LLMResponse(text=text, provider=self.name, model=self.model)

    async def stream(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float = 0.0,
        max_tokens: int = 512,
        context: Sequence[Passage] = (),
        lang: str = "fr",
    ) -> AsyncIterator[str]:
        response = await self.generate(
            messages,
            temperature=temperature,
            max_tokens=max_tokens,
            context=context,
            lang=lang,
        )
        for chunk in _WORD_CHUNKS.findall(response.text):
            yield chunk

    async def check_available(self) -> bool:
        return True


class MockEmbeddingProvider(EmbeddingProvider):
    name = "mock"
    model = "mock-hash"

    def __init__(self, dimension: int = 1024, model: str = "mock-hash") -> None:
        if dimension < 1:
            raise ValueError("EMBED_DIM doit être >= 1")
        self.dimension = dimension
        self.model = model

    async def embed(self, texts: Sequence[str]) -> list[list[float]]:
        return [self._vector(text) for text in texts]

    async def check_available(self) -> bool:
        return True

    def _vector(self, text: str) -> list[float]:
        digest = hashlib.sha256(f"{self.model}|{text}".encode()).digest()
        values = [digest[index % len(digest)] / 255.0 for index in range(self.dimension)]
        norm = math.sqrt(sum(value * value for value in values))
        return [value / norm for value in values]
