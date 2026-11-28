from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator, Sequence

import httpx

from app.llm.base import (
    ChatMessage,
    EmbeddingProvider,
    LLMProvider,
    LLMResponse,
    Passage,
    ProviderUnavailableError,
)


class OpenAICompatLLMProvider(LLMProvider):
    name = "openai_compat"

    def __init__(
        self,
        base_url: str,
        model: str,
        *,
        api_key: str = "local",
        timeout: float = 30.0,
        max_retries: int = 2,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self._timeout = timeout
        self._max_retries = max(0, max_retries)
        self._client = httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers={"Authorization": f"Bearer {api_key}"},
        )

    async def generate(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float = 0.0,
        max_tokens: int = 512,
        context: Sequence[Passage] = (),
        lang: str = "fr",
    ) -> LLMResponse:
        payload = {
            "model": self.model,
            "messages": [{"role": message.role.value, "content": message.content} for message in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": False,
        }
        data = await self._post("/chat/completions", payload)
        try:
            text = data["choices"][0]["message"]["content"] or ""
        except (KeyError, IndexError, TypeError) as exc:
            raise ProviderUnavailableError("Réponse incompatible du provider local") from exc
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
        payload = {
            "model": self.model,
            "messages": [{"role": message.role.value, "content": message.content} for message in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True,
        }
        last_error: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                async with self._client.stream(
                    "POST", "/chat/completions", json=payload
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        raw = line[5:].strip()
                        if raw == "[DONE]":
                            return
                        chunk = json.loads(raw)
                        delta = chunk.get("choices", [{}])[0].get("delta", {}).get("content")
                        if delta:
                            yield delta
                return
            except (httpx.HTTPError, ValueError, KeyError, IndexError) as exc:
                last_error = exc
                if attempt < self._max_retries:
                    await asyncio.sleep(0.2 * 2**attempt)
        raise ProviderUnavailableError("Streaming indisponible") from last_error

    async def check_available(self) -> bool:
        try:
            response = await self._client.get("/models")
            response.raise_for_status()
            return isinstance(response.json().get("data"), list)
        except (httpx.HTTPError, ValueError):
            return False

    async def aclose(self) -> None:
        await self._client.aclose()

    async def _post(self, path: str, payload: dict) -> dict:
        last_error: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                response = await self._client.post(path, json=payload)
                response.raise_for_status()
                return response.json()
            except (httpx.HTTPError, ValueError) as exc:
                last_error = exc
                if attempt < self._max_retries:
                    await asyncio.sleep(0.2 * 2**attempt)
        raise ProviderUnavailableError(f"Appel local {path} indisponible") from last_error


class OpenAICompatEmbeddingProvider(EmbeddingProvider):
    name = "openai_compat"

    def __init__(
        self,
        base_url: str,
        model: str,
        dimension: int,
        *,
        api_key: str = "local",
        timeout: float = 30.0,
        max_retries: int = 2,
    ) -> None:
        if dimension < 1:
            raise ValueError("EMBED_DIM doit être >= 1")
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.dimension = dimension
        self._timeout = timeout
        self._max_retries = max(0, max_retries)
        self._client = httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers={"Authorization": f"Bearer {api_key}"},
        )

    async def embed(self, texts: Sequence[str]) -> list[list[float]]:
        if not texts:
            return []
        last_error: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                response = await self._client.post(
                    "/embeddings", json={"model": self.model, "input": list(texts)}
                )
                response.raise_for_status()
                data = response.json()["data"]
                vectors = [item["embedding"] for item in sorted(data, key=lambda item: item["index"])]
                if len(vectors) != len(texts) or any(
                    len(vector) != self.dimension for vector in vectors
                ):
                    raise ValueError(
                        f"Dimension d'embedding inattendue : attendu {self.dimension}"
                    )
                return vectors
            except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                last_error = exc
                if attempt < self._max_retries:
                    await asyncio.sleep(0.2 * 2**attempt)
        raise ProviderUnavailableError("Embeddings locaux indisponibles") from last_error

    async def check_available(self) -> bool:
        try:
            response = await self._client.get("/models")
            response.raise_for_status()
            return isinstance(response.json().get("data"), list)
        except (httpx.HTTPError, ValueError):
            return False

    async def aclose(self) -> None:
        await self._client.aclose()
