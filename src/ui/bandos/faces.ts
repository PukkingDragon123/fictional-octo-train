// THE WRIST UNIT'S PROGRAMS: their names and pictures, in the order of its keys (1 to 5).
export type PageKey = 'status' | 'map' | 'tasks' | 'mail' | 'settings';
export const PAGES: { key: PageKey; name: string; icon: string }[] = [
  { key: 'status', name: 'Status', icon: 'pstatus' }, { key: 'map', name: 'Map', icon: 'pmap' }, { key: 'tasks', name: 'Tasks', icon: 'ptasks' }, { key: 'mail', name: 'Mail', icon: 'pmail' }, { key: 'settings', name: 'Settings', icon: 'psettings' },
];
