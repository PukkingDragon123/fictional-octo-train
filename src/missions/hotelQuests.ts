// The Halcyon (src/world/gen/z_hotel.ts): the clearance that lets a unit in, and the Manager's house rules. Selling the
// floor to the press in its own linen room is a quest cell (Late Checkout, src/game/archive/cells.ts).
import { bus } from '../core/events';
import { G } from '../game/G';
import { op } from '../game/ops';
import { defQuest } from '../game/quests';
import type { QuestX } from './questRuntime';
import { has, count } from './missions';
import type { Zone } from '../world/zone';
import { houseState } from '../game/hotelHouse';

// ================================================================ the clearance: the Institute has to let the unit in
// A long way in: a thousand dollars through the press, five inhabitants on file, three data records read.
// Then the Clearance Office issues the card, and the card has to be swiped at the reader beside the door
// (stairwell landing 3, or the lift in the car park). Readers show the state with their lamp and padlock.
const clearance: QuestX = {
  key: 'ht_clearance', title: 'Clearance: Halcyon 3', giver: 'MERIDIAN CLEARANCE OFFICE', category: 'side', voice: 'radio',
  requires: ['first_haul'],
  desc: 'The third floor of the Halcyon is Institute property. Units go up there on the Institute\'s say-so only: money through the press, a field record, data on file. Earn it and the Clearance Office issues the card; the readers do the rest.',
  objectives: [
    { id: 'pay', text: 'Sell $1,000 to the press', check: () => (G.debt?.s?.total ?? 0) / 1000 },
    { id: 'scan', text: 'Five inhabitants on file (scanner)', check: (m) => count('scan:', 5)(m) },
    { id: 'data', text: 'Three data records read', check: (m) => count('read:', 3)(m) },
  ],
  reward: { items: [['ht_auth_card', 1]] },
  outro: 'CLEARANCE ISSUED. HALCYON 3. SWIPE AT THE READER.',
};
defQuest(clearance);

/** the readers' lamps follow the clearance (host): red and shut until the card is swiped, then green and open */
const syncReaders = (z: Zone | undefined) => {
  if (!z || G.role === 'client' || !G.missions?.flags?.has('unlock:ht_authorized')) return;
  for (const o of z.objects.values()) if (o.key === 'ht_reader' && !o.state.ok) op('objState', { z: z.key, uid: o.uid, patch: { ok: 1 } });
};
bus.on('flag', (k: string, on: boolean) => { if (k === 'unlock:ht_authorized' && on) for (const zk of ['stairwell', 'parking']) syncReaders(G.zones.get(zk)); });
bus.on('enterZone', (z: Zone) => { if (z && (z.key === 'stairwell' || z.key === 'parking')) syncReaders(z); });

// ================================================================ round 33: the house rules
// Handed out by the Manager at check-in (src/game/hotelHouse.ts): find the room she gave you, then keep her
// rules through a night (the morning's lift ding sets 'ht:night' for a unit still standing on the floor).
const houseRules: QuestX = {
  key: 'ht_rules', title: 'House Rules', giver: 'THE MANAGER', category: 'side', manual: true, voice: 'radio',
  desc: 'The Manager has given you a room and its key. Her rules are on the enamel card in every room: in your room by night, never run in her halls, never open your door after dark, out of the pool when the bell goes. Break one and she comes to see you. Break two and she eats you.',
  objectives: [
    { id: 'room', text: 'Find your room', check: has('ht:inroom') },
    { id: 'night', text: 'Keep the house rules through a night', check: has('ht:night') },
  ],
  where: () => { const d = houseState().door; return d ? { zone: 'hotel', x: d.x + 0.5, z: d.y + 0.5, label: 'ROOM' } : null; },
  outro: 'Good morning. Breakfast is not served.',
};
defQuest(houseRules);
