## IA (modèle ajouté plus tard, 100% local)
- Aucun appel à une API externe. Aucun modèle n'est livré maintenant.
- Couche `backend/app/llm/` : interface `LLMProvider` (generate, stream) et `EmbeddingProvider` (embed).
- Providers : `mock` (défaut, réponses template) et `openai_compat` (Ollama / llama.cpp / vLLM via LLM_BASE_URL, LLM_MODEL). Choix via .env : LLM_PROVIDER=mock|openai_compat, EMBED_PROVIDER=mock|openai_compat, EMBED_DIM configurable.
- Prompts = fichiers templates dans `backend/app/llm/prompts/` (Jinja2, un par tâche : juridique_rag, projet_document, resume_marche, analyse_offres), FR/AR, versionnés. Aucun prompt en dur dans le code.
- Le RAG fonctionne SANS LLM : mode extractif (passages + texte/article/lien/score). Avec LLM : même pipeline + génération sur les passages. Si le LLM est indisponible, fallback automatique en mode extractif.
- Tout ce qui est calcul (délais, pénalités, totaux, seuils) reste en Python déterministe, jamais délégué au modèle.
- Docker : service `ollama` optionnel via profile `llm` (désactivé par défaut).
- Embeddings multilingues FR/AR prévus (ex: bge-m3 ou multilingual-e5), non installés.
