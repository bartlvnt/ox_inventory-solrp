import React, { useState, useRef, useEffect } from 'react';
import { useDrop } from 'react-dnd';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, setItemAmount } from '../../store/inventory';
import { DragSource } from '../../typings';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import { Locale } from '../../store/locale';
import UsefulControls from './UsefulControls';

// SolRP: Hungarian grouping (10 000; the separator is a no-break space).
const formatAmount = (n: number) => (n > 0 ? n.toLocaleString('hu-HU') : '0');
const digitsOnly = (s: string) => s.replace(/\D/g, '');
const countDigitsBefore = (s: string, index: number) => digitsOnly(s.substring(0, index)).length;

const InventoryControl: React.FC = () => {
  const itemAmount = useAppSelector(selectItemAmount);
  const dispatch = useAppDispatch();

  const [infoVisible, setInfoVisible] = useState(false);
  const [value, setValue] = useState(formatAmount(itemAmount));
  const inputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number | null>(null);

  const [, use] = useDrop<DragSource, void, any>(() => ({
    accept: 'SLOT',
    drop: (source) => {
      source.inventory === 'player' && onUse(source.item);
    },
  }));

  const [, give] = useDrop<DragSource, void, any>(() => ({
    accept: 'SLOT',
    drop: (source) => {
      source.inventory === 'player' && onGive(source.item);
    },
  }));

  const commitValue = (raw: string, cursorIndex: number) => {
    const digitsBefore = countDigitsBefore(raw, cursorIndex);
    const num = parseInt(digitsOnly(raw), 10) || 0;

    setValue(formatAmount(num));
    dispatch(setItemAmount(num));
    cursorRef.current = digitsBefore;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    commitValue(event.target.value, event.target.selectionStart ?? 0);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const el = event.currentTarget;
    const pos = el.selectionStart ?? 0;

    if (pos !== el.selectionEnd) return;

    // Deleting next to a thousands separator deletes the digit beyond it.
    const isSeparator = (ch?: string) => ch !== undefined && !/\d/.test(ch);
    if (event.key === 'Backspace' && isSeparator(el.value[pos - 1])) {
      event.preventDefault();
      commitValue(el.value.slice(0, pos - 2) + el.value.slice(pos), pos - 2);
    } else if (event.key === 'Delete' && isSeparator(el.value[pos])) {
      event.preventDefault();
      commitValue(el.value.slice(0, pos) + el.value.slice(pos + 2), pos);
    }
  };

  useEffect(() => {
    if (!inputRef.current || cursorRef.current === null) return;
    let newPos = 0;
    let count = 0;

    for (let i = 0; i < value.length && count < cursorRef.current; i++) {
      if (/\d/.test(value[i])) count++;
      newPos++;
    }

    inputRef.current.setSelectionRange(newPos, newPos);
    cursorRef.current = null;
  }, [value]);

  // SolRP middle column (design/mockups/leltar.html): the amount field and three ghost buttons,
  // level with the top of the grids. Drag an item onto Használat / Átadás, as before.
  return (
    <>
      <UsefulControls infoVisible={infoVisible} setInfoVisible={setInfoVisible} />
      <div className="inventory-control">
        <label className="inventory-control-label" htmlFor="inventory-amount">
          Mennyiség
        </label>
        <input
          id="inventory-amount"
          className="inventory-control-input num"
          type="text"
          inputMode="numeric"
          ref={inputRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          min={0}
        />
        <span className="inventory-control-hint">0 = az egész halom</span>
        <button className="inventory-control-button" ref={(el) => void use(el)}>
          Használat
        </button>
        <button className="inventory-control-button" ref={(el) => void give(el)}>
          {Locale.ui_give || 'Átadás'}
        </button>
        <button className="inventory-control-button" onClick={() => fetchNui('exit')}>
          {Locale.ui_close || 'Bezárás'}
        </button>
      </div>

      <button className="useful-controls-button" onClick={() => setInfoVisible(true)} aria-label="Billentyűk">
        {/* line icon on the 24 grid, in the text colour (DESIGN.md: icons) */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5" />
          <path d="M12 7.6v.1" strokeWidth="2.4" />
        </svg>
      </button>
    </>
  );
};

export default InventoryControl;
