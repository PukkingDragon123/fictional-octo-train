// The credits and the legal notes: what the paper roll says (./roll, from the settings bench; and CREDITS.md / docs/EULA.md / docs/PRIVACY.md
// in the repository). Everything third-party in the game is listed here with its licence.
import { AUDIO_CREDITS } from '../../audio/credits';

export const PROP_CREDITS = ['Steel Frame Shelves 02', 'Chemistry Set', 'Vintage Microscope', 'Bunsen Burner', 'Metal Stools', 'Tool Cart', 'Industrial Storage Cart', 'Hand Truck',
  'Barrel 03', 'Small LPG Tank', 'and the rest of the lab props'];
export const FONT_CREDITS: [string, string, string][] = [
  ['Alagard', 'Hewett Tsoi', 'free font licence'],
  ['Alfa Slab One', 'JM Solé', 'SIL OFL 1.1'], ['Big Shoulders Stencil', 'Patric King (XO Type)', 'SIL OFL 1.1'], ['Caveat', 'Impallari Type', 'SIL OFL 1.1'],
  ['Courier Prime', 'Alan Dague-Greene', 'SIL OFL 1.1'], ['EB Garamond', 'Georg Duffner, Octavio Pardo', 'SIL OFL 1.1'], ['Handjet', 'Rosetta Type', 'SIL OFL 1.1'],
  ['IBM Plex Mono', 'IBM', 'SIL OFL 1.1'], ['Micro 5', 'The Soft Type Project Authors', 'SIL OFL 1.1'], ['Nixie One', 'Jovanny Lemonad', 'SIL OFL 1.1'], ['Oswald', 'The Oswald Project Authors', 'SIL OFL 1.1'],
  ['Share Tech Mono', 'Carrois Apostrophe', 'SIL OFL 1.1'], ['Silkscreen', 'Jason Kottke', 'SIL OFL 1.1'], ['Special Elite', 'Astigmatic', 'Apache 2.0'], ['Tiny5', 'Gissio', 'SIL OFL 1.1'],
  ['VT323', 'Peter Hull', 'SIL OFL 1.1'], ['Workbench', 'Jens Kutilek', 'SIL OFL 1.1'],
];
export const LIB_CREDITS: [string, string][] = [
  ['three.js', 'MIT'], ['Vite', 'MIT'], ['TypeScript', 'Apache 2.0'], ['ws', 'MIT'], ['Electron', 'MIT'], ['Chromium', 'BSD and others'], ['steamworks.js', 'MIT'], ['Steamworks SDK', 'Valve redistributable'],
  ['Kokoro-82M (Dr. Calder\'s voice, "af_heart")', 'Apache 2.0'],
];

/** a printed line: the head of a part (its icon and word), a name with what is said of it under it, or plain words */
export type Print = { head: string; icon: string } | { name: string; of: string } | { say: string };
export function creditLines(): Print[] {
  const authors = [...new Set(AUDIO_CREDITS.map((a) => a.author.replace(/@.*/, '')))].sort((a, b) => a.localeCompare(b));
  return [
    { say: 'All names, places, inhabitants and story are original. Inspired by systemic survival games, the 2019 "noclip" creepypasta, liminal-space photography and VHS-era found footage.' },
    { head: 'Sound', icon: 'speaker' }, { say: 'Every sound effect, ambience and music track is a recording from OpenGameArt.org or the Internet Archive, dedicated to the public domain (CC0 1.0). With thanks to' }, ...authors.map((a) => ({ name: a, of: '' })),
    { head: 'Voice', icon: 'phone' }, { name: 'Dr. Iris Calder', of: 'Synthesised speech, Kokoro-82M, Apache 2.0' },
    { head: 'Props', icon: 'crate' }, { say: `Lab props from Poly Haven (polyhaven.com), CC0 1.0: ${PROP_CREDITS.join(', ')}. The field pack's picture is drawn from "Tactical Backpack 1T" by yronthal (sketchfab.com), CC BY 4.0, changed. Every other model, texture and inhabitant is made for the game.` },
    { head: 'Type', icon: 'letter' }, ...FONT_CREDITS.map(([n, by, lic]) => ({ name: n, of: `${by}, ${lic}` })),
    { head: 'Software', icon: 'gear' }, ...LIB_CREDITS.map(([n, lic]) => ({ name: n, of: lic })),
    { head: 'Privacy', icon: 'key' }, { say: 'Limbo Phobia collects no data. There are no accounts, analytics, ads or telemetry. Saves, settings and the error log stay on this computer (and in Steam Cloud, if you use it). Co-op is the only part that uses the network: it connects to the relay address you type in, and nothing else.' },
    { head: 'Licence', icon: 'ledger' }, { say: 'Licensed, not sold, for personal play. Do not resell or redistribute the game. Provided as is, without warranty. Full text: EULA.txt beside the game.' },
  ];
}
