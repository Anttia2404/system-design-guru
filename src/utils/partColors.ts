import { PartId } from '../types';

export interface PartColorTokens {
  shortName: string;
  label: string;
  dot: string;
  badge: string;
  text: string;
  border: string;
}

export const PART_COLORS: Record<PartId, PartColorTokens> = {
  'part-1': {
    shortName: 'Part 01',
    label: 'Foundations',
    dot: 'bg-blue-600 dark:bg-blue-400',
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-200 dark:border-blue-500/30',
  },
  'part-2': {
    shortName: 'Part 02',
    label: 'Building Blocks',
    dot: 'bg-amber-500 dark:bg-amber-400',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-500/30',
  },
  'part-3': {
    shortName: 'Part 03',
    label: 'Real-World Systems',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-500/30',
  },
};

export function getPartIdForChapter(chapterId: number): PartId {
  if (chapterId <= 3) return 'part-1';
  if (chapterId <= 7) return 'part-2';
  return 'part-3';
}
