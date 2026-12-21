import { googleProvider } from './google';
import { createAdapter, type AuthConfig, type TeacherAuth } from './adapter';
export type { AuthConfig, TeacherAuth } from './adapter';
export type { AuthStorage } from './storage';

export interface GoogleAuthConfig extends AuthConfig {
  clientId: string;
  clientSecret: string;
}

/** מפעל שרת בלבד. כשל תצורה עוצר את האתחול לפני פתיחת נתיבי המורה. */
export async function createGoogleAuth(config: GoogleAuthConfig): Promise<TeacherAuth> {
  const { clientId, clientSecret, origin, storage, secret } = config;
  if (!clientId?.trim() || !clientSecret?.trim())
    throw new Error('Missing Google OAuth credentials');
  return createAdapter({ origin, storage, secret }, googleProvider(clientId, clientSecret));
}
