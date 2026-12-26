// Somebody is searched (rp-szerver design/targyak/kepernyok/203.jpg): they stand in the middle, what is on you at the left, what is on them at the right.
// ox_inventory lets one do this only with the police or when they gave themselves up, and the server moves every single thing; their name comes only
// when the server tells it.
import React, { useRef } from 'react';
import { isSlotWithItem } from '../../helpers';
import { Button, useOrder } from '../design/menu/Menu';
import { useScene } from '../scene';
import { Amount, Fit, Head, loadText, Places, Shelf, useBoard, useKeys } from './board';
import { Shown, Side } from './Pair';
import { itemLabel } from './ShelfItem';

const ROWS = 4; // so many things at the most are rows, more of them are a grid

export function Person() {
  const board = useBoard();
  const { left, right, item, mine, looking, canMove, give, move, halve, takeAll } = board;
  const scene = useScene();
  const root = useRef<HTMLDivElement>(null);
  useOrder(root);
  useKeys(root, { e: () => move(), f: () => void takeAll(), g: give, h: halve });

  const theirs = right.items.filter((slot) => isSlotWithItem(slot));
  const rows = theirs.length > 0 && theirs.length <= ROWS;
  return (
    <div ref={root} className={`inv film person${scene.on === 'them' ? ' seen' : ''}`}>
      {scene.on === 'them' && scene.picture && <img className="inv-them" src={scene.picture} alt="" />}
      <i className="inv-shade" />
      <Head place={looking ? 'Megnézed' : 'Motozás'} exit={looking ? 'Bezárom' : 'Elengedem'} />
      <Side of={left} name="Nálad">
        <header><h2 className="jm-title">Nálad</h2><span className="inv-soft">{loadText(left)}</span></header>
        <Shelf of={left} />
      </Side>
      {scene.on !== 'them' && <Shown board={board} />}
      <div className="inv-name-of"><Fit text={right.label?.trim() || 'Ismeretlen'} sizes={[104, 88, 72, 58, 46]} lines={2} /><p>{looking ? 'Csak megnézheted, mi van nála.' : 'Látja, mit veszel el tőle.'}</p></div>
      <Side of={right} name="Nála">
        <header><h2 className="jm-title">Nála</h2><span className="inv-soft">{loadText(right)}</span></header>
        {theirs.length === 0 && <p className="inv-none">Nincs nála semmi.</p>}
        <Shelf of={right} className={rows ? 'rows' : ''}>
          {rows && <div className="inv-rows"><Places inventory={right} slots={theirs} look="wide" /></div>}
          <div className="inv-cards"><Places inventory={right} slots={rows ? right.items.filter((slot) => !isSlotWithItem(slot)) : right.items} look="cell" /></div>
        </Shelf>
      </Side>
      {item && !looking && (
        <footer className="inv-act">
          {item.count > 1 && <p><span>Mennyit</span><Amount board={board} /></p>}
          <Button main k="E" disabled={!canMove} onClick={() => move()}>{mine ? 'Odaadom' : 'Elveszem'}</Button>
          <Button k="F" disabled={!theirs.length} onClick={() => void takeAll()}>Mindent elveszek</Button>
        </footer>
      )}
      <span className="jm-sr" aria-live="polite">{item ? itemLabel(item) : ''}</span>
    </div>
  );
}
