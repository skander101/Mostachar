from __future__ import annotations

import re
from itertools import pairwise

from app.llm.base import Passage

ARTICLE_RE = re.compile(r"^\s*((?:Article|Art\.)\s+\d+\b)", re.IGNORECASE)
SECTION_RE = re.compile(r"^\s*(?:Section|Chapitre|Titre)\s+[^\n]+$", re.IGNORECASE)
HEADER_RE = re.compile(
    r"^\s*(?:Article\s+\d+\b|Art\.\s*\d+\b|Section\s+|Chapitre\s+|Titre\s+)[^\n]*$",
    re.IGNORECASE | re.MULTILINE,
)


def chunk_document(
    text: str,
    source: str = "",
    link: str = "",
    *,
    max_chars: int = 1200,
    overlap: int = 120,
) -> list[Passage]:
    if not text.strip():
        return []
    if overlap < 0 or overlap >= max_chars:
        raise ValueError("overlap doit être >= 0 et < max_chars")

    boundaries = [match.start() for match in HEADER_RE.finditer(text)]
    if not boundaries:
        return [
            Passage(text=part.strip(), source=source, link=link)
            for part in _windows(text.strip(), max_chars, overlap)
        ]

    boundaries.append(len(text))
    chunks: list[Passage] = []
    for start, end in pairwise(boundaries):
        block = text[start:end].strip()
        if not block:
            continue
        header = block.splitlines()[0].strip()
        article_match = ARTICLE_RE.match(header)
        article = article_match.group(1) if article_match else None
        section = header if SECTION_RE.match(header) else None
        for part in _windows(block, max_chars, overlap):
            chunks.append(
                Passage(
                    text=part.strip(),
                    article=article,
                    section=section,
                    source=source,
                    link=link,
                )
            )
    return chunks


def _windows(text: str, max_chars: int, overlap: int) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    step = max_chars - overlap
    return [text[start : start + max_chars] for start in range(0, len(text), step)]
