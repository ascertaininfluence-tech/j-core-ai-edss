import crypto from 'node:crypto';
import type { UserProfile, UserRole } from './types';

interface StoredAccount {
  username: string;
  name: string;
  role: UserRole;
  envPasscodeKey: string;
  fallbackScryptHash: string; // salt:hash (scrypt, N=16384, r=8, p=1, keylen=64)
}

const ACCOUNTS: Record<string, StoredAccount> = {
  ceo: {
    username: 'ceo',
    name: 'MD. ABDULLAH AL JUBAYER (CEO / Lead Architect)',
    role: 'EXECUTIVE',
    envPasscodeKey: 'EDSS_CEO_PASSCODE',
    fallbackScryptHash:
      'cd98b33b853ae37a09ab6fb467b42eeb:dd9ebcdd3c9571fcf688ee8b86bc358aa54f973170ae730f77f20750352ee6bb5910e571e38a473ad6e68979caf62007d111024b01743b9b68736b1366907d2c',
  },
  manager: {
    username: 'manager',
    name: 'Operations & Supply Chain Manager',
    role: 'OPERATIONS',
    envPasscodeKey: 'EDSS_MANAGER_PASSCODE',
    fallbackScryptHash:
      'e67d442a1018a8d9bfabcc61eb69e3e5:c7ce6a378b9c56049f6698039a1744dc1745d6cdc82c3b8c5486f65857f6a8bfd24ca85ade53836d1833663742a511cbb17bd92794a0e1cd81a89ca8bec81a35',
  },
};

const globalAuth = globalThis as typeof globalThis & {
  __edssSessionSecret?: Buffer;
  __edssRevokedTokens?: Set<string>;
};

function getSessionSecret(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (!globalAuth.__edssSessionSecret) {
    globalAuth.__edssSessionSecret = crypto.randomBytes(32);
  }
  return globalAuth.__edssSessionSecret;
}

function getRevokedTokens(): Set<string> {
  if (!globalAuth.__edssRevokedTokens) {
    globalAuth.__edssRevokedTokens = new Set<string>();
  }
  return globalAuth.__edssRevokedTokens;
}

function verifyScryptHash(password: string, saltAndHash: string): boolean {
  const [salt, expectedHex] = saltAndHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function authenticateUser(
  username: string,
  password: string
): UserProfile | null {
  const normalized = username.trim().toLowerCase();
  const account = ACCOUNTS[normalized];
  if (!account || typeof password !== 'string' || password.length === 0) {
    return null;
  }

  const configuredOverride = process.env[account.envPasscodeKey]?.trim();
  if (configuredOverride) {
    const providedBuf = Buffer.from(password, 'utf8');
    const expectedBuf = Buffer.from(configuredOverride, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }
  } else {
    if (!verifyScryptHash(password, account.fallbackScryptHash)) {
      return null;
    }
  }

  return {
    username: account.username,
    name: account.name,
    role: account.role,
  };
}

interface TokenPayload {
  username: string;
  name: string;
  role: UserRole;
  jti: string;
  exp: number;
}

export function issueSessionToken(user: UserProfile): string {
  const payload: TokenPayload = {
    username: user.username,
    name: user.name,
    role: user.role,
    jti: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(authHeader: string | null): UserProfile | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    if (getRevokedTokens().has(parsed.jti)) {
      return null;
    }
    return {
      username: parsed.username,
      name: parsed.name,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export function revokeSessionToken(authHeader: string | null): void {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const token = authHeader.slice(7).trim();
  const [encoded] = token.split('.');
  if (!encoded) return;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (parsed.jti) {
      getRevokedTokens().add(parsed.jti);
    }
  } catch {
    // ignore malformed token on logout
  }
}
