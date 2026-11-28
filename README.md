# Mostachar — couche IA locale

Aucun modèle n'est livré et aucun appel à une API externe n'est effectué. Par défaut, le
provider `mock` produit des réponses déterministes à partir des passages récupérés, et les
embeddings sont des vecteurs de hachage de dimension `EMBED_DIM`.

## Démarrage

```bash
cp .env.example .env
docker compose up --build
```

L'interface est servie sur `http://localhost:8000/front/index.html`, l'API sur
`http://localhost:8000/ai/status`. Sans `DATABASE_URL`, les vecteurs sont stockés en mémoire.
Avec `DATABASE_URL`, la table `ai_doc_chunks` est créée automatiquement avec pgvector.

## API

- `GET /ai/status` : provider actif, modèle, disponibilité (`mock`, `local_connecte`,
  `indisponible`), embeddings et stockage.
- `POST /ai/chat` : `{ "question": "...", "lang": "fr", "top_k": 5, "mode": "auto" }`.
  Le mode `extractif` renvoie les passages avec texte, article, source, lien et score ;
  en mode `auto`, une panne du LLM déclenche automatiquement ce mode.
- `POST /ai/generate-document` : `{ "task": "projet_document", "lang": "fr", "variables": {...} }`
  avec `juridique_rag`, `projet_document`, `resume_marche` ou `analyse_offres`.
- `POST /ai/ingest` : `{ "text": "...", "source": "...", "link": "..." }` (découpage par
  article/section).

Tous les calculs (délais, pénalités, totaux, seuils) restent en Python. Les prompts sont
exclusivement des fichiers Jinja2 versionnés dans `backend/app/llm/prompts/` ; chaque
template porte l'en-tête `PROJET - à valider` et la liste de ses variables.

## Brancher le modèle local

1. Installe Ollama sur la machine hôte : `curl -fsSL https://ollama.com/install.sh | sh`
   (ou `docker compose --profile llm up -d ollama` pour le conteneur optionnel).
2. Télécharge un modèle et un modèle d'embeddings :
   `ollama pull llama3.1` et `ollama pull bge-m3`.
3. Dans `.env`, passe à `LLM_PROVIDER=openai_compat`, `EMBED_PROVIDER=openai_compat`,
   `LLM_MODEL=llama3.1`, `EMBED_MODEL=bge-m3`, `EMBED_DIM=1024` et
   `LLM_BASE_URL=http://host.docker.internal:11434/v1` ( utilise
   `http://ollama:11434/v1` si le service `ollama` du profile `llm` est utilisé ).
4. Redémarre l'API puis vérifie `curl http://localhost:8000/ai/status` : le champ
   `status` doit valoir `local_connecte` et le badge de la topbar « Local connecté ».
5. Réindexe les embeddings (`POST /ai/ingest` pour chaque texte source, ou ta routine
   d'ingestion habituelle) : les vecteurs de hachage du mode mock doivent être remplacés
   par ceux du modèle local avant toute recherche.

## Tests

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt pytest pytest-asyncio
.venv/bin/python -m pytest -c backend/pyproject.toml
```
