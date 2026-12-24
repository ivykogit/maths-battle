/**
 * Fictional development profiles (design.md section 10). None of these represent real people.
 * Real family profiles replace these when Supabase Auth is added in a later phase.
 */
export interface Profile {
  id: string;
  displayName: string;
  avatar: string;
  avatarLabel: string;
  yearGroup: string;
  role: 'parent' | 'child';
  colour: string;
}

export const FAMILY_NAME = 'Testington Family';

export const PROFILES: readonly Profile[] = [
  {
    id: 'captain-comet',
    displayName: 'Captain Comet',
    avatar: '🚀',
    avatarLabel: 'rocket',
    yearGroup: 'Year 6',
    role: 'child',
    colour: 'bg-sky-500',
  },
  {
    id: 'professor-pip',
    displayName: 'Professor Pip',
    avatar: '🦉',
    avatarLabel: 'owl',
    yearGroup: 'Year 5',
    role: 'child',
    colour: 'bg-amber-500',
  },
  {
    id: 'zara-zigzag',
    displayName: 'Zara Zigzag',
    avatar: '⚡',
    avatarLabel: 'lightning bolt',
    yearGroup: 'Year 6',
    role: 'child',
    colour: 'bg-fuchsia-500',
  },
  {
    id: 'grandmaster-gus',
    displayName: 'Grandmaster Gus',
    avatar: '🤖',
    avatarLabel: 'robot',
    yearGroup: 'Adult',
    role: 'parent',
    colour: 'bg-emerald-500',
  },
];

export function findProfile(id: string | null): Profile | undefined {
  return PROFILES.find((p) => p.id === id);
}
