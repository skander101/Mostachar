from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Sequence

from pgvector import Vector
from pgvector.psycopg import register_vector_async
from psycopg import AsyncConnection

from app.config import Settings
from app.llm.base import Passage


class VectorStore(ABC):
    name = "base"

    @abstractmethod
    async def ensure_schema(self) -> None:
        raise NotImplementedError

    @abstractmethod
    async def add(self, passages: Sequence[Passage], vectors: Sequence[Sequence[float]]) -> int:
        raise NotImplementedError

    @abstractmethod
    async def search(self, vector: Sequence[float], top_k: int) -> list[Passage]:
        raise NotImplementedError


class InMemoryVectorStore(VectorStore):
    name = "memory"

    def __init__(self) -> None:
        self._rows: list[tuple[Passage, list[float]]] = []

    async def ensure_schema(self) -> None:
        return None

    async def add(self, passages: Sequence[Passage], vectors: Sequence[Sequence[float]]) -> int:
        added = 0
        for passage, vector in zip(passages, vectors):
            if any(
                row[0].text == passage.text and row[0].source == passage.source
                for row in self._rows
            ):
                continue
            self._rows.append((passage.model_copy(), list(vector)))
            added += 1
        return added

    async def search(self, vector: Sequence[float], top_k: int) -> list[Passage]:
        scored = [
            (passage.model_copy(update={"score": _cosine(vector, stored)}), index)
            for index, (passage, stored) in enumerate(self._rows)
        ]
        scored.sort(key=lambda item: (-item[0].score, item[1]))
        return [passage for passage, _ in scored[:top_k]]


class PgVectorStore(VectorStore):
    name = "pgvector"

    def __init__(self, dsn: str, dimension: int) -> None:
        self.dsn = dsn
        self.dimension = dimension

    async def ensure_schema(self) -> None:
        async with await AsyncConnection.connect(self.dsn) as connection:
            async with connection.cursor() as cursor:
                await cursor.execute("CREATE EXTENSION IF NOT EXISTS vector")
                await cursor.execute(
                    "CREATE TABLE IF NOT EXISTS ai_doc_chunks ("
                    "id BIGSERIAL PRIMARY KEY, "
                    "text TEXT NOT NULL, "
                    "article TEXT, "
                    "section TEXT, "
                    "source TEXT, "
                    "link TEXT, "
                    f"embedding vector({self.dimension}) NOT NULL, "
                    "created_at TIMESTAMPTZ NOT NULL DEFAULT now())"
                )
                await cursor.execute(
                    "CREATE INDEX IF NOT EXISTS ai_doc_chunks_embedding_idx "
                    "ON ai_doc_chunks USING hnsw (embedding vector_cosine_ops)"
                )
            await connection.commit()

    async def add(self, passages: Sequence[Passage], vectors: Sequence[Sequence[float]]) -> int:
        async with await self._connection() as connection:
            async with connection.cursor() as cursor:
                await cursor.executemany(
                    "INSERT INTO ai_doc_chunks "
                    "(text, article, section, source, link, embedding) "
                    "VALUES (%s, %s, %s, %s, %s, %s)",
                    [
                        (
                            passage.text,
                            passage.article,
                            passage.section,
                            passage.source,
                            passage.link,
                            Vector(list(vector)),
                        )
                        for passage, vector in zip(passages, vectors)
                    ],
                )
            await connection.commit()
        return len(passages)

    async def search(self, vector: Sequence[float], top_k: int) -> list[Passage]:
        query = (
            "SELECT text, article, section, source, link, "
            "1 - (embedding <=> %s::vector) AS score "
            "FROM ai_doc_chunks ORDER BY embedding <=> %s::vector LIMIT %s"
        )
        async with await self._connection() as connection, connection.cursor() as cursor:
            await cursor.execute(query, (Vector(list(vector)), Vector(list(vector)), top_k))
            rows = await cursor.fetchall()
        return [
            Passage(
                text=row[0],
                article=row[1],
                section=row[2],
                source=row[3],
                link=row[4],
                score=float(row[5]),
            )
            for row in rows
        ]

    async def _connection(self) -> AsyncConnection:
        connection = await AsyncConnection.connect(self.dsn)
        await register_vector_async(connection)
        return connection


def build_store(settings: Settings) -> VectorStore:
    if settings.database_url:
        return PgVectorStore(settings.database_url, settings.embed_dim)
    return InMemoryVectorStore()


def _cosine(left: Sequence[float], right: Sequence[float]) -> float:
    if len(left) != len(right) or not left:
        return 0.0
    numerator = sum(a * b for a, b in zip(left, right))
    left_norm = sum(a * a for a in left) ** 0.5
    right_norm = sum(b * b for b in right) ** 0.5
    if not left_norm or not right_norm:
        return 0.0
    return numerator / (left_norm * right_norm)
