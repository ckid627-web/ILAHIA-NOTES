import {
  Activity,
  Brain,
  Building,
  Cog,
  Cpu,
  GraduationCap,
  Laptop,
  Sprout,
  Utensils,
  Zap,
} from 'lucide-react';

export const BRANCH_META = {
  CSE: { full: 'Computer Science and Engineering', icon: Laptop, bg: 'bg-[#0071E3]' },
  ECE: { full: 'Electronics and Communication Engineering', icon: Cpu, bg: 'bg-[#0E7490]' },
  EEE: { full: 'Electrical and Electronics Engineering', icon: Zap, bg: 'bg-[#B45309]' },
  ME: { full: 'Mechanical Engineering', icon: Cog, bg: 'bg-[#4F46E5]' },
  CE: { full: 'Civil Engineering', icon: Building, bg: 'bg-[#B42318]' },
  BME: { full: 'Biomedical Engineering', icon: Activity, bg: 'bg-[#7E3AF2]' },
  FT: { full: 'Food Technology', icon: Utensils, bg: 'bg-[#15803D]' },
  AGRI: { full: 'Agricultural Engineering', icon: Sprout, bg: 'bg-[#166534]' },
  'AI & DS': { full: 'Artificial Intelligence and Data Science', icon: Brain, bg: 'bg-[#4338CA]' },
};

export function getBranchMeta(name, fallbackSubtitle = '') {
  return (
    BRANCH_META[name] || {
      full: fallbackSubtitle,
      icon: GraduationCap,
      bg: 'bg-[#0071E3]',
    }
  );
}

export const SEM_SUBTITLES = {
  1: 'First year · Part 1',
  2: 'First year · Part 2',
  3: 'Second year · Part 1',
  4: 'Second year · Part 2',
  5: 'Third year · Part 1',
  6: 'Third year · Part 2',
  7: 'Fourth year · Part 1',
  8: 'Fourth year · Part 2',
};

export const SEM_BADGE_COLORS = [
  'bg-[#0055B3]',
  'bg-[#0E7490]',
  'bg-[#0066CC]',
  'bg-[#1D1D1F]',
  'bg-[#0071E3]',
  'bg-[#0E7490]',
  'bg-[#4F46E5]',
  'bg-[#161617]',
];

export const SUBJECT_BADGE_COLORS = [
  'bg-[#0071E3]',
  'bg-[#0E7490]',
  'bg-[#15803D]',
  'bg-[#7E3AF2]',
  'bg-[#B42318]',
  'bg-[#B45309]',
];

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileCountLabel(count) {
  const n = Number(count || 0);
  return `${n} ${n === 1 ? 'file' : 'files'}`;
}

export function isQuestionPaperCategory(name = '') {
  return /question|pyq/i.test(String(name));
}

export function isSyllabusCategory(name = '') {
  return /syllabus/i.test(String(name));
}

export function isTimetableCategory(name = '') {
  return /timetable|time\s*table|schedule/i.test(String(name));
}

export function isNotesCategory(name = '') {
  return /note/i.test(String(name));
}

export const RESOURCE_TABS = [
  { key: 'notes', label: 'Notes', short: 'Note', empty: 'No notes yet' },
  {
    key: 'qp',
    label: 'Question Papers',
    short: 'QP',
    empty: 'No question papers yet',
  },
  {
    key: 'syllabus',
    label: 'Syllabus',
    short: 'Syllabus',
    empty: 'No syllabus yet',
  },
  {
    key: 'timetable',
    label: 'Timetable',
    short: 'Timetable',
    empty: 'No timetable yet',
  },
];

export function normalizeTabKey(value) {
  return RESOURCE_TABS.some((t) => t.key === value) ? value : 'notes';
}

export function getTabMeta(tabKey) {
  return RESOURCE_TABS.find((t) => t.key === tabKey) || RESOURCE_TABS[0];
}

export function matchesTabCategory(tabKey, categoryName = '') {
  if (tabKey === 'qp') return isQuestionPaperCategory(categoryName);
  if (tabKey === 'syllabus') return isSyllabusCategory(categoryName);
  if (tabKey === 'timetable') return isTimetableCategory(categoryName);
  return isNotesCategory(categoryName);
}

export function findCategoryForTab(categories = [], tabKey = 'notes') {
  return categories.find((c) => matchesTabCategory(tabKey, c.name)) || null;
}
