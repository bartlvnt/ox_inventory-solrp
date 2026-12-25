// What a thing is called: its own name (a key of a room, a paper), or the one of its kind.
import { Items } from '../../store/items';
import type { Slot } from '../../typings';

export const itemLabel = (item: { name: string; metadata?: Slot['metadata'] }): string =>
  item.metadata?.label || Items[item.name]?.label || item.name;
