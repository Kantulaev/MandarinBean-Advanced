import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import type {
  ChineseFontStyle,
  LessonDetail,
  LessonSummary,
  LibraryFilter,
  LibraryResponse,
} from './types';
import { Sidebar } from './components/Sidebar';
import { ReaderPane } from './components/ReaderPane';

const STORAGE_KEYS = {
  completed: 'hsk_reader_completed_v1',
  bookmarks: 'hsk_reader_bookmarks_v1',
  lastLesson: 'hsk_reader_last_lesson_v1',
  fontSize: 'hsk_reader_font_size_v1',
  fontStyle: 'hsk_reader_font_style_v1',
  darkMode: 'hsk_reader_dark_mode_v1',
};

function readStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function App() {
  const [allLessons, setAllLessons] = useState<LessonSummary[]>([]);
  const [levelCounts, setLevelCounts] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
  });
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [selectedLevel, setSelectedLevel] = useState<number | 'all'>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  const [activeLessonId, setActiveLessonId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.lastLesson);
    } catch {
      return null;
    }
  });
  const [activeLesson, setActiveLesson] = useState<LessonDetail | null>(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => readStringSet(STORAGE_KEYS.completed));
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => readStringSet(STORAGE_KEYS.bookmarks));

  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEYS.fontSize));
      return Number.isFinite(saved) && saved >= 16 && saved <= 34 ? saved : 22;
    } catch {
      return 22;
    }
  });

  const [fontStyle, setFontStyle] = useState<ChineseFontStyle>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.fontStyle) === 'sans' ? 'sans' : 'serif';
    } catch {
      return 'serif';
    }
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.darkMode) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.darkMode, String(darkMode));
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fontSize, String(fontSize));
    } catch {
      // Ignore
    }
  }, [fontSize]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fontStyle, fontStyle);
    } catch {
      // Ignore
    }
  }, [fontStyle]);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    fetch('/api/lessons')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load lessons (${res.status})`);
        return res.json() as Promise<LibraryResponse>;
      })
      .then((data) => {
        if (cancelled) return;
        setAllLessons(data.lessons);
        setLevelCounts(data.levelCounts);
        setCatalogError(null);
        setActiveLessonId((prev) => {
          if (prev && data.lessons.some((l) => l.id === prev)) {
            const match = data.lessons.find((l) => l.id === prev);
            if (match) setSelectedLevel(match.level);
            return prev;
          }
          return data.lessons[0]?.id ?? null;
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setCatalogError(err instanceof Error ? err.message : 'Unable to load lesson library.');
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeLessonId) return;
    let cancelled = false;
    setLessonLoading(true);
    setLessonError(null);

    try {
      localStorage.setItem(STORAGE_KEYS.lastLesson, activeLessonId);
    } catch {
      // Ignore
    }

    fetch(`/api/lessons/${encodeURIComponent(activeLessonId)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Could not load this lesson.');
        return res.json() as Promise<LessonDetail>;
      })
      .then((data) => {
        if (!cancelled) setActiveLesson(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLessonError(err instanceof Error ? err.message : 'Failed to load lesson.');
        }
      })
      .finally(() => {
        if (!cancelled) setLessonLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLessonId]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allLessons.filter((lesson) => {
      if (selectedLevel !== 'all' && lesson.level !== selectedLevel) return false;
      if (filter === 'bookmarks' && !bookmarkedIds.has(lesson.id)) return false;
      if (filter === 'completed' && !completedIds.has(lesson.id)) return false;
      if (filter === 'unread' && completedIds.has(lesson.id)) return false;
      if (q) {
        return (
          lesson.title.toLowerCase().includes(q) ||
          lesson.preview.toLowerCase().includes(q) ||
          String(lesson.number) === q
        );
      }
      return true;
    });
  }, [allLessons, selectedLevel, filter, searchQuery, bookmarkedIds, completedIds]);

  const toggleCompleted = useCallback((id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEYS.completed, JSON.stringify([...next]));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify([...next]));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleOpenRandom = () => {
    const pool = filteredLessons.length > 0 ? filteredLessons : allLessons;
    if (pool.length === 0) return;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    setActiveLessonId(choice.id);
    setSelectedLevel(choice.level);
  };

  const handleContinueReading = () => {
    const nextUnread = allLessons.find(
      (l) => (selectedLevel === 'all' || l.level === selectedLevel) && !completedIds.has(l.id)
    );
    const target = nextUnread ?? allLessons[0];
    if (target) {
      setActiveLessonId(target.id);
      setSelectedLevel(target.level);
      setFilter('all');
    }
  };

  const activeLevelCompletedCount = useMemo(() => {
    if (!activeLesson) return 0;
    return allLessons.filter(
      (l) => l.level === activeLesson.level && completedIds.has(l.id)
    ).length;
  }, [allLessons, activeLesson, completedIds]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="h-14 shrink-0 flex items-center justify-between gap-8 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpenMobile(true)}
            aria-label="Open lesson library"
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <a
            href="#library"
            onClick={(e) => {
              e.preventDefault();
              setFilter('all');
              setSearchQuery('');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            HSK Reader
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSelectedLevel('all');
            }}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'all' ? 'text-slate-900 dark:text-white underline underline-offset-4' : ''
            }`}
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('bookmarks');
              setSelectedLevel('all');
            }}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'bookmarks' ? 'text-slate-900 dark:text-white underline underline-offset-4' : ''
            }`}
          >
            Bookmarks
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('completed');
              setSelectedLevel('all');
            }}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'completed' ? 'text-slate-900 dark:text-white underline underline-offset-4' : ''
            }`}
          >
            Completed
          </button>
          <button
            type="button"
            onClick={handleOpenRandom}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Random Story
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleContinueReading}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Next Unread
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          lessons={filteredLessons}
          levelCounts={levelCounts}
          selectedLevel={selectedLevel}
          onSelectLevel={setSelectedLevel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filter={filter}
          onFilterChange={setFilter}
          activeLessonId={activeLessonId}
          onSelectLesson={setActiveLessonId}
          completedIds={completedIds}
          bookmarkedIds={bookmarkedIds}
          isLoading={catalogLoading}
          isOpenMobile={sidebarOpenMobile}
          onCloseMobile={() => setSidebarOpenMobile(false)}
        />

        <ReaderPane
          lesson={activeLesson}
          isLoading={lessonLoading || catalogLoading}
          error={catalogError || lessonError}
          levelTotal={activeLesson ? levelCounts[activeLesson.level] || 0 : 0}
          levelCompletedCount={activeLevelCompletedCount}
          isCompleted={activeLesson ? completedIds.has(activeLesson.id) : false}
          isBookmarked={activeLesson ? bookmarkedIds.has(activeLesson.id) : false}
          onToggleComplete={toggleCompleted}
          onToggleBookmark={toggleBookmark}
          onNavigate={setActiveLessonId}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          fontStyle={fontStyle}
          onFontStyleChange={setFontStyle}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        />
      </div>
    </div>
  );
}

export default App;
