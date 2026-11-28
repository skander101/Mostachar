from __future__ import annotations

from app.rag.chunking import chunk_document


def test_chunking_uses_article_and_section_metadata() -> None:
    text = (
        "Section Délais\nIntroduction générale.\n"
        "Article 12 — Le délai est de deux mois.\n"
        "Article 13 — La notification est écrite.\n"
    )
    chunks = chunk_document(text, source="Code", link="https://exemple.fr/loi")
    assert len(chunks) == 3
    assert chunks[0].section == "Section Délais"
    assert chunks[1].article == "Article 12"
    assert chunks[2].article == "Article 13"
    assert all(chunk.source == "Code" for chunk in chunks)
    assert all(chunk.link == "https://exemple.fr/loi" for chunk in chunks)


def test_chunking_without_header_and_empty_text() -> None:
    assert chunk_document("") == []
    chunks = chunk_document("Texte sans article.", source="Doc")
    assert len(chunks) == 1
    assert chunks[0].article is None
    assert chunks[0].text == "Texte sans article."
