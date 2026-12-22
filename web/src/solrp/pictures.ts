// SolRP: a place shows a picture of about 100 px, so it gets the 256 px copy of our own item pictures (web/images/small, made
// by rp-szerver design/sync-design.mjs). A stock picture, or one from another address, has no copy: it is used as it is.
import { getItemUrl } from '../helpers';
import { imagepath } from '../store/imagepath';
import type { SlotWithItem } from '../typings';
import names from './design/items-small.json';

const small = new Set<string>(names);

export function smallUrl(item: string | SlotWithItem): string | undefined {
  const url = getItemUrl(item);
  const name = url?.startsWith(`${imagepath}/`) && url.endsWith('.png') ? url.slice(imagepath.length + 1, -4) : '';
  return small.has(name) ? `${imagepath}/small/${name}.webp` : url;
}
