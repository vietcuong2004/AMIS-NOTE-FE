type Rect = { left: number; top: number; right: number; bottom: number };
type Side = 'right' | 'left' | 'top' | 'bottom';
type Size = { width: number; height: number };

const edge = 12;
const gap = 16;
const inset = 4;

export function visibleSpotlight(target: HTMLElement, viewport: Size): Rect | null {
  const bounds = target.getBoundingClientRect();
  const rect = {
    left: Math.max(0, bounds.left),
    top: Math.max(0, bounds.top),
    right: Math.min(viewport.width, bounds.right),
    bottom: Math.min(viewport.height, bounds.bottom),
  };

  for (let parent = target.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const { overflowX, overflowY } = window.getComputedStyle(parent);
    if (!/(auto|scroll|hidden|clip)/.test(overflowX + overflowY)) continue;
    const box = parent.getBoundingClientRect();
    if (/(auto|scroll|hidden|clip)/.test(overflowX)) {
      rect.left = Math.max(rect.left, box.left);
      rect.right = Math.min(rect.right, box.right);
    }
    if (/(auto|scroll|hidden|clip)/.test(overflowY)) {
      rect.top = Math.max(rect.top, box.top);
      rect.bottom = Math.min(rect.bottom, box.bottom);
    }
  }

  if (rect.right <= rect.left || rect.bottom <= rect.top) return null;
  return {
    left: Math.max(0, rect.left - inset),
    right: Math.min(viewport.width, rect.right + inset),
    top: Math.max(0, rect.top - inset),
    bottom: Math.min(viewport.height, rect.bottom + inset),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function placeSpotlight(rect: Rect, viewport: Size, popup: Size, preferred: 'right' | 'bottom') {
  const { width, height } = viewport;
  let spot = rect;
  const free = {
    left: spot.left - gap - edge,
    right: width - spot.right - gap - edge,
    top: spot.top - gap - edge,
    bottom: height - spot.bottom - gap - edge,
  };
  const vertical = (side: Side) => side === 'bottom' || side === 'top';
  const order: Side[] = preferred === 'right' ? ['right', 'bottom', 'top', 'left'] : ['bottom', 'top', 'left', 'right'];
  let side = order.find(position => free[position] >= (vertical(position) ? popup.height : popup.width));
  let maxHeight = height - edge * 2;

  if (!side) {
    // A tall target can span almost the whole display. On narrow screens show the visible part beside the card.
    const roomAboveCard = height - edge - popup.height - gap;
    const roomBelowCard = edge + popup.height + gap;
    const topPart = Math.min(spot.bottom, roomAboveCard) - spot.top;
    const bottomPart = spot.bottom - Math.max(spot.top, roomBelowCard);
    if (Math.max(topPart, bottomPart) >= 24) {
      side = topPart >= bottomPart ? 'bottom' : 'top';
      spot = side === 'bottom'
        ? { ...spot, bottom: Math.min(spot.bottom, roomAboveCard) }
        : { ...spot, top: Math.max(spot.top, roomBelowCard) };
    } else {
      side = free.bottom >= free.top ? 'bottom' : 'top';
      maxHeight = Math.max(64, free[side]);
    }
  }

  const cardHeight = Math.min(popup.height, maxHeight);
  const centerX = (spot.left + spot.right) / 2;
  const centerY = (spot.top + spot.bottom) / 2;
  const left = clamp(
    side === 'right' ? spot.right + gap : side === 'left' ? spot.left - gap - popup.width : centerX - popup.width / 2,
    edge,
    width - popup.width - edge,
  );
  const top = clamp(
    side === 'bottom' ? spot.bottom + gap : side === 'top' ? spot.top - gap - cardHeight : centerY - 48,
    edge,
    height - cardHeight - edge,
  );
  const pointer = vertical(side)
    ? clamp(centerX - left, 18, popup.width - 18)
    : clamp(centerY - top, 18, cardHeight - 18);
  return { spot, side, top, left, pointer, maxHeight };
}
