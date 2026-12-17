import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { BIBLE_BOOK_MAP } from './src/data/bibleBooks';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BIBLESERVER_ORIGIN = 'https://www.bibleserver.com';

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
