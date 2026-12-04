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
