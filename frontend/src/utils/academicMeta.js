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

// Calm monochrome metadata — zero rainbow colors (strictly Apple HIG neutral palette)
export const BRANCH_META = {
  CSE: { full: 'Computer Science and Engineering', icon: Laptop },
  ECE: { full: 'Electronics and Communication Engineering', icon: Cpu },
  EEE: { full: 'Electrical and Electronics Engineering', icon: Zap },
  ME: { full: 'Mechanical Engineering', icon: Cog },
  CE: { full: 'Civil Engineering', icon: Building },
  BME: { full: 'Biomedical Engineering', icon: Activity },
  FT: { full: 'Food Technology', icon: Utensils },
  AGRI: { full: 'Agricultural Engineering', icon: Sprout },
  'AI & DS': { full: 'Artificial Intelligence and Data Science', icon: Brain },
};

export function getBranchMeta(name, fallbackSubtitle = '') {
  return (
    BRANCH_META[name] || {
      full: fallbackSubtitle,
      icon: GraduationCap,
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

export function isNotesCategory(name = '') {
  return /note/i.test(String(name));
}
