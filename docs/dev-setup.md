# Dev setup (Windows laptop)

## Prerequisites
- Docker Desktop (WSL 2 backend)
- .NET SDK 10.0.x (`dotnet --version`)
- Node.js 22 LTS
- Python 3.13
- `pip install pre-commit`, then `pre-commit install` in the repo root

## First run
```powershell
Copy-Item infra/.env.example infra/.env
# fill every value, e.g. in Git Bash: openssl rand -base64 48
docker compose -f infra/docker-compose.yml --env-file infra/.env up --build
```
Open http://localhost:8080. The badge should say **Healthy** (API can reach Postgres).

Order of startup: `postgres` (healthy) → `migrator` runs migrations and exits 0 → `api` → `frontend`.

## Inner loop (faster than rebuilding containers)
```powershell
# DB only
docker compose -f infra/docker-compose.yml --env-file infra/.env up -d postgres migrator

# API
cd backend
dotnet user-secrets set "ConnectionStrings:Postgres" "Host=localhost;Database=investigation_suite;Username=suite_app;Password=<APP_PASSWORD>" --project src/InvestigationSuite.Api
dotnet run --project src/InvestigationSuite.Api   # set ASPNETCORE_URLS=http://localhost:8080 if needed

# Frontend (proxies /api to localhost:8080)
cd frontend; npm ci; npm run dev                  # http://localhost:5173

# Analytics
cd analytics; python -m venv .venv; .venv\Scripts\activate; pip install -e ".[dev]"
$env:ANALYTICS_SERVICE_TOKEN="<from .env>"; uvicorn analytics.main:app --reload
```

## New migration
```powershell
cd backend
dotnet tool restore
dotnet ef migrations add <Name> -p src/InvestigationSuite.Data -s src/InvestigationSuite.Data -o Migrations
```
CI fails if the model changed without a migration (`has-pending-model-changes`).

## Checks CI runs (run them before pushing)
| Part | Commands |
|---|---|
| backend | `dotnet format --verify-no-changes`, `dotnet build -c Release`, `dotnet test` |
| analytics | `ruff check .`, `ruff format --check .`, `mypy`, `pytest` |
| frontend | `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` |

## Secrets rules
- Real values live in `infra/.env` (git-ignored) or `dotnet user-secrets` locally, Key Vault in Azure.
- `gitleaks` runs on every commit and Trivy secret scanning in CI.
- If a secret is ever committed: rotate it first, then clean history. Deleting the line is not enough.

## Data rule
Synthetic or public data only. Never real personal data, never real case material, not even "just to test".
