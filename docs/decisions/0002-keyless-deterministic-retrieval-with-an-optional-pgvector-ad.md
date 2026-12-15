# Keyless deterministic retrieval with an optional pgvector adapter

Status: accepted (generated, pending human review)

## Context

The starter must run as a static, keyless demo on GitHub Pages and offline in CI, yet also support pgvector-backed storage when POSTGRES_URL is set. The factory request allows no runtime dependencies, so no embedding model client or PostgreSQL driver can be added to the core.

## Decision

Embeddings are a deterministic hashed bag-of-words projection computed in the core, so ingestion, retrieval and the eval suite are fully reproducible without keys or network. The pgvector store lives in a separate adapter module that dynamically imports the pg package only when POSTGRES_URL is set and reports a typed PG_CLIENT_MISSING error naming the package to install; the in-memory store (with FIFO eviction at 2048 entries) is the default. Demo questions short-circuit to recorded answers whose citations reference real corpus chunk ids, and an eval suite gates retrieval recall and citation correctness.

## Consequences

The demo and tests run everywhere with zero configuration and no secrets. Hashed embeddings are less semantically accurate than a model, which the eval suite makes visible; swapping in a real embedding model later only requires replacing src/lib/embed.ts. Users who want pgvector must install pg themselves (the adapter states this in its error message); live pgvector tests skip with a warning when POSTGRES_URL is unset.
