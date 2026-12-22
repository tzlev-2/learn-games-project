// גרסה פיזית 1. סדר הרצה קבוע, כולל אחרי כשל חלקי. אינדקסים נפרדים לתחום הזהות.
export const identityMigrations = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS lg_identity_v1 (
      entity TEXT NOT NULL, id TEXT NOT NULL, revision INTEGER NOT NULL CHECK (revision > 0),
      workspace_id TEXT, learner_id TEXT, subject TEXT, token_hash TEXT,
      code_hash TEXT, claim_hash TEXT, pending_until BIGINT, payload TEXT NOT NULL,
      PRIMARY KEY (entity, id)
    )`,
      'CREATE INDEX IF NOT EXISTS lg_identity_scope_v1 ON lg_identity_v1 (entity, workspace_id, learner_id)',
      'CREATE INDEX IF NOT EXISTS lg_identity_member_v1 ON lg_identity_v1 (entity, subject, workspace_id, learner_id)',
      'CREATE UNIQUE INDEX IF NOT EXISTS lg_identity_token_v1 ON lg_identity_v1 (entity, token_hash)',
      'CREATE UNIQUE INDEX IF NOT EXISTS lg_identity_code_v1 ON lg_identity_v1 (code_hash)',
      'CREATE UNIQUE INDEX IF NOT EXISTS lg_identity_claim_v1 ON lg_identity_v1 (claim_hash)',
      'CREATE INDEX IF NOT EXISTS lg_identity_pending_v1 ON lg_identity_v1 (pending_until)'
    ]
  },
  {
    version: 2,
    statements: [
      `CREATE TABLE IF NOT EXISTS lg_identity_privacy_v1 (
        scope_hash TEXT PRIMARY KEY NOT NULL, schema_version INTEGER NOT NULL,
        workspace_id TEXT, learner_id TEXT UNIQUE, state TEXT NOT NULL, days BIGINT,
        CHECK (days IS NULL OR (days > 0 AND days <= 9007199254740991)),
        CHECK (
          (state = 'done' AND workspace_id IS NULL AND learner_id IS NULL AND days IS NULL)
          OR (state IN ('retention', 'pending') AND workspace_id IS NOT NULL AND learner_id IS NOT NULL
            AND (state = 'retention' OR days IS NULL))
        )
      )`,
      'CREATE INDEX IF NOT EXISTS lg_identity_retry_v1 ON lg_identity_privacy_v1 (workspace_id, state)',
      'CREATE INDEX IF NOT EXISTS lg_identity_learner_v1 ON lg_identity_v1 (learner_id)'
    ]
  }
] as const;
