import 'server-only';
import { api } from '@/lib/server';

export interface AuthProviders {
  /** null = Google login is not set up on the server. */
  googleClientId: string | null;
  /** SMS codes can be sent. */
  otp: boolean;
}

/** Which login buttons work right now. API down → password only. */
export async function getAuthProviders(): Promise<AuthProviders> {
  return api<AuthProviders>('/auth/providers').catch(() => ({ googleClientId: null, otp: false }));
}
