from __future__ import annotations

from app.config import Settings
from app.llm.base import (
    AIMode,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    EmbeddingProvider,
    GenerateDocumentRequest,
    GenerateDocumentResponse,
    LLMProvider,
    Passage,
)
from app.llm.prompts.loader import PromptLoader
from app.rag.chunking import chunk_document
from app.rag.store import InMemoryVectorStore, VectorStore


class RAGService:
    def __init__(
        self,
        llm: LLMProvider,
        embedder: EmbeddingProvider,
        store: VectorStore | None = None,
        prompts: PromptLoader | None = None,
        settings: Settings | None = None,
    ) -> None:
        self.llm = llm
        self.embedder = embedder
        self.store = store or InMemoryVectorStore()
        self.prompts = prompts or PromptLoader()
        self.settings = settings or Settings()
        self.warning: str | None = None

    async def initialize(self) -> None:
        try:
            await self.store.ensure_schema()
        except Exception as exc:
            self.warning = f"Stockage pgvector indisponible, mémoire locale utilisée : {exc}"
            self.store = InMemoryVectorStore()

    async def ingest(self, text: str, source: str = "", link: str = "") -> int:
        passages = chunk_document(text, source=source, link=link)
        if not passages:
            return 0
        vectors = await self.embedder.embed([passage.text for passage in passages])
        return await self.store.add(passages, vectors)

    async def retrieve(
        self, question: str, top_k: int | None = None
    ) -> tuple[list[Passage], str | None]:
        limit = top_k or self.settings.rag_top_k
        try:
            vectors = await self.embedder.embed([question])
            passages = await self.store.search(vectors[0], limit)
            return passages, None
        except Exception as exc:
            return [], f"Recherche vectorielle indisponible : {exc}"

    async def chat(self, request: ChatRequest) -> ChatResponse:
        lang = request.lang.value
        passages, retrieval_warning = await self.retrieve(request.question, request.top_k)
        warnings = [self.warning] if self.warning else []
        prompt = self.prompts.render(
            "juridique_rag",
            lang,
            question=request.question,
            passages=[passage.model_dump() for passage in passages],
        )
        messages = [ChatMessage(role="user", content=prompt)]

        if retrieval_warning:
            warnings.append(retrieval_warning)
            return ChatResponse(
                answer=self._extractive_answer(request.question, passages, lang),
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                passages=passages,
                warning="; ".join(warnings),
            )

        if request.mode == AIMode.EXTRACTIF:
            return ChatResponse(
                answer=self._extractive_answer(request.question, passages, lang),
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                passages=passages,
                warning="; ".join(warnings) or None,
            )

        if not await self.llm.check_available():
            warnings.append(f"Provider {self.llm.name} indisponible, mode extractif utilisé")
            return ChatResponse(
                answer=self._extractive_answer(request.question, passages, lang),
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                passages=passages,
                warning="; ".join(warnings),
            )

        try:
            response = await self.llm.generate(
                messages, context=passages, lang=lang
            )
        except Exception as exc:
            warnings.append(
                f"Provider {self.llm.name} en erreur ({exc}), mode extractif utilisé"
            )
            return ChatResponse(
                answer=self._extractive_answer(request.question, passages, lang),
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                passages=passages,
                warning="; ".join(warnings),
            )

        return ChatResponse(
            answer=response.text,
            mode=AIMode.GENERATIF,
            provider=response.provider,
            model=response.model,
            passages=passages,
            warning="; ".join(warnings) or None,
        )

    async def generate_document(
        self, request: GenerateDocumentRequest
    ) -> GenerateDocumentResponse:
        lang = request.lang.value
        variables = self.prompts.fill_variables(request.task.value, lang, request.variables)
        if "passages" in variables:
            variables["passages"] = (
                [passage.model_dump() for passage in request.passages]
                if request.passages
                else variables["passages"]
            )
        prompt = self.prompts.render(request.task.value, lang, **variables)
        messages = [ChatMessage(role="user", content=prompt)]

        if self.llm.name == "mock":
            document = self.prompts.render("mock_document", lang, prompt=prompt)
            return GenerateDocumentResponse(
                document=document,
                prompt=prompt,
                mode=AIMode.GENERATIF,
                provider=self.llm.name,
                model=self.llm.model,
                warning=self.warning,
            )

        if not await self.llm.check_available():
            document = self.prompts.render("document_indisponible", lang, prompt=prompt)
            return GenerateDocumentResponse(
                document=document,
                prompt=prompt,
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                warning=f"Provider {self.llm.name} indisponible, document non généré",
            )

        try:
            response = await self.llm.generate(messages, lang=lang)
        except Exception as exc:
            document = self.prompts.render("document_indisponible", lang, prompt=prompt)
            return GenerateDocumentResponse(
                document=document,
                prompt=prompt,
                mode=AIMode.EXTRACTIF,
                provider="extractif",
                model="deterministe",
                warning=f"Provider {self.llm.name} en erreur ({exc}), document non généré",
            )

        return GenerateDocumentResponse(
            document=response.text,
            prompt=prompt,
            mode=AIMode.GENERATIF,
            provider=response.provider,
            model=response.model,
            warning=self.warning,
        )

    def _extractive_answer(
        self, question: str, passages: list[Passage], lang: str
    ) -> str:
        return self.prompts.render(
            "extractif",
            lang,
            question=question,
            passages=[passage.model_dump() for passage in passages],
        )
