// The pockets (rp-szerver docs/uj-feluletek-5.md 22.): oneself in large with the name and the weight, the pockets in the middle, the five quick buttons
// under them, and at the right the chosen thing with what can be done with it. What lies on the ground is at the right too; with nothing there, the
// right side takes what is dragged onto it and puts it down.
import React, { useRef } from 'react';
import { useDragLayer, useDrop } from 'react-dnd';
import type { DragSource } from '../../typings';
import { isSlotWithItem } from '../../helpers';
import { onDrop } from '../../dnd/onDrop';
import { kindOf } from '../design/menu/items';
import { Button, Icon, useOrder } from '../design/menu/Menu';
import { useScene } from '../scene';
import { aboutOf, Amount, Fit, Head, HOTBAR, Load, Places, Shelf, useBoard, useFacts, useKeys } from './board';
import { PocketLesson, useTaught } from './Lesson';
import { Side } from './Pair';
import { Picture } from './Place';
import { itemLabel } from './ShelfItem';

/** To the ground: the first place there that takes it. It stands out while something is dragged. */
function Ground() {
  const dragging = useDragLayer((monitor) => monitor.isDragging());
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(() => ({
    accept: 'SLOT',
    collect: (monitor) => ({ isOver: monitor.isOver() }),
    canDrop: (source) => source.inventory === 'player',
    drop: (source, monitor) => void (monitor.didDrop() || onDrop(source)),
  }));
  return (
    <div ref={(el) => void drop(el)} className={`inv-ground${dragging ? ' up' : ''}${isOver ? ' over' : ''}`}>
      <Icon name="down" /><b className="jm-title">Földre</b><span>Itt elengedve leteszed</span>
    </div>
  );
}

export function Pockets() {
  const board = useBoard();
  const { left, right, item, mine, canMove, canHalve, use, give, move, halve } = board;
  const scene = useScene();
  const root = useRef<HTMLDivElement>(null);
  const facts = useFacts(item, mine, false);
  useOrder(root);
  useKeys(root, { e: () => (mine ? use() : move()), g: give, x: () => mine && move(), f: () => move(), h: halve });

  const there = right.items.some((slot) => isSlotWithItem(slot));
  const taken = left.items.filter((slot) => isSlotWithItem(slot)).length;
  const about = item ? aboutOf(item) : '';
  const taught = useTaught(left);
  return (
    <div ref={root} className={`inv film pockets${there ? ' there' : ''}${scene.on === 'me' ? ' seen' : ''}${taught ? ' taught' : ''}`}>
      {scene.on === 'me' && scene.picture && <img className="inv-me" src={scene.picture} alt="" />}
      <i className="inv-shade" />
      <Head exit="Bezárom" />
      <div className="inv-who"><Fit text={left.label || 'Te'} sizes={[84, 72, 60, 50]} /><Load of={left} /></div>
      <section className="inv-own">
        <header><h2 className="jm-title">Zsebek</h2><span className="inv-soft">{taken} / {left.slots} hely</span></header>
        <Shelf of={left} slots={left.items.slice(HOTBAR)} />
        <div className="inv-hotbar"><span className="inv-soft">Gyorsgombok</span><div><Places inventory={left} slots={left.items.slice(0, HOTBAR)} look="bar" /></div></div>
      </section>
      <aside className="inv-it">
        {!there && <Ground />}
        {there && (
          <Side of={right} name="A földön">
            <header><h2 className="jm-title">A földön</h2></header>
            <Shelf of={right} />
          </Side>
        )}
        {item ? (
          <>
            {!there && <div className={`inv-large jm-kind-${kindOf(item.name)}`} key={`${mine}${item.slot}${item.name}`}><Picture item={item} large /></div>}
            <Fit text={itemLabel(item)} sizes={there ? [38, 32] : [56, 48, 40, 34]} lines={there ? 2 : 3} />
            {about && !there && <p>{about}</p>}
            <dl>{(there ? facts.slice(0, 2) : facts).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}{item.count > 1 && <div className="inv-many"><dt>Mennyit</dt><dd><Amount board={board} /></dd></div>}</dl>
            <footer>
              {mine ? <Button main k="E" onClick={use}>Használom</Button> : <Button main k="E" onClick={() => move()}>Felveszem</Button>}
              {mine && <Button k="G" onClick={give}>Átadom</Button>}
              {mine && canMove && <Button k="X" onClick={() => move()}>Eldobom</Button>}
              {mine && canHalve && !there && <button type="button" className="inv-quiet" onClick={halve}>A felét külön teszem<kbd className="jm-key">H</kbd></button>}
            </footer>
          </>
        ) : <p className="inv-none">Üresek a zsebeid. Amit felveszel vagy veszel, ide kerül.</p>}
      </aside>
      <PocketLesson left={left} chosen={mine ? item?.name : undefined} />
    </div>
  );
}
