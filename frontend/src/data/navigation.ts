import {
  LayoutGrid,
  FileSearch,
  History,
  BookOpen,
  MessageSquareText,
  GitCompareArrows,
  FilePenLine,
  Info,
  ShieldCheck,
  Settings,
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

export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview', path: '/', icon: LayoutGrid },
      { label: 'Analyse Request', path: '/analyse', icon: FileSearch },
      { label: 'Analysis History', path: '/history', icon: History },
      { label: 'Project Briefs', path: '/briefs', icon: BookOpen, planned: true },
      {
        label: 'Clarifications',
        path: '/clarifications',
        icon: MessageSquareText,
        planned: true,
      },
    ],
  },
  {
    title: 'Insights',
    items: [
      {
        label: 'Scope Comparison',
        path: '/insights/comparison',
        icon: GitCompareArrows,
        planned: true,
      },
      {
        label: 'Change Requests',
        path: '/insights/changes',
        icon: FilePenLine,
        planned: true,
      },
    ],
  },
  {
    title: 'General',
    items: [
      { label: 'About BriefReady', path: '/about', icon: Info },
      { label: 'Privacy', path: '/privacy', icon: ShieldCheck },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];
