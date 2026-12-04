# Database schema

Source: SDS 5.1 (ER diagram `docs/diagrams/SDS_Fig4_ER_Diagram.png` and the data dictionary). **Change this file and the SDS together, or not at all.**

T02 copies the SQL below to `server/src/db/schema.sql`. All five tables are created at start-up (D7).

## Rules

- SQLite stores the SDS types in its own storage classes. That is expected.
- Times are ISO 8601 strings in **UTC**, for example `2026-12-05T09:30:00.123Z`.
- Booleans are stored as `0` and `1`. Repositories convert them to `true` and `false`.
- Text length limits (`VARCHAR(n)`) are **not enforced by SQLite**. Zod enforces them at the API.
- Every connection runs `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON` (in `database.js`).
- Overall flagged state (BR-03) is calculated in queries: `rules_flagged = 1 OR a manual_flags row exists`. It is never stored twice.

## SQL

```sql
CREATE TABLE IF NOT EXISTS traces (
  id             VARCHAR(36)   PRIMARY KEY,                 -- UUID, created by the server
  timestamp      TIMESTAMP     NOT NULL,                    -- when the LLM call started (from the SDK)
  received_at    TIMESTAMP     NOT NULL,                    -- when the server stored it
  provider       VARCHAR(30)   NOT NULL,                    -- e.g. 'openai'
  model          VARCHAR(100)  NOT NULL,
  prompt         TEXT          NOT NULL,                    -- messages joined as "role: text" lines
  response       TEXT,                                      -- NULL when status = 'error'
  input_tokens   INTEGER,
  output_tokens  INTEGER,
  total_tokens   INTEGER,
  cost_usd       DECIMAL(12,8),                             -- NULL when no price is configured (BR-01)
  latency_ms     INTEGER       NOT NULL CHECK (latency_ms >= 0),
  status         VARCHAR(10)   NOT NULL CHECK (status IN ('success', 'error')),
  error_message  TEXT
);

CREATE INDEX IF NOT EXISTS idx_traces_timestamp  ON traces (timestamp);
CREATE INDEX IF NOT EXISTS idx_traces_model      ON traces (model);
CREATE INDEX IF NOT EXISTS idx_traces_status     ON traces (status);
CREATE INDEX IF NOT EXISTS idx_traces_cost       ON traces (cost_usd);
CREATE INDEX IF NOT EXISTS idx_traces_latency    ON traces (latency_ms);

CREATE TABLE IF NOT EXISTS evaluation_results (
  trace_id           VARCHAR(36)   PRIMARY KEY REFERENCES traces (id) ON DELETE CASCADE,
  rules_flagged      BOOLEAN       NOT NULL DEFAULT FALSE,
  failed_rules       TEXT,                                  -- JSON array of rule names, NULL if none
  evaluated_at       TIMESTAMP     NOT NULL,
  judge_state        VARCHAR(10)   NOT NULL DEFAULT 'not_scored'
                     CHECK (judge_state IN ('not_scored', 'scored', 'failed')),
  judge_score        SMALLINT      CHECK (judge_score BETWEEN 1 AND 5),
  judge_explanation  TEXT,
  judge_model        VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_eval_flagged ON evaluation_results (rules_flagged);

CREATE TABLE IF NOT EXISTS manual_flags (
  trace_id    VARCHAR(36)   PRIMARY KEY REFERENCES traces (id) ON DELETE CASCADE,
  note        VARCHAR(200),
  flagged_at  TIMESTAMP     NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash        CHAR(64)      PRIMARY KEY,              -- SHA-256 of the cookie token
  username          VARCHAR(50)   NOT NULL,
  created_at        TIMESTAMP     NOT NULL,
  last_activity_at  TIMESTAMP     NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_activity ON sessions (last_activity_at);

CREATE TABLE IF NOT EXISTS login_attempts (
  id            INTEGER   PRIMARY KEY,                      -- SQLite assigns it; PostgreSQL would need IDENTITY (NFR-024)
  attempted_at  TIMESTAMP NOT NULL,
  succeeded     BOOLEAN   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_time ON login_attempts (attempted_at);
```

## Column to JSON names

| Column | JSON |
|---|---|
| `received_at` | `receivedAt` |
| `input_tokens`, `output_tokens`, `total_tokens` | `inputTokens`, `outputTokens`, `totalTokens` |
| `cost_usd` | `costUsd` |
| `latency_ms` | `latencyMs` |
| `error_message` | `errorMessage` |
| `rules_flagged`, `failed_rules`, `evaluated_at` | `rulesFlagged`, `failedRules` (array), `evaluatedAt` |
| `judge_state`, `judge_score`, `judge_explanation`, `judge_model` | `judgeState`, `judgeScore`, `judgeExplanation`, `judgeModel` |
| `flagged_at` | `flaggedAt` |

## Search query rules (T09)

- Build the WHERE clause from fixed SQL fragments chosen by which filters are present. Values always go in as bound parameters.
- Text search: `(t.prompt LIKE ? ESCAPE '\' OR t.response LIKE ? ESCAPE '\')` with `%term%`, after escaping `%`, `_` and `\` in the term. `LIKE` ignores case for ASCII text in SQLite.
- Order: `t.timestamp DESC, t.id DESC`. Paging: `LIMIT ? OFFSET ?`. Run a second `SELECT COUNT(*)` with the same WHERE.
