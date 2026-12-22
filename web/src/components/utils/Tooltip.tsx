import { flip, FloatingPortal, offset, shift, useFloating, useTransitionStyles } from '@floating-ui/react';
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { useAppSelector } from '../../store';
import SlotTooltip from '../inventory/SlotTooltip';
import { ui } from '../../solrp/design/theme/theme';

const Tooltip: React.FC = () => {
  const hoverData = useAppSelector((state) => state.tooltip);

  // SolRP: open towards the screen edge the cursor is nearer to, so the card never covers the
  // middle column (amount and buttons) between the two inventories.
  const [side, setSide] = useState<'left' | 'right'>('right');
  // SolRP (Shadow test 1, point 17): the position comes from the pointer. Until the page has seen
  // the pointer once, the tooltip stays hidden; otherwise it opened at the top left corner (0, 0)
  // over the title when the inventory opened under a resting cursor.
  const [hasPointer, setHasPointer] = useState(false);

  // In the "Lebegő" style there is no card to cover what is under it: a little further from the item.
  const lebego = useSyncExternalStore(ui.subscribe, ui.get).style === 'lebego';

  const { refs, context, floatingStyles } = useFloating({
    middleware: [flip(), shift({ padding: 12 }), offset({ mainAxis: lebego ? 64 : 16, crossAxis: 8 })],
    open: hoverData.open,
    placement: side === 'left' ? 'left-start' : 'right-start',
  });

  const { isMounted, styles } = useTransitionStyles(context, {
    duration: 120,
  });

  const handleMouseMove = ({ clientX, clientY }: MouseEvent | React.MouseEvent<unknown, MouseEvent>) => {
    setHasPointer(true);
    setSide(clientX < window.innerWidth / 2 ? 'left' : 'right');
    refs.setPositionReference({
      getBoundingClientRect() {
        return {
          width: 0,
          height: 0,
          x: clientX,
          y: clientY,
          left: clientX,
          top: clientY,
          right: clientX,
          bottom: clientY,
        };
      },
    });
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    // mouseover also fires when a slot appears under a resting cursor.
    window.addEventListener('mouseover', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseMove);
    };
  }, []);

  return (
    <>
      {isMounted && hasPointer && hoverData.item && hoverData.inventoryType && (
        <FloatingPortal>
          <SlotTooltip
            ref={refs.setFloating}
            style={{ ...floatingStyles, ...styles }}
            item={hoverData.item!}
            inventoryType={hoverData.inventoryType!}
          />
        </FloatingPortal>
      )}
    </>
  );
};

export default Tooltip;
