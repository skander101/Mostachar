from __future__ import annotations

from app.llm.base import ChatMessage, Passage
from app.llm.providers.mock import MockEmbeddingProvider, MockLLMProvider


async def test_mock_embeddings_are_deterministic_and_normalized() -> None:
    embedder = MockEmbeddingProvider(dimension=32)
    first = await embedder.embed(["délai de recours", "article 12"])
    second = await embedder.embed(["délai de recours", "article 12"])
    assert first == second
    assert all(len(vector) == 32 for vector in first)
    assert first[0] != first[1]
    assert all(abs(sum(value * value for value in vector) - 1.0) < 1e-9 for vector in first)


async def test_mock_llm_uses_retrieved_passages_and_marks_mock() -> None:
    provider = MockLLMProvider()
    passages = [
        Passage(
            text="Le délai est de deux mois.",
            article="Article 12",
            section="Délais",
            source="Code",
            link="https://exemple.fr/article-12",
            score=0.91,
        )
    ]
    messages = [ChatMessage(role="user", content="Quel est le délai ?")]
    first = await provider.generate(messages, context=passages)
    second = await provider.generate(messages, context=passages)
    assert first == second
    assert "[MODE MOCK]" in first.text
    assert "Article 12" in first.text
    assert "Le délai est de deux mois." in first.text
    assert "https://exemple.fr/article-12" in first.text
    assert "0.910" in first.text
    assert await provider.check_available() is True


async def test_mock_stream_is_deterministic() -> None:
    provider = MockLLMProvider()
    messages = [ChatMessage(role="user", content="Question de test")]
    response = await provider.generate(messages)
    streamed = "".join([chunk async for chunk in provider.stream(messages)])
    assert streamed == response.text
