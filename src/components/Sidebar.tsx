import { Bookmark, Check, Search, X } from 'lucide-react';
import type { LessonSummary, LibraryFilter } from '../types';

interface SidebarProps {
  lessons: LessonSummary[];
  levelCounts: Record<number, number>;
  selectedLevel: number | 'all';
  onSelectLevel: (level: number | 'all') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filter: LibraryFilter;
  onFilterChange: (filter: LibraryFilter) => void;
  activeLessonId: string | null;
  onSelectLesson: (id: string) => void;
  completedIds: Set<string>;
  bookmarkedIds: Set<string>;
  isLoading: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const LEVELS: Array<number | 'all'> = ['all', 1, 2, 3, 4, 5, 6];

export function Sidebar({
  lessons,
  levelCounts,
  selectedLevel,
  onSelectLevel,
  searchQuery,
  onSearchChange,
  filter,
  onFilterChange,
  activeLessonId,
  onSelectLesson,
  completedIds,
  bookmarkedIds,
  isLoading,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const totalCount = Object.values(levelCounts).reduce((sum, n) => sum + n, 0);

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[340px] max-w-[88vw] lg:w-[360px] shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-transform duration-200 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Lesson catalog"
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between lg:hidden">
            <span className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Lesson Library
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close library sidebar"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search titles or Chinese text…"
              aria-label="Search lessons"
              className="w-full h-10 pl-9 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80" role="tablist" aria-label="HSK level filter">
            {LEVELS.map((lvl) => {
              const active = selectedLevel === lvl;
              const label = lvl === 'all' ? 'All' : `${lvl}`;
              return (
                <button
                  key={String(lvl)}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectLevel(lvl)}
                  title={lvl === 'all' ? `All levels (${totalCount})` : `HSK ${lvl} (${levelCounts[lvl] || 0})`}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1" role="group" aria-label="Status filter">
              {(['all', 'unread', 'bookmarks', 'completed'] as const).map((f) => {
                const active = filter === f;
                const labels: Record<LibraryFilter, string> = {
                  all: 'All',
                  unread: 'Unread',
                  bookmarks: 'Saved',
                  completed: 'Read',
                };
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onFilterChange(f)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {labels[f]}
                  </button>
                );
              })}
            </div>

            <span className="font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
              {lessons.length} {lessons.length === 1 ? 'story' : 'stories'}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {isLoading ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">Loading lessons…</div>
          ) : lessons.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400 space-y-2">
              <p>No lessons match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onFilterChange('all');
                  onSelectLevel('all');
                }}
                className="text-sky-700 dark:text-sky-400 font-medium hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            lessons.map((lesson) => {
              const isActive = lesson.id === activeLessonId;
              const isDone = completedIds.has(lesson.id);
              const isSaved = bookmarkedIds.has(lesson.id);

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    onSelectLesson(lesson.id);
                    onCloseMobile();
                  }}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer block ${
                    isActive
                      ? 'bg-sky-50/80 dark:bg-sky-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <div className="flex items-center gap-1.5 font-mono-tabular truncate">
                      <span className={isActive ? 'text-sky-800 dark:text-sky-300 font-medium' : ''}>
                        HSK {lesson.level}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>#{lesson.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.charCount} chars</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSaved && (
                        <Bookmark
                          className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 fill-current"
                          aria-label="Bookmarked"
                        />
                      )}
                      {isDone && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-medium">
                          <Check className="h-3.5 w-3.5" />
                          <span>Read</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`text-sm font-medium leading-snug line-clamp-1 ${
                      isActive
                        ? 'text-sky-950 dark:text-white'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {lesson.title}
                  </div>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-zh-sans">
                    {lesson.preview}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
