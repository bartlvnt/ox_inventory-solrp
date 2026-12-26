/**
 * Where an item picture's drawing ends: the empty (transparent) strip under it, so every item can
 * stand on the same line (design/shelf/shelf.css) and none hangs in the air. Pictures come from everywhere (our
 * own, ox_inventory's, a server owner's), so it is measured once for each picture, in a small canvas.
 *
 * stand(element, url) writes three numbers on the element, all as a fraction of the picture box's side:
 *   --ground  the empty strip under the drawing (of a picture fitted into a square box, aligned to its bottom)
 *   --head    the empty strip above it
 *   --wide    how wide the drawing itself is
 * If a picture cannot be read (another origin without permission), it stays at the CSS default.
 */
interface Edges { ground: number; head: number; wide: number }

const SIDE = 96;       // measured this small: enough for a picture shown at 60-450 px
const SOLID = 60;      // alpha 0-255: soft shadows inside a picture do not count
const known = new Map<string, Promise<Edges | null>>();

// ox_inventory gives nui:// addresses; the page itself is served from https://cfx-nui-<resource>/.
const readable = (url: string) => url.replace(/^nui:\/\/([^/]+)\//, 'https://cfx-nui-$1/');

function measure(url: string): Promise<Edges | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onerror = () => resolve(null);
    image.onload = () => {
      try {
        const scale = SIDE / Math.max(image.naturalWidth, image.naturalHeight);
        const w = Math.max(1, Math.round(image.naturalWidth * scale));
        const h = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, w, h);
        const { data } = context.getImageData(0, 0, w, h);
        const solid = (y: number) => { for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > SOLID) return true; return false; };
        let top = 0;
        let bottom = h - 1;
        while (top < h && !solid(top)) top++;
        if (top === h) return resolve(null); // nothing drawn
        while (!solid(bottom)) bottom--;
        const inked = (x: number) => { for (let y = top; y <= bottom; y++) if (data[(y * w + x) * 4 + 3] > SOLID) return true; return false; };
        let left = 0;
        let right = w - 1;
        while (!inked(left)) left++;
        while (!inked(right)) right--;
        resolve({ wide: (right - left + 1) / SIDE, ground: (h - 1 - bottom) / SIDE, head: (SIDE - h + top) / SIDE });
      } catch { resolve(null); /* the canvas may not be read */ }
    };
    image.src = readable(url);
  });
}

export function stand(element: HTMLElement | null, url: string | undefined) {
  if (!element || !url) return;
  let edges = known.get(url);
  if (!edges) known.set(url, (edges = measure(url)));
  element.dataset.picture = url;
  void edges.then((found) => {
    if (element.dataset.picture !== url) return; // another picture came meanwhile
    if (found) {
      element.style.setProperty('--ground', found.ground.toFixed(3));
      element.style.setProperty('--head', found.head.toFixed(3));
      element.style.setProperty('--wide', found.wide.toFixed(3));
    } else {
      element.style.removeProperty('--ground');
      element.style.removeProperty('--head');
      element.style.removeProperty('--wide');
    }
  });
}
