// מיגרציה ראשונה. לכל תחום טבלה נפרדת גם כששניהם יושבים על אותו ספק.
export const tables = { content: 'lg_content_v1', tracking: 'lg_tracking_v1' } as const;
export type Domain = keyof typeof tables;
export function migrationV1(domain: Domain) {
  return `CREATE TABLE IF NOT EXISTS ${tables[domain]} (
    workspace_id TEXT NOT NULL, learner_id TEXT NOT NULL, stream_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0), payload TEXT NOT NULL,
    PRIMARY KEY (workspace_id, learner_id, stream_id, revision)
  )`;
}
