import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LessonSummary {
  id: string;
  level: number;
  number: number;
  title: string;
  audioUrl: string;
  sourceUrl: string;
  charCount: number;
  readingMinutes: number;
  preview: string;
}

interface LessonDetail extends LessonSummary {
  paragraphs: string[];
  prevId: string | null;
  nextId: string | null;
}

const HSK_ROOT = path.resolve(__dirname, 'HSK');

function countChineseChars(text: string): number {
  const matches = text.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

function parseMarkdownLesson(level: number, fileName: string, raw: string): LessonDetail | null {
  const numMatch = fileName.match(/^(\d+)\s*-\s*(.+)\.md$/i);
  const number = numMatch ? Number.parseInt(numMatch[1], 10) : 0;
  const fallbackTitle = numMatch ? numMatch[2].trim() : fileName.replace(/\.md$/i, '');

  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const title = (titleMatch ? titleMatch[1] : fallbackTitle).trim();

  const audioMatch =
    raw.match(/<audio[^>]+src=["']([^"']+)["']/i) ||
    raw.match(/\[Audio\]\(([^)]+)\)/i);
  const audioUrl = audioMatch ? audioMatch[1].trim() : '';

  const sourceMatch = raw.match(/^Source:\s*(\S+)/m);
  const sourceUrl = sourceMatch ? sourceMatch[1].trim() : '';

  const parts = raw.split(/^---$/m);
  const rawBody = parts.length >= 2 ? parts.slice(1).join('\n---\n') : raw;
  const cleanedBody = rawBody
    .replace(/<div\s+class=["']elementor-element[\s\S]*$/i, '')
    .replace(/\r\n/g, '\n')
    .trim();

  const paragraphs = cleanedBody
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) return null;

  const fullText = paragraphs.join('');
  const charCount = countChineseChars(fullText);
  const charsPerMinute = level <= 2 ? 90 : level <= 4 ? 140 : 190;
  const readingMinutes = Math.max(1, Math.round(charCount / charsPerMinute));
  const preview = paragraphs[0].slice(0, 72) + (paragraphs[0].length > 72 ? '…' : '');

  return {
    id: `hsk${level}-${number}`,
    level,
    number,
    title,
    audioUrl,
    sourceUrl,
    charCount,
    readingMinutes,
    preview,
    paragraphs,
    prevId: null,
    nextId: null,
  };
}

function loadLibrary(): {
  summaries: LessonSummary[];
  byId: Map<string, LessonDetail>;
  levelCounts: Record<number, number>;
} {
  const allLessons: LessonDetail[] = [];
  const levelCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  if (fs.existsSync(HSK_ROOT)) {
    for (let level = 1; level <= 6; level++) {
      const dirPath = path.join(HSK_ROOT, `HSK ${level}`);
      if (!fs.existsSync(dirPath)) continue;

      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith('.md'));
      const levelLessons: LessonDetail[] = [];

      for (const file of files) {
        try {
          const raw = fs.readFileSync(path.join(dirPath, file), 'utf8');
          const parsed = parseMarkdownLesson(level, file, raw);
          if (parsed) levelLessons.push(parsed);
        } catch {
          // Skip unreadable files
        }
      }

      levelLessons.sort((a, b) => a.number - b.number);
      for (let i = 0; i < levelLessons.length; i++) {
        levelLessons[i].prevId = i > 0 ? levelLessons[i - 1].id : null;
        levelLessons[i].nextId = i < levelLessons.length - 1 ? levelLessons[i + 1].id : null;
      }

      levelCounts[level] = levelLessons.length;
      allLessons.push(...levelLessons);
    }
  }

  const byId = new Map<string, LessonDetail>();
  const summaries: LessonSummary[] = [];

  for (const lesson of allLessons) {
    byId.set(lesson.id, lesson);
    summaries.push({
      id: lesson.id,
      level: lesson.level,
      number: lesson.number,
      title: lesson.title,
      audioUrl: lesson.audioUrl,
      sourceUrl: lesson.sourceUrl,
      charCount: lesson.charCount,
      readingMinutes: lesson.readingMinutes,
      preview: lesson.preview,
    });
  }

  return { summaries, byId, levelCounts };
}

const library = loadLibrary();

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', totalLessons: library.summaries.length });
  });

  app.get('/api/lessons', (req, res) => {
    const levelParam = req.query.level;
    const queryParam = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    let items = library.summaries;

    if (typeof levelParam === 'string' && levelParam !== 'all') {
      const level = Number.parseInt(levelParam, 10);
      if (Number.isInteger(level) && level >= 1 && level <= 6) {
        items = items.filter((item) => item.level === level);
      }
    }

    if (queryParam) {
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(queryParam) ||
          item.preview.toLowerCase().includes(queryParam) ||
          String(item.number) === queryParam
      );
    }

    res.json({
      total: library.summaries.length,
      levelCounts: library.levelCounts,
      lessons: items,
    });
  });

  app.get('/api/lessons/:id', (req, res) => {
    const lesson = library.byId.get(req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }
    res.json(lesson);
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`HSK Graded Reader server listening on http://0.0.0.0:${port} (${library.summaries.length} lessons loaded)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
