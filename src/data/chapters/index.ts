import { Chapter, PartMeta } from '../../types';
import { PART1_CHAPTERS } from './part1';
import { PART2_CHAPTERS } from './part2';
import { PART3A_CHAPTERS } from './part3a';
import { PART3B_CHAPTERS } from './part3b';

export const PARTS: PartMeta[] = [
  {
    id: 'part-1',
    title: 'Phần 1: Nền tảng',
    englishTitle: 'Foundations',
    description: 'Kiến trúc mở rộng từ 0 lên hàng triệu user, ước lượng nhanh và quy trình phỏng vấn 4 bước.',
    accentColor: 'indigo',
  },
  {
    id: 'part-2',
    title: 'Phần 2: Thành phần cốt lõi',
    englishTitle: 'Distributed Building Blocks',
    description: '4 khối hạ tầng phân tán kinh điển: Rate Limiter, Consistent Hashing, Key-Value Store và Unique ID.',
    accentColor: 'emerald',
  },
  {
    id: 'part-3',
    title: 'Phần 3: Hệ thống thực tế',
    englishTitle: 'Real-World Systems',
    description: 'Áp dụng khung 4 bước vào 8 bài thiết kế hệ thống kinh điển và kho tài liệu mở rộng.',
    accentColor: 'amber',
  },
];

export const CHAPTERS: Chapter[] = [
  ...PART1_CHAPTERS,
  ...PART2_CHAPTERS,
  ...PART3A_CHAPTERS,
  ...PART3B_CHAPTERS,
];

export function getChapterById(id: number): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function getChaptersByPart(partId: PartMeta['id']): Chapter[] {
  return CHAPTERS.filter((c) => c.partId === partId);
}
