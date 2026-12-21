# Architecture

## Monorepo layout

```
investigation-suite/
├── backend/                     .NET 10 LTS, Clean Architecture (system of record)
│   ├── src/InvestigationSuite.Core       domain entities + contracts (interfaces). No dependencies.
│   ├── src/InvestigationSuite.Data       EF Core DbContext, configurations, migrations, repositories
│   ├── src/InvestigationSuite.Services   business logic, implements Core contracts. No DB access.
│   ├── src/InvestigationSuite.Api        ASP.NET Core Web API: thin controllers, DI composition root
│   └── tests/InvestigationSuite.UnitTests domain invariants + architecture rules
├── analytics/                   Python 3.13 FastAPI: graph/AML/NLP compute, stateless
├── frontend/                    React + Vite, strict TypeScript
│   └── src/{components,pages,services,models,utils,styles}
├── infra/
│   ├── docker-compose.yml       local stack
│   ├── db/init/                 least-privilege Postgres roles
│   └── azure/main.bicep         Container Apps + PostgreSQL Flexible + Key Vault (skeleton)
├── docs/                        architecture, domain model, security baseline, roadmap
├── labs/                        DFIR lab write-ups (one per lab, template inside)
├── notes/                       interview concepts, law & domain notes
└── .github/                     CI, CodeQL, security scanning, Dependabot
```

## Runtime view

```mermaid
flowchart LR
    B[Browser] -->|HTTPS, same origin| W[frontend: nginx + SPA]
    W -->|/api/*| A[api: ASP.NET Core]
    A -->|EF Core, role suite_app| P[(PostgreSQL)]
    A -->|internal only, service token| X[analytics: FastAPI]
    M[migrator: EF bundle, role suite_migrator] -->|DDL once per deploy| P
    A -.->|evidence bytes| S[(immutable blob storage, later)]
```

## Decisions and the WHY

**1. Monorepo.** One PR can change a DTO in C#, its TS model, and the analytics contract together; CI sees the whole change. Path filters keep CI fast. Trade-off: one repo's permissions for everything, acceptable for a single team.

**2. Clean Architecture, dependencies point inward.** `Api → Services → Core ← Data`. Core knows nothing about EF, HTTP or Postgres, so the rules (hash format, custody chain, UTC-only timestamps) are tested in milliseconds without a DB. `ArchitectureTests` fails the build if Core or Services ever reference EF Core or another layer: the rule is enforced, not just documented.

**3. Services never touch the DbContext.** They use repository interfaces from Core (Dependency Inversion). That makes business logic unit-testable with fakes and keeps "how we store" separate from "what we decide". Repositories are per aggregate (`Case`, `User`), not per table, and the `IAuditLog` contract has no Update/Delete method at all.

**4. Rich domain model, not anemic.** Entities have private setters and constructors that validate invariants (`EvidenceItem` can't exist without a valid SHA-256; a hash mismatch is recorded, never hidden). Invalid state is unrepresentable, so every caller (API, import job, test) gets the same guarantees.

**5. .NET 10 LTS, pinned.** EF Core 11 needs .NET 11 (an 18-month STS release). For a system that should run for years, LTS (3 years support) wins; Dependabot is told to skip major bumps.

**6. Python for analytics, behind the .NET API.** The graph/AML/NLP ecosystem is Python-first. Analytics is stateless compute with no DB credentials and no browser exposure. The .NET API remains the single place for authN/Z, audit and persistence, so there is exactly one policy enforcement point.

**7. Same-origin frontend.** nginx serves the SPA and proxies `/api`. No CORS in production, refresh-token cookie can be `SameSite=Strict`, CSP can be `'self'`.

**8. PostgreSQL.** Relational integrity (FKs, CHECKs), `jsonb` for flexible attributes, triggers/roles for append-only enforcement, `xmin` for optimistic concurrency, and recursive CTEs if we ever traverse the graph in SQL.

**9. Migrations as a separate, privileged job.** The API runs as `suite_app` (DML only). DDL runs once per deploy from an EF migration bundle as `suite_migrator`. A compromised API cannot alter the schema.

**10. Containers hardened by default.** Non-root (chiseled .NET image has no shell), read-only root filesystems, `cap_drop: ALL`, `no-new-privileges`, only the frontend and loopback Postgres published.

## Feature workflow (every feature, in order)
1. DB/model: entity + configuration + migration, with the index/FK justification in the PR.
2. Backend: service (business rules) → thin controller → authorization policy → audit entry.
3. Frontend service: typed call in `src/services`, models in `src/models` matching the DTOs.
4. UI: pure components in `src/components`, composed in `src/pages`.
