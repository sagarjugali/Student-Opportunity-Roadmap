import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DEFAULT_ADMIN_EMAIL = 'srujands87@gmail.com';

// Server-side signing secret: reads from process.env with an in-memory random fallback
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

// In-memory claimed admin password hash (used ONLY when process.env.ADMIN_PASSWORD is not set)
interface ClaimedAdminHash {
  salt: string;
  hash: string;
}
let claimedAdminHash: ClaimedAdminHash | null = null;
let bootstrapLock = false;

// Active revoked tokens set (for clean server-side logout)
const revokedTokens = new Set<string>();

function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL).toLowerCase();
}

function getEnvAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || '';
}

function hashPassword(password: string): ClaimedAdminHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScryptHash(password: string, stored: ClaimedAdminHash): boolean {
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminPassword(password: string): boolean {
  const envPass = getEnvAdminPassword();
  // Configured process.env password always takes precedence over any claimed fallback hash
  if (envPass) {
    return timingSafeCompareText(password, envPass);
  }
  if (!claimedAdminHash) return false;
  return verifyScryptHash(password, claimedAdminHash);
}

interface AdminTokenPayload {
  sub: string;
  email: string;
  role: 'Admin';
  exp: number;
  jti: string;
}

function signAdminToken(email: string): string {
  const payload: AdminTokenPayload = {
    sub: 'admin-server-verified',
    email,
    role: 'Admin',
    exp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): AdminTokenPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
    if (payload.role !== 'Admin' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Check whether admin password is configured via env or already claimed
  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(getEnvAdminPassword());
    const claimed = Boolean(claimedAdminHash);
    res.json({
      adminEmail: getConfiguredAdminEmail(),
      configured: envConfigured || claimed,
      requiresSetup: !envConfigured && !claimed,
    });
  });

  // One-time first-run admin password setup (locked once claimed or when ADMIN_PASSWORD env is set)
  app.post('/api/admin/auth/bootstrap', (req: Request, res: Response) => {
    if (getEnvAdminPassword() || claimedAdminHash || bootstrapLock) {
      return res.status(409).json({
        error: 'Admin password is already configured.',
      });
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedEmail = getConfiguredAdminEmail();

    if (email !== expectedEmail) {
      return res.status(403).json({
        error: `Admin setup is restricted to the designated admin email (${expectedEmail}).`,
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: 'Please choose a strong password of at least 8 characters.',
      });
    }

    bootstrapLock = true;
    try {
      claimedAdminHash = hashPassword(password);
      const token = signAdminToken(expectedEmail);
      return res.status(201).json({
        token,
        admin: {
          id: 'user-admin-verified',
          full_name: 'Platform Review Admin',
          email: expectedEmail,
          role: 'Admin',
        },
      });
    } finally {
      bootstrapLock = false;
    }
  });

  // Server-verified Admin login
  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedEmail = getConfiguredAdminEmail();

    if (email !== expectedEmail) {
      return res.status(401).json({ error: 'Invalid admin email or password.' });
    }

    if (!getEnvAdminPassword() && !claimedAdminHash) {
      return res.status(409).json({
        error: 'Admin password has not been set yet. Complete the first-run Admin setup first.',
      });
    }

    if (!verifyAdminPassword(password)) {
      return res.status(401).json({ error: 'Invalid admin email or password.' });
    }

    const token = signAdminToken(expectedEmail);
    return res.json({
      token,
      admin: {
        id: 'user-admin-verified',
        full_name: 'Platform Review Admin',
        email: expectedEmail,
        role: 'Admin',
      },
    });
  });

  // Verify Bearer token
  app.get('/api/admin/auth/session', (req: Request, res: Response) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing token' });
    }
    const token = header.slice('Bearer '.length);
    const payload = verifyAdminToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    return res.json({
      admin: {
        id: 'user-admin-verified',
        full_name: 'Platform Review Admin',
        email: payload.email,
        role: 'Admin',
      },
    });
  });

  app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      revokedTokens.add(header.slice('Bearer '.length));
    }
    return res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Student Opportunity Roadmap running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
