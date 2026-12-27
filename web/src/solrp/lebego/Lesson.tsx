// SolRP: the 2nd step of the first day, on the pockets (rp-szerver design/targyak/kepernyok/273.jpg). It is drawn as the pages of szn_menus draw theirs
// (rp-szerver szn_menus/web/src/screens/jm/LessonSpot.tsx, lesson.css): everything a little darker but what has to be pressed, that has a white frame and a
// number, and a card says why. It catches nothing: the bag under it works as before.
import React, { useLayoutEffect, useState, type CSSProperties } from 'react';
import { isSlotWithItem } from '../../helpers';
import type { Inventory } from '../../typings';
import { Icon, Key } from '../design/menu/Menu';
import { capOf, useLesson } from '../lesson';
import cap1 from './cap1.webp';
import cap2 from './cap2.webp';
import cap3 from './cap3.webp';
import './lesson.scss';

const STEPS = 8;
const ITEM = 'sorszam';
interface Box { n: number; left: number; top: number; width: number; height: number; round: number }

/** Where the marked things are now. They move, so it looks again and again; only a real change is drawn. */
function useBoxes(find: () => [number, Element | null | undefined][]): Box[] {
  const [boxes, setBoxes] = useState<Box[]>([]);
  useLayoutEffect(() => {
    const look = () => {
      const found = find().flatMap(([n, el]) => {
        const at = el?.getBoundingClientRect();
        if (!el || !at || at.width < 4) return [];
        return [{ n, left: Math.round(at.left), top: Math.round(at.top), width: Math.round(at.width), height: Math.round(at.height), round: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 }];
      });
      setBoxes((was) => (JSON.stringify(was) === JSON.stringify(found) ? was : found));
    };
    look();
    const timer = window.setInterval(look, 120);
    return () => window.clearInterval(timer);
  });
  return boxes;
}

/** Is it on the bag now? The number has to be in it. */
export const useTaught = (left: Inventory) => !!useLesson() && left.items.some((one) => isSlotWithItem(one) && one.name === ITEM);

/** `chosen`: the thing the button would use now; it is marked only when that is the number of the queue. */
export function PocketLesson({ left, chosen }: { left: Inventory; chosen?: string }) {
  const lesson = useLesson();
  const slot = lesson ? left.items.find((one) => isSlotWithItem(one) && one.name === ITEM)?.slot : undefined;
  return slot === undefined || !lesson ? null : <Marks slot={slot} ready={chosen === ITEM} at={lesson.at} main={lesson.main} skip={lesson.skip} sure={lesson.sure} />;
}

const WORDS: Record<number, [string, string]> = { 1: ['Kattints a sorszámra', 'Minden tárgyat így választasz ki.'], 2: ['Használd', 'Vagy nyomd meg az E-t.'] };

function Marks({ slot, ready, at, main, skip, sure }: { slot: number; ready: boolean; at: number; main?: string; skip?: string; sure?: boolean }) {
  const boxes = useBoxes(() => [[1, document.querySelector(`.pockets [data-at="player:${slot}"]`)], [2, ready ? document.querySelector('.pockets .inv-it footer .jm-btn.main') : null]]);
  const px = (value: number) => `${value}px`;
  const cap = main && capOf(main), kind = !cap || cap.length < 2 ? cap1 : cap.length < 4 ? cap2 : cap3;
  return (
    <div className="teach">
      <svg aria-hidden="true">
        <defs><mask id="teach-holes"><rect width="100%" height="100%" fill="white" />{boxes.map((one) => <rect key={one.n} x={one.left} y={one.top} width={one.width} height={one.height} rx={Math.max(4, one.round)} fill="black" />)}</mask></defs>
        <rect className="teach-dark" width="100%" height="100%" mask="url(#teach-holes)" />
      </svg>
      {boxes.map((one) => (
        <div key={one.n} className={`teach-mark at${one.n}${one.n === 1 && one.top > window.innerHeight * 0.6 ? ' low' : ''}`} style={{ left: px(one.left), top: px(one.top), width: px(one.width), height: px(one.height), '--round': px(one.round) } as CSSProperties}>
          <i /><b>{one.n}</b>
          <p><b>{one.n}</b><strong className="jm-poster">{WORDS[one.n][0]}</strong><span>{WORDS[one.n][1]}</span></p>
        </div>
      ))}
      <section className="teach-card">
        <div className="teach-bars">{Array.from({ length: STEPS }, (_, i) => <i key={i}><u style={{ transform: `scaleX(${i + 1 < at ? 1 : i + 1 === at ? 0.46 : 0})` }} /></i>)}</div>
        <header><span>{at}. lépés a {STEPS}-ból</span><span>Kihagyom<Key>{skip ? capOf(skip) : '/kihagyom'}</Key></span></header>
        <h1 className="jm-poster">Ez a táskád</h1>
        <p>Itt van minden, ami nálad van: papír, pénz, étel, telefon. Amit gyakran használsz, húzd az öt{'\u00a0'}gyorsgombra.</p>
        {sure ? <p className="teach-say"><Icon name="alert" />{skip ? `Kihagyod? Nyomd meg újra:\u00a0${capOf(skip)}` : 'Kihagyod? Írd be újra: /kihagyom'}</p>
          : cap ? <div className="teach-act"><span className={cap.length < 2 ? '' : cap.length < 4 ? 'wide' : 'long'} style={{ '--cap': `url(${kind})` } as CSSProperties}><b>{cap}</b></span><strong className="jm-poster">Kinyitom,<br />bezárom</strong></div>
            : <p className="teach-say"><Icon name="keyboard" />Állíts be hozzá gombot: Esc,{'\u00a0'}Beállítások</p>}
      </section>
    </div>
  );
}
