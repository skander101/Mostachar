from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, StrictUndefined, TemplateNotFound

DEFAULT_PROMPT_DIR = Path(__file__).resolve().parent
VARIABLES_RE = re.compile(r"\{#\s*Variables:\s*([^#]+?)\s*#\}")
LIST_VARIABLES = {"passages", "offres", "exemples"}


class PromptNotFoundError(LookupError):
    pass


class PromptLoader:
    def __init__(self, directory: Path | None = None) -> None:
        self.directory = Path(directory) if directory else DEFAULT_PROMPT_DIR
        self._env = Environment(
            loader=FileSystemLoader(str(self.directory)),
            undefined=StrictUndefined,
            keep_trailing_newline=True,
            autoescape=False,
        )

    def available(self) -> tuple[str, ...]:
        return tuple(sorted(path.stem for path in self.directory.glob("*.j2")))

    def has(self, task: str, lang: str = "fr") -> bool:
        return (self.directory / f"{task}.{lang}.j2").is_file()

    def variables_for(self, task: str, lang: str = "fr") -> tuple[str, ...]:
        source = self._source(task, lang)
        match = VARIABLES_RE.search(source)
        if not match:
            raise ValueError(f"Template {task}.{lang} sans section Variables")
        return tuple(name.strip() for name in match.group(1).split(",") if name.strip())

    def fill_variables(
        self, task: str, lang: str, values: dict[str, Any]
    ) -> dict[str, Any]:
        filled: dict[str, Any] = {
            name: ([] if name in LIST_VARIABLES else "") for name in self.variables_for(task, lang)
        }
        filled.update(values)
        return filled

    def render(self, task: str, lang: str = "fr", **variables: Any) -> str:
        name = f"{task}.{lang}.j2"
        try:
            template = self._env.get_template(name)
        except TemplateNotFound as exc:
            raise PromptNotFoundError(f"Template introuvable: {name}") from exc
        return template.render(**variables).strip() + "\n"

    def _source(self, task: str, lang: str) -> str:
        name = f"{task}.{lang}.j2"
        try:
            source, _, _ = self._env.loader.get_source(self._env, name)
        except TemplateNotFound as exc:
            raise PromptNotFoundError(f"Template introuvable: {name}") from exc
        return source
