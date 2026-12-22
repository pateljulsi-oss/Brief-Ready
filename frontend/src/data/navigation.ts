import {
  LayoutGrid,
  FileSearch,
  History,
  BookOpen,
  MessageSquareText,
  GitBranch,
  GitCompareArrows,
  FilePenLine,
  Info,
  ShieldCheck,
  Settings,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  planned?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface StageStepperItem {
  key: 'overview' | 'analyse' | 'evidence' | 'briefs' | 'clarifications' | 'scope';
  label: string;
  path: string;
  matchPaths: readonly string[];
}

export const STAGE_STEPPER_ITEMS: readonly StageStepperItem[] = [
  {
    key: 'overview',
    label: 'Overview',
    path: '/overview',
    matchPaths: ['/overview'],
  },
  {
    key: 'analyse',
    label: 'Analyse',
    path: '/analyse',
    matchPaths: ['/analyse'],
  },
  {
    key: 'evidence',
    label: 'Evidence',
    path: '/evidence',
    matchPaths: ['/evidence'],
  },
  {
    key: 'briefs',
    label: 'Brief',
    path: '/briefs',
    matchPaths: ['/briefs'],
  },
  {
    key: 'clarifications',
    label: 'Clarifications',
    path: '/clarifications',
    matchPaths: ['/clarifications'],
  },
  {
    key: 'scope',
    label: 'Scope',
    path: '/insights/comparison',
    matchPaths: [
      '/insights/comparison',
      '/insights/traceability',
      '/insights/changes',
    ],
  },
];

export const SECONDARY_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Analysis History', path: '/history', icon: History },
  {
    label: 'Requirement Traceability',
    path: '/insights/traceability',
    icon: GitBranch,
  },
  {
    label: 'Scope Comparison',
    path: '/insights/comparison',
    icon: GitCompareArrows,
  },
  {
    label: 'Change Requests',
    path: '/insights/changes',
    icon: FilePenLine,
  },
];

export const GENERAL_NAV_ITEMS: readonly NavItem[] = [
  { label: 'About BriefReady', path: '/about', icon: Info },
  { label: 'Privacy', path: '/privacy', icon: ShieldCheck },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    title: 'Workflow Stages',
    items: [
      { label: 'Overview', path: '/overview', icon: LayoutGrid },
      { label: 'Analyse Request', path: '/analyse', icon: FileSearch },
      { label: 'Evidence Review', path: '/evidence', icon: CheckCircle2 },
      { label: 'Project Briefs', path: '/briefs', icon: BookOpen },
      {
        label: 'Clarifications',
        path: '/clarifications',
        icon: MessageSquareText,
      },
    ],
  },
  {
    title: 'Governance & History',
    items: [...SECONDARY_NAV_ITEMS],
  },
  {
    title: 'General',
    items: [...GENERAL_NAV_ITEMS],
  },
];