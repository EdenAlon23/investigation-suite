# Security baseline

Scope: the Investigation Suite as designed in `docs/architecture.md`. Assets, in order of impact:
1. **Evidence integrity** (bytes + hashes + custody chain) — if this breaks, evidence is inadmissible.
2. **Case confidentiality** (who is investigated, by whom) — leaks can endanger people and investigations.
3. **Audit trail integrity** — the record that proves 1 and 2 were respected.
4. Credentials and tokens.

## 1. STRIDE threat model

Trust boundaries: **TB1** browser ↔ frontend/nginx (internet), **TB2** nginx ↔ API, **TB3** API ↔ analytics, **TB4** API/migrator ↔ PostgreSQL, **TB5** API ↔ evidence storage, **TB6** developer ↔ repo/CI.

```mermaid
flowchart LR
    U[Investigator browser] -- TB1 --> N[nginx + SPA]
    N -- TB2 --> A[API]
    A -- TB3 --> X[analytics]
    A -- TB4 --> P[(PostgreSQL)]
    A -- TB5 --> S[(Evidence storage)]
    D[Developer / CI] -- TB6 --> R[Repo + images]
```

| # | STRIDE | Threat | Where | Mitigation | Status |
|---|---|---|---|---|---|
| S1 | Spoofing | Credential stuffing / brute force on login | TB1 | Argon2id hashes, progressive delay + lockout (`failed_login_count`, `lockout_ends_at`), rate limiting, TOTP MFA | Model ready; logic wk 2 |
| S2 | Spoofing | Stolen access JWT replayed | TB1/TB2 | 10-min lifetime, `aud`/`iss`/`alg` pinned, `security_stamp` claim checked against DB on sensitive ops | wk 2 |
| S3 | Spoofing | Stolen refresh token | TB1 | HttpOnly+Secure+SameSite=Strict cookie, rotation, reuse detection revokes whole family (`family_id`) | Model ready; wk 2 |
| S4 | Spoofing | Something on the internal network calls analytics | TB3 | Analytics not published; service token, constant-time compare; managed identity/mTLS in Azure | Done (token) |
| T1 | Tampering | Evidence file altered after acquisition | TB5 | SHA-256 at acquisition, re-verification recorded as custody event, WORM/immutable storage, DB stores hash not bytes | Model ready; storage wk 5 |
| T2 | Tampering | Audit/custody rows edited or deleted | TB4 | Role lacks UPDATE/DELETE, trigger blocks even owner, hash chain detects DBA-level edits | **Done + tested** |
| T3 | Tampering | SQL injection | TB2/TB4 | EF Core LINQ (parameterized) only; CA2100 as error; least-privilege DB role | Done |
| T4 | Tampering | Mass assignment / over-posting | TB2 | Request DTOs separate from entities; private setters on entities | Enforced by design |
| T5 | Tampering | Lost update when two investigators edit a case | TB4 | `xmin` optimistic concurrency → 409 | Done (mapping) |
| R1 | Repudiation | "I never opened that case" | all | Every read of case content and every write → `audit_entries` (actor, IP, correlation id), hash-chained | Model ready; middleware wk 2 |
| R2 | Repudiation | Unattributed custody changes | TB5 | `custody_events.actor_user_id` NOT NULL, users never deleted | Done |
| I1 | Info disclosure | IDOR: user reads another case by guessing id | TB2 | Authorization on every request: global role **and** `case_members` row; v7 GUIDs not enumerable (defence-in-depth only) | Model ready; policy wk 2 |
| I2 | Info disclosure | Stack traces / SQL errors to client | TB2 | ProblemDetails, generic messages, no dev exception page outside Development | Done |
| I3 | Info disclosure | XSS steals tokens | TB1 | React escaping, no `dangerouslySetInnerHTML`, strict CSP `'self'`, access token in memory only (not localStorage) | CSP done |
| I4 | Info disclosure | Secrets in git / images | TB6 | `.env` ignored, gitleaks pre-commit, Trivy secret scan, Key Vault refs in Azure | Done |
| I5 | Info disclosure | DB exposed on network | TB4 | Compose binds 127.0.0.1 only; Azure Postgres `publicNetworkAccess: Disabled`, VNet-only | Done |
| I6 | Info disclosure | Case data cached by browser/proxy | TB1 | `Cache-Control: no-store` on API | Done |
| D1 | DoS | Huge evidence upload exhausts memory | TB2/TB5 | Streamed hashing (`IEvidenceHasher` takes a `Stream`), size limits (nginx 50 MB API; large images via direct-to-storage upload) | wk 5 |
| D2 | DoS | Pathological graph query (millions of hops) | TB3 | Depth/edge limits and timeouts on analytics endpoints | wk 3 |
| E1 | Elevation | Analyst grants self Admin | TB2 | Role changes Admin-only, audited, `granted_by_user_id` stored, security stamp rotated | Model ready |
| E2 | Elevation | Container breakout from RCE | runtime | Non-root, chiseled (no shell), read-only FS, `cap_drop: ALL`, `no-new-privileges` | Done |
| E3 | Elevation | Compromised dependency or CI action | TB6 | Lock files, SHA-pinned actions, `npm ci --ignore-scripts`, Dependabot, Dependency Review, Trivy, CodeQL | Done |

## 2. OWASP ASVS 5.0, Level 2 checklist

Status: ✅ done in groundwork · 🟡 designed, implemented in the week shown · ⬜ later. Grouped by ASVS 5.0 chapter.

| Chapter | Requirement (summary) | Status |
|---|---|---|
| V1 Encoding & Sanitization | Output encoding by framework (React, System.Text.Json); parameterized queries only | ✅ |
| V1 | No dynamic SQL / OS command construction from input | ✅ (CA2100 error) |
| V2 Validation & Business Logic | Server-side validation of every input, allow-lists for enums, length limits matching DB | 🟡 wk 2 (domain guards ✅) |
| V2 | Business limits (e.g. evidence can't be verified by a non-member, closed case read-only) | 🟡 wk 2–4 |
| V3 Web Frontend Security | CSP, nosniff, frame-ancestors none, Referrer-Policy, no inline script | ✅ |
| V3 | Cookies: Secure, HttpOnly, SameSite=Strict, `__Host-` prefix | 🟡 wk 2 |
| V4 API & Web Service | Correct HTTP methods, content-type enforced, consistent ProblemDetails errors | 🟡 wk 2 |
| V4 | CORS allow-list, no wildcard with credentials | ✅ |
| V5 File Handling | Size limits, type validation by content not extension, stored outside web root, never executed | 🟡 wk 5 |
| V6 Authentication | Argon2id hashing, no password max length < 64, breached-password check, no composition rules | 🟡 wk 2 |
| V6 | MFA (TOTP) for all users; lockout/throttling | 🟡 wk 2 / wk 10 |
| V7 Session Management | Short access tokens, refresh rotation, logout revokes, absolute session lifetime | 🟡 wk 2 |
| V7 | Re-authentication for sensitive actions (role change, evidence release) | ⬜ wk 10 |
| V8 Authorization | Deny by default; every endpoint has a policy | 🟡 wk 2 |
| V8 | Object-level check (case membership) on every case-scoped request | 🟡 wk 2 |
| V9 Self-contained Tokens | Validate signature, `alg` allow-list, `iss`, `aud`, `exp`, `nbf` | 🟡 wk 2 |
| V10 OAuth & OIDC | Only if external IdP (Entra ID) is added | ⬜ |
| V11 Cryptography | SHA-256 for integrity, Argon2id for passwords, CSPRNG for tokens; MD5/SHA1/Random as errors | ✅ analyzers / 🟡 impl |
| V12 Secure Communication | HTTPS only, HSTS, TLS to Postgres in Azure | ✅ HSTS / 🟡 wk 11 |
| V13 Configuration | Secrets outside code, least-privilege DB roles, hardened containers, debug off in prod | ✅ |
| V13 | Dependency inventory and vulnerability scanning | ✅ |
| V14 Data Protection | Classification on cases, `no-store`, minimal data in logs/tokens | ✅ / 🟡 |
| V15 Secure Coding & Architecture | Threat model maintained, layered architecture enforced by tests | ✅ |
| V16 Security Logging & Error Handling | Security events logged with who/what/when/where, tamper-evident, no secrets in logs | ✅ model / 🟡 wk 2 |

Review this table at every phase boundary (weeks 4, 8, 12).

## 3. Authentication & authorization plan

### Passwords
- **Argon2id** (memory-hard: GPU/ASIC cracking costs memory, not just compute). Start at m = 64 MiB, t = 3, p = 1, tune so one hash takes ~250–500 ms on the API host. OWASP's floor is m = 19 MiB, t = 2, p = 1.
- Store the PHC string (`$argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>`): parameters travel with the hash, so we can raise cost later and rehash on next login.
- 16-byte random salt per user (CSPRNG). Optional pepper from Key Vault.
- Min length 12, max ≥ 128, no composition rules, check against a breached-password list (k-anonymity API or offline list).
- Library choice made at implementation (wk 2), behind `IPasswordHasher`.

### Tokens
| | Access token | Refresh token |
|---|---|---|
| Format | JWT | 256-bit random, opaque |
| Lifetime | 10 min | 8 h absolute (one shift), sliding with rotation |
| Signing | ES256 (asymmetric, key in Key Vault) in Azure; HS256 with ≥32-byte key only in local dev | n/a |
| Stored (client) | JS memory only | `__Host-refresh` cookie: HttpOnly, Secure, SameSite=Strict, Path=/auth/refresh |
| Stored (server) | not stored | SHA-256 hash in `refresh_tokens` |
| Claims | `sub`, `roles`, `sstamp`, `jti`, `iss`, `aud`, `exp`, `nbf` | — |

- **Rotation + reuse detection**: each refresh revokes the used token and issues a new one in the same `family_id`. If a revoked token is presented again, someone copied it: revoke the whole family and audit `auth.refresh.reuse`.
- **Revocation**: password change, role change or deactivation rotates `security_stamp`; sensitive endpoints compare the token's `sstamp` to the DB.
- **CSRF**: the only cookie-authenticated endpoint is `/auth/refresh`. SameSite=Strict plus an Origin header check plus a required custom header. Every other endpoint uses `Authorization: Bearer`, which browsers never attach automatically.

### Authorization (RBAC + case ACL)
Two questions, both must be yes:
1. **Global role** (what kind of action): `Admin` manages users and roles but does **not** see case content by default. `Investigator` creates cases and registers evidence. `Analyst` runs analytics on cases they're a member of. `Auditor` reads the audit log, read-only.
2. **Case membership** (where): a `case_members` row with a case role (`Lead`, `Investigator`, `Analyst`, `Viewer`). This is the need-to-know rule and blocks IDOR.

Implementation (wk 2): ASP.NET Core policy-based authorization. A `CaseAccessRequirement(minimumCaseRole)` with a handler that reads the route's `caseId` and checks `case_members` (PK lookup). Controllers carry `[Authorize(Policy = ...)]`; the fallback policy requires an authenticated user, so a forgotten attribute is deny-by-default. Every decision, allow or deny, on case content is written to `audit_entries`.

### Service-to-service
API → analytics: shared token (≥32 chars) in `X-Service-Token`, compared in constant time. Azure: replace with managed identity tokens validated by analytics, network-restricted to the Container Apps environment.
