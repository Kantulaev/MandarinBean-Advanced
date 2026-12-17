export interface LessonSummary {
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

export interface LessonDetail extends LessonSummary {
  paragraphs: string[];
  prevId: string | null;
  nextId: string | null;
}

export interface LibraryResponse {
  total: number;
  levelCounts: Record<number, number>;
  lessons: LessonSummary[];
}

export type LibraryFilter = 'all' | 'bookmarks' | 'completed' | 'unread';
export type ChineseFontStyle = 'serif' | 'sans';
