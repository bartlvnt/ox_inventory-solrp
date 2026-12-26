// SolRP "Lebegő" inventory (rp-szerver design/DESIGN.md 11.5): no window, but the thing itself. Each kind of place has a frame of its own:
//   Pockets  the pockets, and what lies on the ground      Pair    a boot, a glove box, a bag, a bin
//   Person   somebody who is searched                      Rack    a store, a locker, a safe
//   Bench    a workbench
// What can be done, the keys and the pieces they share: board.tsx. The kit: design/menu.
import React, { useRef } from 'react';
import { useAppSelector } from '../../store';
import { selectRightInventory } from '../../store/inventory';
import { InventoryType } from '../../typings';
import { Screen } from '../design/menu/Menu';
import { pointing, selection } from '../selection';
import { useScene } from '../scene';
import { Bench } from './Bench';
import { shown } from './board';
import { Pair } from './Pair';
import { Person } from './Person';
import { Pockets } from './Pockets';
import { Rack } from './Rack';

const FRAMES: Record<string, React.FC> = {
  '': Pockets, newdrop: Pockets, drop: Pockets, [InventoryType.CRAFTING]: Bench, otherplayer: Person, player: Person, stash: Rack, policeevidence: Rack,
};

const LebegoInventory: React.FC<{ open: boolean }> = ({ open }) => {
  const right = useAppSelector(selectRightInventory);
  const { on } = useScene();
  // While it closes, what was open stays: ox_inventory empties it a moment earlier.
  shown.open = open;
  // The staff only looks at something (/viewinv): the type says just that, `viewed` what it is (client.lua).
  const type = right.type === 'inspect' ? right.viewed ?? '' : right.type;
  const last = useRef(type);
  if (open) last.current = type;
  const Frame = right.type === 'inspect' && FRAMES[last.current] === Pockets ? Pair : FRAMES[last.current] ?? Pair;
  return (
    <Screen open={open} onGone={clearLebegoSelection} size={[1920, 1080]} className={Frame === Bench ? 'bench-screen' : `inv-screen${on ? ' seen' : ''}`}>
      <Frame />
    </Screen>
  );
};

// Forget the selection when the inventory closes, so the next opening starts clean.
export function clearLebegoSelection() {
  selection.set(null);
  pointing.set(null);
}

export default LebegoInventory;
