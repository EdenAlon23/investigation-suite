# Shared domain model & ERD

Every module plugs into the same core: **Case → Evidence → Entities/Relationships**, with **custody** and **audit** wrapped around it.
Code: `backend/src/InvestigationSuite.Core/Domain/Entities`, mapping: `backend/src/InvestigationSuite.Data/Configurations`, migrations: `backend/src/InvestigationSuite.Data/Migrations`.

## ERD

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : grants
    users ||--o{ refresh_tokens : owns
    users ||--o{ cases : "leads (lead_investigator_id)"
    cases ||--o{ case_members : "ACL"
    users ||--o{ case_members : "member of"
    cases ||--o{ evidence_items : contains
    users ||--o{ evidence_items : "acquired_by"
    evidence_items ||--o{ custody_events : "chain of custody"
    users ||--o{ custody_events : actor
    cases ||--o{ entities : contains
    entities ||--o{ entity_sources : "cited by"
    evidence_items ||--o{ entity_sources : supports
    cases ||--o{ relationships : contains
    entities ||--o{ relationships : "source"
    entities ||--o{ relationships : "target"
    evidence_items ||--o{ relationships : "proves"
    users |o--o{ audit_entries : actor

    users {
        uuid id PK
        varchar email UK "lowercase"
        varchar password_hash "Argon2id PHC"
        uuid security_stamp
        bool is_active
        int failed_login_count
        timestamptz lockout_ends_at
    }
    roles {
        uuid id PK
        varchar name UK "Admin|Investigator|Analyst|Auditor"
    }
    user_roles {
        uuid user_id PK,FK
        uuid role_id PK,FK
        uuid granted_by_user_id FK
        timestamptz granted_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        char64 token_hash UK
        uuid family_id
        timestamptz expires_at
        timestamptz revoked_at
        uuid replaced_by_token_id
    }
    cases {
        uuid id PK
        varchar case_number UK
        varchar title
        text status
        text classification
        uuid lead_investigator_id FK
        xid xmin "concurrency token"
    }
    case_members {
        uuid case_id PK,FK
        uuid user_id PK,FK
        text role "Lead|Investigator|Analyst|Viewer"
    }
    evidence_items {
        uuid id PK
        uuid case_id FK
        varchar evidence_number "UK with case_id"
        text type
        varchar storage_uri
        bigint size_bytes
        char64 sha256 "CHECK hex"
        uuid acquired_by_user_id FK
        timestamptz acquired_at
        text status
    }
    custody_events {
        bigint id PK "identity ALWAYS"
        uuid evidence_item_id FK
        text action
        uuid actor_user_id FK
        timestamptz occurred_at
        char64 sha256_at_event
        bool hash_matched
    }
    entities {
        uuid id PK
        uuid case_id FK
        text kind
        varchar normalized_value "UK with case_id+kind"
        jsonb attributes_json
        numeric risk_score "0-100"
    }
    entity_sources {
        uuid entity_id PK,FK
        uuid evidence_item_id PK,FK
        varchar locator PK
        text module
        numeric confidence "0-1"
    }
    relationships {
        uuid id PK
        uuid case_id FK
        uuid source_entity_id FK
        uuid target_entity_id FK
        text type
        uuid evidence_item_id FK
        numeric amount "38,18"
        varchar asset
        varchar external_reference "txid / bank ref"
        timestamptz occurred_at
    }
    audit_entries {
        bigint id PK "identity ALWAYS"
        timestamptz occurred_at
        uuid actor_user_id FK
        varchar action
        uuid case_id "no FK on purpose"
        char64 previous_hash
        char64 hash UK
    }
```

## How each module plugs in

| Module | Writes | Example |
|---|---|---|
| A ChainTrace | `entities` (CryptoWallet, Exchange), `relationships` (TransferredTo, amount+asset, txid) | wallet → peel chain → exchange deposit address |
| B Bank statements | `entities` (BankAccount, Person, MoneyServiceBusiness), `relationships` (TransferredTo, DepositedTo) | 9 cash deposits of 48,000 ILS in 9 days |
| C Timeline | `evidence_items` (Log, BrowserArtifact, MobileExtraction) + timeline rows (own table, later) referencing evidence | Chrome history row cites `History.sqlite:urls#4412` |
| D Entity extractor | `entities` + `entity_sources` (locator = page/line) | IBAN found on page 3 of a PDF |

Graph algorithms (peel-chain detection, cycles, fan-in/fan-out) run in **analytics** (Python), reading/writing through the .NET API. The DB stores the graph as an adjacency list; that's enough for case-sized graphs (10⁴–10⁶ edges). If whole-blockchain traversal is needed later, a graph DB/columnar store is a separate read model, not a replacement.

## Design decisions (defend these in an interview)

**Why one generic `entities` + `relationships` table instead of `wallets`, `bank_accounts`, `phones` tables?**
Investigations are about links *across* types (a phone → a person → an IBAN → a money changer → a wallet). One node table lets a single query traverse all of them, and a new kind is an enum value, not a migration. Kind-specific details go in `attributes_json` (jsonb); anything we filter on gets a real column. Trade-off: weaker per-kind constraints, mitigated by domain validation in Core.

**Why is every fact tied to evidence (`entity_sources`, `relationships.evidence_item_id`)?**
Admissibility. Every claim in the case file must trace back to an exhibit and a location inside it. If an exhibit is challenged, `entity_sources(evidence_item_id)` instantly lists everything that depended on it.

**Why entities are scoped per case, with a second non-unique index on `(kind, normalized_value)`?**
Need-to-know: a user only sees entities in cases they belong to. But the global index makes "this wallet appears in 3 other cases" one index seek, which is exactly the cross-case intelligence an analyst wants. The service layer decides whether to reveal the *existence* of the other case.

**Index justification**

| Index | Query it serves |
|---|---|
| `users(email)` UNIQUE | login lookup; no duplicate accounts |
| `user_roles(user_id, role_id)` PK + `(role_id)` | roles of a user / users in a role |
| `refresh_tokens(token_hash)` UNIQUE, `(family_id)`, `(user_id, expires_at)` | refresh lookup, reuse-detection family revoke, logout-all + cleanup |
| `cases(case_number)` UNIQUE, `(status, updated_at)` | human id lookup; dashboard list |
| `case_members(case_id, user_id)` PK + `(user_id)` | authorization check on every request; "my cases" |
| `evidence_items(case_id, evidence_number)` UNIQUE | exhibit numbering per case; list evidence of a case (leading column) |
| `evidence_items(sha256)` | same file already registered in any case? |
| `custody_events(evidence_item_id, occurred_at)` | render chain of custody in order |
| `entities(case_id, kind, normalized_value)` UNIQUE | dedupe on re-import (idempotent ingestion) |
| `entities(kind, normalized_value)` | cross-case hit |
| `relationships(case_id, source_entity_id, occurred_at)` / `(case_id, target_entity_id, occurred_at)` | outflows / inflows of a node in time order (fund tracing both directions) |
| `relationships(external_reference)` | find by txid / bank reference |
| `audit_entries(case_id, occurred_at)`, `(actor_user_id, occurred_at)`, `(hash)` UNIQUE | auditor views by case and by user; chain integrity |

Every FK column has an index (PostgreSQL does NOT create them automatically; without one, deleting/updating a parent seq-scans the child).

**FK delete behaviour.** `Restrict` everywhere business data is involved: deleting a user or case must never silently delete evidence or history. `Cascade` only for pure dependents with no evidential value (a user's `user_roles`, `refresh_tokens`; an entity's `entity_sources`). Users are deactivated, cases archived; neither is deleted.

**Types.**
- `uuid` v7 keys: time-ordered (no random B-tree page splits like v4), generated in the app, not guessable.
- `bigint identity ALWAYS` for `audit_entries` and `custody_events`: strict insertion order, and the app cannot choose ids.
- `timestamptz`, UTC enforced in the domain (`Guard.Utc`). Convert to Asia/Jerusalem only in the UI.
- `numeric(38,18)` for amounts: exact decimal, fits 18-decimal ERC-20 tokens. Never floating point for money.
- Enums stored as text: readable in raw SQL and in exports; reordering an enum can't corrupt data.
- `char(64)` + `CHECK (sha256 ~ '^[0-9a-f]{64}$')`: the DB itself rejects a malformed hash.
- `xmin` as the concurrency token on `cases`: two investigators editing the same case get a conflict, not a silent overwrite.

**Append-only, two fences** (migration `AppendOnlyGuards`):
1. The API's DB role `suite_app` has `UPDATE/DELETE/TRUNCATE` revoked on `audit_entries` and `custody_events`.
2. A trigger raises on any UPDATE/DELETE/TRUNCATE, even for the table owner.
Plus **detection**: each audit row stores `SHA-256(previous_hash ‖ fields)`; altering any row breaks every hash after it. Verified locally: as `suite_app`, `UPDATE audit_entries` → `permission denied`; as owner → trigger exception; `DROP TABLE` → `must be owner`.
