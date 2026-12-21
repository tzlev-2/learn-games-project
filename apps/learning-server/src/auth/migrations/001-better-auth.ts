// מבנה שיצר getMigrations של Better Auth בגרסה 1.7.31.
// נוספו מגבלות ייחוד על זהות הספק ועל חשבון יחיד לכל משתמש במתאם הזה.
export function version1(dialect: 'sqlite' | 'postgres'): string {
  const date = dialect === 'postgres' ? 'timestamptz' : 'date';
  const created = dialect === 'postgres' ? 'timestamptz default CURRENT_TIMESTAMP' : 'date';
  const bool = dialect === 'postgres' ? 'boolean' : 'integer';
  return `
    CREATE TABLE lg_auth_user (
      id text PRIMARY KEY NOT NULL, name text NOT NULL, email text UNIQUE NOT NULL,
      "emailVerified" ${bool} NOT NULL, image text,
      "createdAt" ${created} NOT NULL, "updatedAt" ${created} NOT NULL
    );
    CREATE TABLE lg_auth_session (
      id text PRIMARY KEY NOT NULL, "expiresAt" ${date} NOT NULL, token text UNIQUE NOT NULL,
      "createdAt" ${created} NOT NULL, "updatedAt" ${date} NOT NULL,
      "ipAddress" text, "userAgent" text,
      "userId" text NOT NULL REFERENCES lg_auth_user(id) ON DELETE CASCADE
    );
    CREATE TABLE lg_auth_account (
      id text PRIMARY KEY NOT NULL, "accountId" text NOT NULL, "providerId" text NOT NULL,
      "userId" text NOT NULL REFERENCES lg_auth_user(id) ON DELETE CASCADE,
      "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" ${date},
      "refreshTokenExpiresAt" ${date}, scope text, password text,
      "createdAt" ${created} NOT NULL, "updatedAt" ${date} NOT NULL,
      UNIQUE ("providerId", "accountId")
    );
    CREATE TABLE lg_auth_verification (
      id text PRIMARY KEY NOT NULL, identifier text NOT NULL, value text NOT NULL,
      "expiresAt" ${date} NOT NULL, "createdAt" ${created} NOT NULL, "updatedAt" ${created} NOT NULL
    );
    CREATE INDEX "lg_auth_session_userId_idx" ON lg_auth_session ("userId");
    CREATE UNIQUE INDEX "lg_auth_account_userId_idx" ON lg_auth_account ("userId");
    CREATE INDEX lg_auth_verification_identifier_idx ON lg_auth_verification (identifier);
    INSERT INTO lg_auth_migrations (version, library) VALUES (1, '1.7.31');
  `;
}
