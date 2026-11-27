BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0 CHECK(session_version>=0);
ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_version INTEGER NOT NULL DEFAULT 0 CHECK(admin_version>=0);
CREATE TABLE IF NOT EXISTS program_settings (
 singleton BOOLEAN PRIMARY KEY DEFAULT true CHECK(singleton),
 factory_name TEXT NOT NULL CHECK(length(btrim(factory_name)) BETWEEN 1 AND 160),
 phone TEXT NOT NULL DEFAULT '' CHECK(length(phone)<=60),
 address TEXT NOT NULL DEFAULT '' CHECK(length(address)<=500),
 version INTEGER NOT NULL DEFAULT 0,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_by UUID REFERENCES users(id)
);
INSERT INTO program_settings(singleton,factory_name) VALUES(true,'مصنع الأخشاب والأثاث') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS administration_operations (
 operation_id UUID PRIMARY KEY, actor_id UUID NOT NULL REFERENCES users(id),
 payload_hash TEXT NOT NULL, result JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS administration_audit (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 operation_id UUID NOT NULL UNIQUE REFERENCES administration_operations(operation_id) DEFERRABLE INITIALLY DEFERRED,
 actor_id UUID NOT NULL REFERENCES users(id), actor_name TEXT NOT NULL,
 action TEXT NOT NULL, target_id UUID, target_name TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),
 before_state JSONB NOT NULL DEFAULT '{}', after_state JSONB NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_administration_audit_date ON administration_audit(created_at DESC,id);
CREATE OR REPLACE FUNCTION administration_immutable_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Administration history is immutable' USING ERRCODE='23514'; END $$;
DROP TRIGGER IF EXISTS administration_audit_immutable ON administration_audit;
CREATE TRIGGER administration_audit_immutable BEFORE UPDATE OR DELETE ON administration_audit FOR EACH ROW EXECUTE FUNCTION administration_immutable_history();
DROP TRIGGER IF EXISTS administration_operations_immutable ON administration_operations;
CREATE TRIGGER administration_operations_immutable BEFORE UPDATE OR DELETE ON administration_operations FOR EACH ROW EXECUTE FUNCTION administration_immutable_history();
COMMIT;
