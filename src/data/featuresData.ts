export interface AppFeature {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  badge: 'Core Feature' | 'AI Powered' | 'Audio & Voice';
  accent: 'violet' | 'blue' | 'gold' | 'emerald' | 'indigo' | 'amber';
}

export const APP_FEATURES: AppFeature[] = [
  {
    id: 'smart-bible-reading',
    code: 'A',
    title: 'Smart Bible Reading',
    subtitle: 'Bilingual Scripture without friction',
    description:
      'Read God’s Word in Telugu and English with seamless parallel viewing across all 66 books of the Old and New Testaments.',
    highlights: [
      'Read Scripture in Telugu and English',
      'Parallel Telugu + English side-by-side reading',
      'Navigate effortlessly through all 66 books',
      'Move cleanly between chapters and verses',
    ],
    badge: 'Core Feature',
    accent: 'blue',
  },
  {
    id: 'ai-bible-assistant',
    code: 'B',
    title: 'AI Bible Assistant',
    subtitle: 'Thoughtful, Scripture-centered clarity',
    description:
      'Ask questions as you read and receive reverent, Bible-grounded explanations to help you understand context and meaning.',
    highlights: [
      'Ask questions directly about Scripture',
      'Receive clear Bible-based explanations',
      'Understand historical and difficult passages',
      'Explore biblical themes and topics',
    ],
    badge: 'AI Powered',
    accent: 'violet',
  },
  {
    id: 'voice-reading',
    code: 'C',
    title: 'Voice Reading',
    subtitle: 'Listen to Scripture anywhere',
    description:
      'Turn quiet moments, commutes, or evening devotion into an immersive listening experience with language-aware audio playback.',
    highlights: [
      'Listen to full Bible chapters aloud',
      'Language-aware Telugu and English reading',
      'Continuous chapter-to-chapter reading flow',
      'Simple, distraction-free playback controls',
    ],
    badge: 'Audio & Voice',
    accent: 'gold',
  },
  {
    id: 'voice-search',
    code: 'D',
    title: 'Voice Search',
    subtitle: 'Find any passage by speaking',
    description:
      'Locate books, chapters, and verses quickly using natural voice input in both Telugu and English.',
    highlights: [
      'Search Bible books and verses using voice',
      'Supports both Telugu and English voice input',
      'Instant jump to matching chapters and passages',
      'Designed for hands-free and fast study',
    ],
    badge: 'Audio & Voice',
    accent: 'indigo',
  },
  {
    id: 'personal-bible-study',
    code: 'E',
    title: 'Personal Bible Study',
    subtitle: 'Your reflections, kept close',
    description:
      'Capture meaningful insights as you meditate on Scripture with intuitive tools for highlighting, bookmarking, notes, and sharing.',
    highlights: [
      'Highlight meaningful verses in soft color accents',
      'Save bookmarks for daily meditation',
      'Write and organize personal study notes',
      'Share verses cleanly with family and church groups',
    ],
    badge: 'Core Feature',
    accent: 'emerald',
  },
  {
    id: 'beautiful-reading-experience',
    code: 'F',
    title: 'Beautiful Reading Experience',
    subtitle: 'Calm typography built for focus',
    description:
      'A peaceful, modern reading sanctuary crafted for long, comfortable study sessions with thoughtful themes and clear layout.',
    highlights: [
      'Clean, distraction-free reading interface',
      'Comfortable day and night reading themes',
      'Intuitive book and chapter navigation',
      'Responsive typography across phone sizes',
    ],
    badge: 'Core Feature',
    accent: 'amber',
  },
];

export interface UpcomingItem {
  title: string;
  status: 'Coming Soon' | 'Planned';
  description: string;
}

export const UPCOMING_ITEMS: UpcomingItem[] = [
  {
    title: 'Google Play Store Official Listing',
    status: 'Coming Soon',
    description:
      'Public Play Store distribution is currently being prepared so Android users can install and update effortlessly.',
  },
  {
    title: 'Cross-Device Study Sync',
    status: 'Planned',
    description:
      'Optional encrypted backup for personal bookmarks, highlights, and study notes across future releases.',
  },
  {
    title: 'Expanded Reading Plans & Devotionals',
    status: 'Planned',
    description:
      'Guided seasonal and topical Scripture reading plans for personal growth and small group study.',
  },
];
