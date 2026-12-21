# Investigation Suite

A modular system for digital-forensics and financial-crime investigations, built as a 12-week preparation project for a Cyber Investigator Assistant role.

> **Data policy:** public and synthetic data only. No real personal data, no real case material.

| Module | Purpose | Status |
|---|---|---|
| Core | Cases, evidence with SHA-256 chain of custody, RBAC + case ACL, append-only audit log, case-file PDF export | Domain model + DB ✅ |
| A. ChainTrace | Crypto fund-flow tracing + AML pattern detection (flagship) | Week 4–5 |
| B. Bank statements | Structuring, circular transfers, unusual cash, payer↔payee graph | Week 7–8 |
| C. Timeline | Logs, EXIF, browser history, app SQLite → one searchable timeline | Week 9 |
| D. Entity extractor | Wallets, IBANs, phones, names, amounts from Hebrew/English text | Week 10 |

## Stack
.NET 10 LTS (Clean Architecture) · EF Core 10 + PostgreSQL · Python 3.13 FastAPI · React + Vite + strict TypeScript · Docker Compose · Azure Container Apps (Bicep) · GitHub Actions (CodeQL, Trivy, Dependabot)

## Start here
| Doc | What's in it |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Layout, runtime view, every architectural decision and why |
| [docs/domain-model.md](docs/domain-model.md) | ERD, how modules plug in, index/FK/type justification |
| [docs/security-baseline.md](docs/security-baseline.md) | STRIDE threat model, OWASP ASVS 5.0 L2 checklist, auth plan |
| [docs/dev-setup.md](docs/dev-setup.md) | Run it locally, checks, secrets rules |
| [docs/roadmap.md](docs/roadmap.md) | 12 weeks: module, lab, knowledge topic, interview checkpoint |
| [notes/interview-concepts.md](notes/interview-concepts.md) | Concepts to master, with 30-second answers |
| [notes/law-and-domain.md](notes/law-and-domain.md) | Israeli AML / evidence law notes |
| [labs/](labs/) | DFIR lab write-ups |

## Quick start
```bash
cp infra/.env.example infra/.env   # fill in values
docker compose -f infra/docker-compose.yml --env-file infra/.env up --build
# http://localhost:8080
```
