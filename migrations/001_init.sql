-- CoachFlow database schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Single-row config for the trainer
CREATE TABLE IF NOT EXISTS auth_config (
  id          SERIAL PRIMARY KEY,
  trainer_name TEXT NOT NULL DEFAULT 'Coach',
  password_hash TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clients managed by the trainer
CREATE TABLE IF NOT EXISTS clients (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  goal        TEXT,
  birth_date  DATE,
  start_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  notes       TEXT,
  photo_base64 TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Workout plans (one client can have multiple plans)
CREATE TABLE IF NOT EXISTS workout_plans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  start_date  DATE,
  end_date    DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Days within a plan (e.g. "Segunda-Feira — Pernas")
CREATE TABLE IF NOT EXISTS workout_days (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id     UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  day_label   TEXT NOT NULL,
  focus_area  TEXT,
  day_order   INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Exercises assigned to a day
CREATE TABLE IF NOT EXISTS workout_exercises (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id          UUID NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
  exercise_name   TEXT NOT NULL,
  sets            INTEGER NOT NULL DEFAULT 3,
  reps            TEXT NOT NULL DEFAULT '10',
  notes           TEXT,
  exercise_order  INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Exercise library (pre-seeded + custom entries)
CREATE TABLE IF NOT EXISTS exercises (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  muscle_group  TEXT NOT NULL,
  equipment     TEXT,
  is_custom     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS clients_updated_at ON clients;
CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS workout_plans_updated_at ON workout_plans;
CREATE TRIGGER workout_plans_updated_at
  BEFORE UPDATE ON workout_plans
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
