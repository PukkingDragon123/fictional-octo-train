// THE PAY SLIP (round 50, docs/CORE_LOOP.md "Progression"): what the Institute pays for a run, whatever became of the unit.
// Pure numbers: src/ui/death/stats.ts fills it in, scripts/archivecheck.mjs plays a first run with it. Paid on the spot
// and not on the slip: photographs, quest cells, the first scan of a kind (SCAN), the first sample of a kind (SAMPLE), a
// find of a new kind taken apart (1). Nothing else pays research points: not kills, metres, hours or a finished file.
export interface RunFacts { rooms: number; dollars: number; nights: number; novel: boolean; home: boolean; minutes: number; first: boolean }
/** the first scan of a kind; the first sample of a species that reaches the lab */
export const SCAN = 2, SAMPLE = 2;
/** what one node at the foot of a row costs, and so the least a run is worth: the first one, or ten minutes lived */
export const FLOOR = 8;
export function paySlip(f: RunFacts): { rooms: number; dollars: number; nights: number; novel: number; home: number; floor: number; total: number } {
  const rooms = Math.min(6, Math.floor(f.rooms / 8)), dollars = Math.min(6, Math.floor(f.dollars / 150)), nights = Math.min(9, f.nights * 3), novel = f.novel ? 2 : 0, home = f.home ? 6 : 0;
  const sum = rooms + dollars + nights + novel + home, floor = f.first || f.minutes >= 10 ? Math.max(0, FLOOR - sum) : 0;
  return { rooms, dollars, nights, novel, home, floor, total: Math.max(1, sum + floor) };
}
