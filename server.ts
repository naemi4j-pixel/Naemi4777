import express from 'express';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { BIBLE_BOOK_MAP } from './src/data/bibleBooks';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MONITA_WEBSITE_ORIGIN = 'https://temp-ydtxcuaznwdjqewkbgag.webadorsite.com';
const BIBLESERVER_ORIGIN = 'https://www.bibleserver.com';

const ALLOWED_MEDIA_HOSTS = new Set([
  'static-cos.mureka.ai',
  'storage.aisongmaker.io',
]);

interface PlaylistTrackSource {
  id: string;
  title: string;
  audioUrl: string;
  coverUrl: string;
  coverContentType: string;
}

const PLAYLIST_TRACKS: Record<string, PlaylistTrackSource> = {
  'aufstehen-koala': {
    id: 'aufstehen-koala',
    title: 'Aufstehen, Koala!',
    audioUrl:
      'https://static-cos.mureka.ai/cos-prod/song/audio/20260821/music_156585257205762_FEpShvX22fJmKS3nGXtuFc_vcfllg.mp3',
    coverUrl:
      'https://static-cos.mureka.ai/cos-prod/files/156356971724801/20260821/da0b26d1-5bcc-4fd0-99df-e69da48c9c55.jpg',
    coverContentType: 'image/jpeg',
  },
  'schlaf-gut-koala': {
    id: 'schlaf-gut-koala',
    title: 'Schlaf gut, lieber Koala',
    audioUrl:
      'https://static-cos.mureka.ai/cos-prod/song/basic-audio/20260822/music_156614254526466_7xY5RAG76imJ8LKQibYdp9_bmezqw.mp3',
    coverUrl:
      'https://static-cos.mureka.ai/cos-prod/files/156610783870977/20260822/acb1bbbe-5c44-4a18-a4fa-8f1630f2c17f.jpg',
    coverContentType: 'image/jpeg',
  },
  'jeden-tag': {
    id: 'jeden-tag',
    title: 'Jeden Tag',
    audioUrl: 'https://storage.aisongmaker.io/audio/93aa1b23-1b41-4029-b310-1452d169b839.mp3',
    coverUrl: 'https://storage.aisongmaker.io/image/2026/11/origin-b2509d2a-8ebe-44a0-9aba-d931c05d2819.png',
    coverContentType: 'image/png',
  },
};

interface BibleVerse {
  verse: number;
  heading?: string;
  text: string;
}

interface BibleChapterPayload {
  bookId: string;
  bookName: string;
  chapter: number;
  translation: string;
  verses: BibleVerse[];
}

const chapterCache = new Map<string, BibleChapterPayload>();
const MAX_CACHE_ENTRIES = 200;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&bdquo;/g, '„')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&sbquo;/g, '‚')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function cleanText(rawHtml: string): string {
  const withoutComments = rawHtml.replace(/<!--[\s\S]*?-->/g, '');
  const withoutTags = withoutComments.replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(withoutTags)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function parseEinheitsuebersetzungHtml(html: string): BibleVerse[] {
  const verses: BibleVerse[] = [];
  // Capture optional <h3> section headings and individual verse spans in document order
  const tokenRe =
    /<h3[^>]*>([\s\S]*?)<\/h3>|<span class="verse-number[^"]*">([\s\S]*?)<\/span>[\s\S]*?<span class="verse-content--hover">([\s\S]*?)<\/span>/g;

  let pendingHeading: string | undefined;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(html)) !== null) {
    if (match[1] !== undefined) {
      const h = cleanText(match[1]);
      if (h && h.length < 180) {
        pendingHeading = h;
      }
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const numStr = cleanText(match[2]).replace(/[^0-9]/g, '');
      const verseNum = Number(numStr);
      const text = cleanText(match[3]);
      if (Number.isInteger(verseNum) && verseNum > 0 && text.length > 0) {
        verses.push({
          verse: verseNum,
          ...(pendingHeading ? { heading: pendingHeading } : {}),
          text,
        });
        pendingHeading = undefined;
      }
    }
  }
  return verses;
}

async function startServer() {
  const app = express();

  // 1. Real Einheitsübersetzung (EU) Bible endpoint (strictly allowlisted book + chapter)
  app.get('/api/bible', async (req, res) => {
    try {
      const rawBook = typeof req.query.book === 'string' ? req.query.book.trim().toLowerCase() : 'gen';
      const rawChapter = typeof req.query.chapter === 'string' ? Number(req.query.chapter) : 1;

      const book = BIBLE_BOOK_MAP[rawBook];
      if (!book) {
        res.status(400).json({ error: 'Unbekanntes Bibelbuch.' });
        return;
      }
      if (!Number.isInteger(rawChapter) || rawChapter < 1 || rawChapter > book.chapters) {
        res.status(400).json({ error: `Ungültiges Kapitel (1–${book.chapters}).` });
        return;
      }

      const cacheKey = `${book.id}:${rawChapter}`;
      const cached = chapterCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const ref = encodeURIComponent(`${book.slug}${rawChapter}`);
      const targetUrl = new URL(`/EU/${ref}`, BIBLESERVER_ORIGIN);
      if (targetUrl.origin !== BIBLESERVER_ORIGIN) {
        res.status(400).json({ error: 'Ungültige Anfrage.' });
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      let upstream: Response;
      try {
        upstream = await fetch(targetUrl.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; MonitasZuhauseReader/1.0)',
            Accept: 'text/html,application/xhtml+xml',
            'Accept-Language': 'de-DE,de;q=0.9',
          },
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        res.status(502).json({ error: 'Bibeltext konnte gerade nicht geladen werden.' });
        return;
      }

      const html = await upstream.text();
      const verses = parseEinheitsuebersetzungHtml(html);

      if (verses.length === 0) {
        res.status(404).json({ error: 'Für dieses Kapitel wurden keine Verse gefunden.' });
        return;
      }

      const payload: BibleChapterPayload = {
        bookId: book.id,
        bookName: book.name,
        chapter: rawChapter,
        translation: 'Einheitsübersetzung 2016 (EU)',
        verses,
      };

      if (chapterCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = chapterCache.keys().next().value;
        if (oldestKey) chapterCache.delete(oldestKey);
      }
      chapterCache.set(cacheKey, payload);

      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Verbindung zur Einheitsübersetzung fehlgeschlagen.' });
    }
  });

  // 2. Allowlisted proxy for "Die Website der Monita" inside the Laptop iframe
  app.get('/api/monita-website', async (req, res) => {
    try {
      const rawPath = typeof req.query.path === 'string' ? req.query.path.trim() : '/';
      // Strict subpath allowlist (only safe single-origin paths, never external URLs or traversal)
      const safePath = rawPath === '' ? '/' : rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
      if (!/^\/[a-zA-Z0-9/_-]*$/.test(safePath) || safePath.includes('..') || safePath.includes('//')) {
        res.status(400).type('text/plain').send('Ungültiger Pfad.');
        return;
      }

      const targetUrl = new URL(safePath, MONITA_WEBSITE_ORIGIN);
      if (targetUrl.origin !== MONITA_WEBSITE_ORIGIN) {
        res.status(400).type('text/plain').send('Nicht erlaubtes Ziel.');
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      let upstream: Response;
      try {
        upstream = await fetch(targetUrl.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; MonitaLaptopBrowser/1.0)',
            Accept: 'text/html,application/xhtml+xml',
            'Accept-Language': 'de-DE,de;q=0.9',
          },
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        res.status(502).type('text/plain').send('Monitas Website konnte gerade nicht geladen werden.');
        return;
      }

      let html = await upstream.text();

      // Remove upstream <base> tag so rewritten /api/monita-website links resolve on our origin
      // (all Webador stylesheets, scripts, and images use absolute CDN URLs)
      html = html.replace(/<base\b[^>]*>/gi, '');

      // Keep same-page hash anchor local
      html = html.replace(/(<a\b[^>]*?\bhref=)(["'])\/#([a-zA-Z0-9_-]+)\2/gi, '$1$2#$3$2');

      // Rewrite internal Webador page links so clicking nav items stays smoothly inside Monita's Laptop!
      html = html.replace(
        /(<a\b[^>]*?\bhref=)(["'])(\/[a-zA-Z0-9/_-]*)\2/gi,
        (_m, prefix: string, quote: string, hrefPath: string) =>
          `${prefix}${quote}/api/monita-website?path=${encodeURIComponent(hrefPath)}${quote}`,
      );
      html = html.replace(
        /(<a\b[^>]*?\bhref=)(["'])https:\/\/temp-ydtxcuaznwdjqewkbgag\.webadorsite\.com(\/[a-zA-Z0-9/_-]*)?\2/gi,
        (_m, prefix: string, quote: string, hrefPath = '/') =>
          `${prefix}${quote}/api/monita-website?path=${encodeURIComponent(hrefPath || '/')}${quote}`,
      );

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(html);
    } catch {
      res.status(502).type('text/plain').send('Verbindung zu Monitas Website fehlgeschlagen.');
    }
  });

  // 3. Strictly allowlisted audio & cover streaming endpoints for "Die Playlist der Monita"
  app.get('/api/playlist/audio/:trackId', async (req, res) => {
    try {
      const trackId = typeof req.params.trackId === 'string' ? req.params.trackId.trim() : '';
      const track = Object.prototype.hasOwnProperty.call(PLAYLIST_TRACKS, trackId)
        ? PLAYLIST_TRACKS[trackId]
        : undefined;
      if (!track) {
        res.status(404).type('text/plain').send('Lied nicht gefunden.');
        return;
      }

      const targetUrl = new URL(track.audioUrl);
      if (targetUrl.protocol !== 'https:' || !ALLOWED_MEDIA_HOSTS.has(targetUrl.hostname)) {
        res.status(400).type('text/plain').send('Nicht erlaubte Quelle.');
        return;
      }

      const upstreamHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (compatible; MonitaPlaylistPlayer/1.0)',
        Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.5',
      };
      const rawRange = req.headers.range;
      if (typeof rawRange === 'string' && /^bytes=\d+-\d*$/.test(rawRange.trim())) {
        upstreamHeaders.Range = rawRange.trim();
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      req.on('close', () => controller.abort());

      let upstream: Response;
      try {
        upstream = await fetch(targetUrl.toString(), {
          signal: controller.signal,
          headers: upstreamHeaders,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok && upstream.status !== 206) {
        res.status(502).type('text/plain').send('Lied konnte gerade nicht geladen werden.');
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (upstream.body) {
        const nodeStream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
        nodeStream.on('error', () => {
          if (!res.headersSent) {
            res.status(502).end();
          } else {
            res.end();
          }
        });
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).type('text/plain').send('Audiodatei konnte nicht gestreamt werden.');
      }
    }
  });

  app.get('/api/playlist/cover/:trackId', async (req, res) => {
    try {
      const trackId = typeof req.params.trackId === 'string' ? req.params.trackId.trim() : '';
      const track = Object.prototype.hasOwnProperty.call(PLAYLIST_TRACKS, trackId)
        ? PLAYLIST_TRACKS[trackId]
        : undefined;
      if (!track) {
        res.status(404).end();
        return;
      }

      const targetUrl = new URL(track.coverUrl);
      if (targetUrl.protocol !== 'https:' || !ALLOWED_MEDIA_HOSTS.has(targetUrl.hostname)) {
        res.status(400).end();
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let upstream: Response;
      try {
        upstream = await fetch(targetUrl.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; MonitaPlaylistPlayer/1.0)',
            Accept: 'image/*',
          },
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        res.status(502).end();
        return;
      }

      res.setHeader('Content-Type', upstream.headers.get('content-type') || track.coverContentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch {
      if (!res.headersSent) res.status(502).end();
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
