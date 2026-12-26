// THE WRIST UNIT'S PROGRAMS: their names and pictures, in the order of its keys (1 to 5).
export type PageKey = 'status' | 'map' | 'tasks' | 'mail' | 'settings';
export const PAGES: { key: PageKey; name: string; icon: string }[] = [
  { key: 'status', name: 'Status', icon: 'heart' }, { key: 'map', name: 'Map', icon: 'map' }, { key: 'tasks', name: 'Tasks', icon: 'clipboard' }, { key: 'mail', name: 'Mail', icon: 'letter' }, { key: 'settings', name: 'Settings', icon: 'gear' },
];
