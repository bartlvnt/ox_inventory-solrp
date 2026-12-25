import React, { useContext, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { TransitionGroup } from 'react-transition-group';
import useNuiEvent from '../../hooks/useNuiEvent';
import useQueue from '../../hooks/useQueue';
import { Locale } from '../../store/locale';
import { getItemUrl } from '../../helpers';
import { SlotWithItem } from '../../typings';
import { Items } from '../../store/items';
import Fade from './transitions/Fade';
import { ui } from '../../solrp/design/theme/theme';
import { fetchNui } from '../../utils/fetchNui';

interface ItemNotificationProps {
  item: SlotWithItem;
  text: string;
  count?: number;
}

export const ItemNotificationsContext = React.createContext<{
  add: (item: ItemNotificationProps) => void;
} | null>(null);

export const useItemNotifications = () => {
  const itemNotificationsContext = useContext(ItemNotificationsContext);
  if (!itemNotificationsContext) throw new Error(`ItemNotificationsContext undefined`);
  return itemNotificationsContext;
};

// SolRP: Lua sends a locale key; these are the Hungarian words for the plate (the Lua locale
// has "Törölve" for a removed item, which reads as deleted).
const ACTION_TEXT: Record<string, string> = {
  used: 'Használva',
  ui_added: 'Bekerült',
  ui_removed: 'Kikerült',
  ui_holstered: 'Elrakva',
  ui_equipped: 'Előveve',
};

// SolRP item notice (DESIGN.md HUD: the one small notice plate): the item picture,
// the action as a label, then "1× Víz".
const ItemNotification = React.forwardRef(
  (props: { item: ItemNotificationProps; style?: React.CSSProperties }, ref: React.ForwardedRef<HTMLDivElement>) => {
    const slotItem = props.item.item;
    const itemUrl = getItemUrl(slotItem);
    const label = slotItem.metadata?.label || Items[slotItem.name]?.label || slotItem.name;

    return (
      <div className="item-notification game-plate" style={props.style} ref={ref}>
        <div
          className="item-notification-picture"
          style={{ backgroundImage: itemUrl ? `url(${itemUrl})` : 'none' }}
        />
        <div className="item-notification-text">
          <span className="item-notification-action">{props.item.text}</span>
          <span className="item-notification-item">
            {props.item.count ? `${props.item.count.toLocaleString('hu-HU')}× ` : ''}
            {label}
          </span>
        </div>
      </div>
    );
  }
);

export const ItemNotificationsProvider = ({ children }: { children: React.ReactNode }) => {
  const queue = useQueue<{
    id: number;
    item: ItemNotificationProps;
    ref: React.RefObject<HTMLDivElement | null>;
  }>();

  const add = (item: ItemNotificationProps) => {
    const ref = React.createRef<HTMLDivElement>();
    const notification = { id: Date.now(), item, ref: ref };

    queue.add(notification);

    const timeout = setTimeout(() => {
      queue.remove();
      clearTimeout(timeout);
    }, 2500);
  };

  const lebego = useSyncExternalStore(ui.subscribe, ui.get).style === 'lebego';
  useNuiEvent<[item: SlotWithItem, text: string, count?: number]>('itemNotify', ([item, text, count]) => {
    // "Lebegő": a small plate among the other notices, so that they cannot lie over each other (solrp/style_bridge.lua -> ox_lib-solrp Things.tsx).
    // What is taken into the hand is on the HUD already.
    if (lebego) {
      if (text === 'ui_added' || text === 'ui_removed')
        fetchNui('szn:item', { name: item.name, label: item.metadata?.label || Items[item.name]?.label || item.name, count: count ?? 1, out: text === 'ui_removed', picture: item.metadata?.image });
      return;
    }
    add({ item: item, text: ACTION_TEXT[text] || Locale[text] || text, count });
  });

  return (
    <ItemNotificationsContext.Provider value={{ add }}>
      {children}
      {createPortal(
        <TransitionGroup className="item-notification-container">
          {queue.values.map((notification, index) => (
            <Fade key={`item-notification-${index}`}>
              <ItemNotification item={notification.item} ref={notification.ref} />
            </Fade>
          ))}
        </TransitionGroup>,
        document.body
      )}
    </ItemNotificationsContext.Provider>
  );
};
