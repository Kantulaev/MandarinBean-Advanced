import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Minus,
  Moon,
  Plus,
  Sun,
  Volume2,
} from 'lucide-react';
import type { ChineseFontStyle, LessonDetail } from '../types';
import { AudioPlayer } from './AudioPlayer';

interface ReaderPaneProps {
  lesson: LessonDetail | null;
  isLoading: boolean;
  error: string | null;
  levelTotal: number;
  levelCompletedCount: number;
  isCompleted: boolean;
  isBookmarked: boolean;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (id: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  fontStyle: ChineseFontStyle;
  onFontStyleChange: (style: ChineseFontStyle) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export function ReaderPane({
  lesson,
  isLoading,
  error,
  levelTotal,
  levelCompletedCount,
  isCompleted,
  isBookmarked,
  onToggleComplete,
  onToggleBookmark,
  onNavigate,
  fontSize,
  onFontSizeChange,
  fontStyle,
  onFontStyleChange,
  darkMode,
  onToggleDarkMode,
}: ReaderPaneProps) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    setFocusedIndex(null);
    setSelectedText('');
  }, [lesson?.id]);

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? '';
    if (sel && /[\u4e00-\u9fff]/.test(sel) && sel.length <= 40) {
      setSelectedText(sel);
    } else {
      setSelectedText('');
    }
  };

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1600);
    } catch {
      // Ignore clipboard denial in restricted iframe
    }
  };

  if (isLoading && !lesson) {
    return (
      <main className="flex-1 overflow-y-auto px-6 py-12">
        <div className="max-w-3xl mx-auto text-sm text-slate-500 dark:text-slate-400">
          Loading lesson…
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex-1 overflow-y-auto px-6 py-12">
        <div className="max-w-3xl mx-auto rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      </main>
    );
  }

  if (!lesson) {
    return (
      <main className="flex-1 overflow-y-auto px-6 py-16">
        <div className="max-w-xl mx-auto text-center space-y-3">
          <BookOpen className="h-8 w-8 mx-auto text-slate-400" />
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Select a story to start reading
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Choose any lesson from HSK 1 through HSK 6 in the sidebar to read the Chinese passage and listen to audio narration.
          </p>
        </div>
      </main>
    );
  }

  const fullChineseText = lesson.paragraphs.join('。');
  const progressPct = levelTotal > 0 ? Math.round((levelCompletedCount / levelTotal) * 100) : 0;

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
              <span className="font-medium text-sky-800 dark:text-sky-300">HSK {lesson.level}</span>
              <span aria-hidden="true">·</span>
              <span>Lesson {lesson.number} of {levelTotal}</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.charCount} characters</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.readingMinutes} min read</span>
            </div>

            {lesson.sourceUrl && (
              <a
                href={lesson.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                <span>MandarinBean</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance leading-tight">
            {lesson.title}
          </h1>
        </header>

        <AudioPlayer
          audioUrl={lesson.audioUrl}
          title={lesson.title}
          fullChineseText={fullChineseText}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1" role="group" aria-label="Text size">
              <button
                type="button"
                onClick={() => onFontSizeChange(Math.max(16, fontSize - 2))}
                aria-label="Decrease Chinese font size"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tabular text-xs text-slate-600 dark:text-slate-400 w-11 text-center">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() => onFontSizeChange(Math.min(34, fontSize + 2))}
                aria-label="Increase Chinese font size"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800" role="group" aria-label="Chinese typeface">
              <button
                type="button"
                onClick={() => onFontStyleChange('serif')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fontStyle === 'serif'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Serif
              </button>
              <button
                type="button"
                onClick={() => onFontStyleChange('sans')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fontStyle === 'sans'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Sans
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(lesson.id)}
              className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isBookmarked
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleComplete(lesson.id)}
              className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCompleted
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isCompleted ? 'Completed' : 'Mark Read'}</span>
            </button>
          </div>
        </div>

        {selectedText && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/40 text-sm">
            <span className="font-zh-sans font-medium text-slate-900 dark:text-slate-100 truncate max-w-xs">
              Selected: {selectedText}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakText(selectedText)}
                className="px-2.5 py-1 inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Pronounce</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(selectedText)}
                className="px-2.5 py-1 inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedNotice ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={`https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=${encodeURIComponent(selectedText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 inline-flex items-center gap-1 rounded-md bg-sky-700 hover:bg-sky-800 text-xs font-medium text-white whitespace-nowrap shrink-0"
              >
                <span>Dictionary</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        <article
          onMouseUp={handleTextSelection}
          onTouchEnd={handleTextSelection}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 sm:px-10 py-8 sm:py-10 space-y-6"
        >
          {lesson.paragraphs.map((paragraph, idx) => {
            const isFocused = focusedIndex === idx;
            return (
              <div
                key={idx}
                onClick={() => setFocusedIndex(isFocused ? null : idx)}
                className={`group relative rounded-lg px-3 py-2 -mx-3 transition-colors ${
                  isFocused
                    ? 'bg-sky-50/70 dark:bg-sky-950/35'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                }`}
              >
                <p
                  lang="zh-Hans"
                  style={{ fontSize: `${fontSize}px`, lineHeight: 2.05 }}
                  className={`${
                    fontStyle === 'serif' ? 'font-zh-serif' : 'font-zh-sans'
                  } text-slate-900 dark:text-slate-100 tracking-wide`}
                >
                  {paragraph}
                </p>

                {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(paragraph);
                    }}
                    aria-label={`Read paragraph ${idx + 1} aloud`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute right-2 top-2 h-8 w-8 inline-flex items-center justify-center rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 transition-opacity cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          <p className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500">
            Highlight any Chinese word or phrase to pronounce it or look it up in MDBG Dictionary.
          </p>
        </article>

        <footer className="space-y-5 pb-8">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>HSK {lesson.level} progress</span>
              <span className="font-mono-tabular">
                {levelCompletedCount} / {levelTotal} completed ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={!lesson.prevId}
              onClick={() => lesson.prevId && onNavigate(lesson.prevId)}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={!lesson.nextId}
              onClick={() => lesson.nextId && onNavigate(lesson.nextId)}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Next Lesson</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
