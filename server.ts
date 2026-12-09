import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const UPSTREAM_API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'https://projectsapi.implicitarts.net'
).replace(/\/+$/, '');

async function forwardUpstream(
  upstreamUrl: string,
  init: RequestInit,
  res: Response
): Promise<void> {
  try {
    const upstreamRes = await fetch(upstreamUrl, init);
    res.status(upstreamRes.status);

    if (upstreamRes.status === 204) {
      res.end();
      return;
    }

    const contentType = upstreamRes.headers.get('content-type') || 'application/json';
    const bodyText = await upstreamRes.text();

    res.setHeader('Content-Type', contentType);
    res.send(bodyText);
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : 'Upstream request failed.';
    res.status(502).json({
      title: 'Bad Gateway',
      detail: `Failed to reach upstream API at ${upstreamUrl}: ${detail}`,
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Scoped API proxy routes (avoids browser CORS blocks against the upstream API)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    await forwardUpstream(
      `${UPSTREAM_API_BASE_URL}/api/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ username, password }),
      },
      res
    );
  });

  app.get('/api/projects', async (req: Request, res: Response) => {
    const rawTag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const upstreamUrl = rawTag
      ? `${UPSTREAM_API_BASE_URL}/api/projects?tag=${encodeURIComponent(rawTag)}`
      : `${UPSTREAM_API_BASE_URL}/api/projects`;

    await forwardUpstream(
      upstreamUrl,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      },
      res
    );
  });

  app.post('/api/projects', async (req: Request, res: Response) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    const authHeader = req.header('authorization');
    if (authHeader) {
      headers.Authorization = authHeader;
    }

    const idempotencyKey = req.header('idempotency-key');
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }

    await forwardUpstream(
      `${UPSTREAM_API_BASE_URL}/api/projects`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(req.body ?? {}),
      },
      res
    );
  });

  app.put('/api/projects/:id', async (req: Request, res: Response) => {
    const projectId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!projectId) {
      res.status(400).json({ title: 'Bad Request', detail: 'Project ID is required.' });
      return;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    const authHeader = req.header('authorization');
    if (authHeader) {
      headers.Authorization = authHeader;
    }

    await forwardUpstream(
      `${UPSTREAM_API_BASE_URL}/api/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify(req.body ?? {}),
      },
      res
    );
  });

  app.delete('/api/projects/:id', async (req: Request, res: Response) => {
    const projectId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!projectId) {
      res.status(400).json({ title: 'Bad Request', detail: 'Project ID is required.' });
      return;
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const authHeader = req.header('authorization');
    if (authHeader) {
      headers.Authorization = authHeader;
    }

    await forwardUpstream(
      `${UPSTREAM_API_BASE_URL}/api/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'DELETE',
        headers,
      },
      res
    );
  });

  app.get('/api/imagekit/auth', async (req: Request, res: Response) => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const authHeader = req.header('authorization');
    if (authHeader) {
      headers.Authorization = authHeader;
    }

    await forwardUpstream(
      `${UPSTREAM_API_BASE_URL}/api/imagekit/auth`,
      {
        method: 'GET',
        headers,
      },
      res
    );
  });

  const isProd =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT} (upstream API: ${UPSTREAM_API_BASE_URL})`);
  });
}

startServer();
