// Invitation token utilities
import crypto from 'crypto';

export function generateInviteToken(): string {
  // Generate a secure random token
  return crypto.randomBytes(32).toString('hex');
}

export function getTokenExpiration(): Date {
  const ttlHours = parseInt(process.env.INVITE_TOKEN_TTL_HOURS || '72', 10);
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + ttlHours);
  return expiresAt;
}

export function isTokenExpired(expiresAt: string | Date): boolean {
  const expiration = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
  return expiration < new Date();
}

export function getInviteLink(token: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  return `${baseUrl}/convite?token=${token}`;
}
