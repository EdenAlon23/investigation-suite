#!/usr/bin/env bash
# Runs once, on first start of an empty Postgres volume (docker-entrypoint-initdb.d).
#
# Least privilege, two roles:
#   suite_migrator : owns the schema, runs EF Core migrations (DDL). Used only by the migrator job.
#   suite_app      : what the API connects as. DML only, never DDL. UPDATE/DELETE/TRUNCATE on the
#                    append-only tables is revoked by the AppendOnlyGuards migration.
# WHY: if the API is compromised (e.g. SQL injection we missed), the attacker cannot DROP tables,
# rewrite the audit log, or alter custody history.
set -euo pipefail

: "${MIGRATOR_PASSWORD:?MIGRATOR_PASSWORD must be set}"
: "${APP_PASSWORD:?APP_PASSWORD must be set}"

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v migrator_pw="$MIGRATOR_PASSWORD" -v app_pw="$APP_PASSWORD" -v db="$POSTGRES_DB" <<'EOSQL'
CREATE ROLE suite_migrator LOGIN PASSWORD :'migrator_pw';
CREATE ROLE suite_app LOGIN PASSWORD :'app_pw';

REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO suite_migrator, suite_app;

GRANT USAGE, CREATE ON SCHEMA public TO suite_migrator;
GRANT USAGE ON SCHEMA public TO suite_app;

-- Every table/sequence the migrator creates is automatically usable (DML only) by the app.
ALTER DEFAULT PRIVILEGES FOR ROLE suite_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO suite_app;
ALTER DEFAULT PRIVILEGES FOR ROLE suite_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO suite_app;
EOSQL
