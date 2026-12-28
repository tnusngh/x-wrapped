-- X Wrapped database schema (Postgres). Run with: npm run db:migrate
-- Safe to run many times.

-- One row per (username, year, mode). It is both the saved result AND the job record:
--   status = 'pending' → a server is fetching it (lease_until says until when it may hold it)
--   status = 'ready'   → data holds the finished Wrapped
--   status = 'error'   → the last fetch failed (error says why); it is retried after a pause
CREATE TABLE IF NOT EXISTS wrapped (
  username     text        NOT NULL,              -- always lowercase
  year         int         NOT NULL,
  mode         text        NOT NULL CHECK (mode IN ('demo', 'x')),
  status       text        NOT NULL CHECK (status IN ('pending', 'ready', 'error')),
  data         jsonb,                              -- kept during a refresh, so old data is served meanwhile
  error        text,
  error_code   int,
  attempts     int         NOT NULL DEFAULT 0,
  lease_until  timestamptz,
  ready_at     timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (username, year, mode)
);

-- Finds stuck jobs fast (for monitoring / cleanup).
CREATE INDEX IF NOT EXISTS wrapped_pending_idx ON wrapped (lease_until) WHERE status = 'pending';

-- How much of the X API we used each month (to watch cost).
CREATE TABLE IF NOT EXISTS x_usage (
  month        text        PRIMARY KEY,           -- e.g. '2026-12'
  fetches      int         NOT NULL DEFAULT 0,
  posts_read   bigint      NOT NULL DEFAULT 0,
  updated_at   timestamptz NOT NULL DEFAULT now()
);


-- One row per checkout. An order pays for one X account's Wrapped (see src/lib/server/orders.ts, which also creates this).
CREATE TABLE IF NOT EXISTS orders (
  id           text        PRIMARY KEY,           -- random and unguessable
  provider     text        NOT NULL,              -- 'razorpay' or 'dodo'
  ref          text        NOT NULL,              -- their id for the checkout
  currency     text        NOT NULL,
  amount       int         NOT NULL,              -- paise / cents
  status       text        NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid')),
  used_by      text,                               -- the X account it was spent on
  created_at   timestamptz NOT NULL DEFAULT now(),
  paid_at      timestamptz,
  used_at      timestamptz
);
