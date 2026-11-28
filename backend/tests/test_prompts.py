from __future__ import annotations

import pytest
from jinja2 import UndefinedError

from app.llm.base import Passage
from app.llm.prompts.loader import PromptLoader, PromptNotFoundError

TASKS = ("juridique_rag", "projet_document", "resume_marche", "analyse_offres")
LANGS = ("fr", "ar")

VALUES = {
    "question": "Quel est le délai ?",
    "titre": "Projet de recours",
    "contexte": "Décision du 1er janvier",
    "contraintes": "Délai de deux mois",
    "marche": "Marché 2026-01",
    "date": "28/11/2026",
    "source": "Avis officiel",
    "criteres": "Prix et conformité",
    "offres": [
        {"nom": "Offre A", "prix": "1000", "delai": "10 jours", "conformite": "oui"}
    ],
    "passages": [
        Passage(
            text="Le délai est de deux mois.",
            article="Article 12",
            section="Délais",
            source="Code",
            link="https://exemple.fr/article-12",
            score=0.75,
        ).model_dump()
    ],
    "prompt": "PROJET - à valider\nQuestion : test",
}


def test_all_tasks_have_fr_and_ar_templates() -> None:
    loader = PromptLoader()
    for task in TASKS:
        for lang in LANGS:
            assert loader.has(task, lang)
            rendered = loader.render(task, lang, **loader.fill_variables(task, lang, VALUES))
            assert rendered.startswith("PROJET - à valider")
            assert len(loader.variables_for(task, lang)) >= 2
    for lang in LANGS:
        assert loader.has("mock_reponse", lang)
        assert loader.has("extractif", lang)
        assert loader.has("mock_document", lang)
        assert loader.has("document_indisponible", lang)


def test_loader_uses_document_variables_and_juridical_passages() -> None:
    loader = PromptLoader()
    assert loader.variables_for("juridique_rag", "fr") == ("question", "passages")
    rendered = loader.render("juridique_rag", "fr", question="Délai ?", passages=VALUES["passages"])
    assert "Article 12" in rendered
    assert "https://exemple.fr/article-12" in rendered
    assert "0.750" in rendered


def test_loader_rejects_unknown_template_and_missing_variable() -> None:
    loader = PromptLoader()
    with pytest.raises(PromptNotFoundError):
        loader.render("inconnu", "fr", question="test")
    with pytest.raises(UndefinedError):
        loader.render("juridique_rag", "fr", question="test")
