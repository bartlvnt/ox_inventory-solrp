import { AccentTitle } from '../../solrp/Title';
import React from 'react';
import {
  FloatingFocusManager,
  FloatingOverlay,
  FloatingPortal,
  useDismiss,
  useFloating,
  useInteractions,
  useTransitionStyles,
} from '@floating-ui/react';

// The stock list, in Hungarian. The actions are ox_inventory's own (client-side mouse handling).
const CONTROLS: { keys: string[]; text: string }[] = [
  { keys: ['Jobb klikk'], text: 'A tárgy helyi menüje' },
  { keys: ['Alt', 'Bal klikk'], text: 'A tárgy gyors használata' },
  { keys: ['Ctrl', 'Bal klikk'], text: 'Áthelyezés a másik oldalra' },
  { keys: ['Shift', 'Húzás'], text: 'A halom felének húzása' },
  { keys: ['Ctrl', 'Shift', 'Bal klikk'], text: 'A halom felének áthelyezése' },
];

interface Props {
  infoVisible: boolean;
  setInfoVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const UsefulControls: React.FC<Props> = ({ infoVisible, setInfoVisible }) => {
  const { refs, context } = useFloating({
    open: infoVisible,
    onOpenChange: setInfoVisible,
  });

  const dismiss = useDismiss(context, {
    outsidePressEvent: 'mousedown',
  });

  const { isMounted, styles } = useTransitionStyles(context);

  const { getFloatingProps } = useInteractions([dismiss]);

  return (
    <>
      {isMounted && (
        <FloatingPortal>
          <FloatingOverlay lockScroll className="useful-controls-dialog-overlay" data-open={infoVisible} style={styles}>
            <FloatingFocusManager context={context}>
              <div ref={refs.setFloating} {...getFloatingProps()} className="useful-controls-dialog" style={styles}>
                {/* SolRP: a menu card with key caps; Hungarian key names instead of RMB/LMB. */}
                <div className="useful-controls-dialog-title">
                  <AccentTitle text="Hasznos billentyűk" />
                  <button className="useful-controls-dialog-close" onClick={() => setInfoVisible(false)}>
                    Bezárás
                  </button>
                </div>
                <div className="useful-controls-content-wrapper">
                  {CONTROLS.map(({ keys, text }) => (
                    <div className="useful-controls-row" key={text}>
                      <span className="useful-controls-keys">
                        {keys.map((k, i) => (
                          <React.Fragment key={k}>
                            {i > 0 && <span className="useful-controls-plus">+</span>}
                            <span className="key">{k}</span>
                          </React.Fragment>
                        ))}
                      </span>
                      <span className="useful-controls-text">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </FloatingFocusManager>
          </FloatingOverlay>
        </FloatingPortal>
      )}
    </>
  );
};

export default UsefulControls;
