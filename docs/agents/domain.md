# Domain Docs

Single-context repo: one glossary for the whole project.

## Before exploring, read these

- **`CONTEXT.md`** at the repo root: the glossary.
- **`docs/adr/`**: the ADRs that touch the area you are about to work in.
- **`docs/prd/imagem-e-acao-app.md`**: scope, detailed rules and architecture of the local-network version.
- **The other PRDs in `docs/prd/`**: the evolution of the game. Where they differ from the one
  above, they win.

If `docs/adr/` does not exist, proceed silently: it is created with the first ADR.

## Use the glossary's vocabulary

When you name a domain concept (in an issue title, a proposal, a test name), use the term as
defined in `CONTEXT.md`, not the synonyms listed under _Avoid_. If the concept is missing,
either the project does not use that language or the glossary has a gap: point it out.

## Flag ADR conflicts

If your output contradicts an existing ADR, say so explicitly instead of overriding it.
