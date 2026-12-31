// The notes on the picture at the top of the homepage. Pointing at a place, focusing its marker, or pressing the marker opens
// its note, one at a time. The note stays open while the pointer is on it or while some of its text is selected, so a visitor
// can read it and copy from it. A note and a box under one of the buttons (Menu.astro) are never open together: pointing does
// nothing while a box is open, and a press or the keyboard closes the box first.

/** Space between a marker and its note, in pixels. The note's ::before covers it, so a pointer can cross without leaving. */
const GAP = 14;
/** How close to a corner of the note the point that shows its marker may get, in pixels. */
const CORNER = 24;
/** Space a note keeps from the markers of other places. */
const CLEAR = 4;
/** How wide a note gets where the shape it has in the styles doesn't fit. */
const NARROW = '15.5em';
/** Space a note keeps from the edges of the window. */
const MARGIN = 12;
/** How long a note waits before it closes, for a pointer that cuts a corner on the way to it. */
const CLOSE_MS = 220;
/** How long a pointer rests on another place before that note takes over from the open one. */
const SWITCH_MS = 140;
/** How long the picture has to itself before the first marker, and the time from one marker to the next. */
const ALONE_MS = 1000;
const BETWEEN_MS = 180;
/**
 * What makes a place for a note worse, per square pixel (and for `far`, per pixel). Covering the picture counts as 1.
 * `apart` is for a note that is not next to its marker, since a pointer can't get to it.
 */
const COST = { outside: 1000, control: 400, far: 4, apart: 30_000 };

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const area = (box: Box) => (box.right - box.left) * (box.bottom - box.top);

/** Where a note can go: under or over its marker, or beside it. It never covers its own marker. */
function choices(marker: Box, width: number, height: number, bounds: Box, otherMarkers: Box[]): Box[] {
  const box = (left: number, top: number): Box => ({ left, top, right: left + width, bottom: top + height });
  const x = clamp((marker.left + marker.right - width) / 2, bounds.left, bounds.right - width);
  const y = clamp((marker.top + marker.bottom - height) / 2, bounds.top, bounds.bottom - height);
  const over = marker.top - GAP - height;
  // Over the whole row of markers, where one of them is in the way (on phones).
  const inTheWay = otherMarkers.filter((other) => overlap(box(x, over), other));
  const overAll = Math.min(over, ...inTheWay.map((other) => other.top - GAP - height));
  return [
    ...[x, marker.left - GAP, marker.right + GAP - width].flatMap((left) => [box(left, marker.bottom + GAP), box(left, over)]),
    box(marker.left - GAP - width, y),
    box(marker.right + GAP, y),
    box(x, overAll),
  ];
}

/** More places next to the marker, each just clear of another one, for a small window. */
function tightChoices(marker: Box, width: number, height: number, otherMarkers: Box[]): Box[] {
  const box = (left: number, top: number): Box => ({ left, top, right: left + width, bottom: top + height });
  const between = (first: number, last: number, starts: number[]) => [first, last, ...starts.filter((start) => start > first && start < last)];
  const lefts = between(marker.right + GAP - width, marker.left - GAP, otherMarkers.flatMap((other) => [other.right + CLEAR, other.left - CLEAR - width]));
  const tops = between(marker.bottom + GAP - height, marker.top - GAP, otherMarkers.flatMap((other) => [other.bottom + CLEAR, other.top - CLEAR - height]));
  return [
    ...lefts.flatMap((left) => [box(left, marker.bottom + GAP), box(left, marker.top - GAP - height)]),
    ...tops.flatMap((top) => [box(marker.left - GAP - width, top), box(marker.right + GAP, top)]),
  ];
}

/** Makes a note only as wide as its longest line, so it has the same space on both sides. */
function fit(note: HTMLElement, maxWidth = '') {
  note.style.maxWidth = maxWidth;
  note.style.width = '';
  const range = document.createRange();
  const ends = [...note.children].map((part) => {
    range.selectNodeContents(part);
    return range.getBoundingClientRect().right;
  });
  note.style.width = `${Math.ceil(Math.max(...ends) - note.getBoundingClientRect().left + parseFloat(getComputedStyle(note).paddingRight))}px`;
}

/** Which side of its marker a note is on, if it is next to it. */
function sideOf(marker: Box, box: Box) {
  const sides = { over: marker.top - box.bottom, under: box.top - marker.bottom, left: marker.left - box.right, right: box.left - marker.right };
  return (Object.keys(sides) as (keyof typeof sides)[]).find((name) => Math.abs(sides[name] - GAP) < 1);
}

/** Points a note at its marker, unless it had to go further away. */
function pointAt(marker: Box, note: HTMLElement, box: Box) {
  const side = sideOf(marker, box);
  const vertical = side === 'over' || side === 'under';
  const middle = vertical ? (marker.left + marker.right) / 2 - box.left : (marker.top + marker.bottom) / 2 - box.top;
  note.toggleAttribute('data-side', Boolean(side));
  if (side) note.dataset.side = side;
  note.style.setProperty('--tail', `${clamp(middle, CORNER, (vertical ? box.right - box.left : box.bottom - box.top) - CORNER)}px`);
}

/** Brings the markers in one at a time, in the order they are listed, once the picture has been alone for a moment. */
export function bringIn(view: HTMLElement) {
  const atOnce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  view.querySelectorAll<HTMLElement>('[data-spot]').forEach((spot, i) => {
    window.setTimeout(() => spot.setAttribute('data-in', ''), atOnce ? 0 : ALONE_MS + i * BETWEEN_MS);
  });
}

/** Opens and closes the notes in `view`. `keepClear` is what a note should not cover besides the markers. */
export function openNotes(view: HTMLElement, keepClear: HTMLElement[]) {
  const spots = [...view.querySelectorAll<HTMLElement>('[data-spot]')];
  const markerOf = (spot: HTMLElement) => spot.querySelector<HTMLElement>('[data-spot-marker]')!;
  const noteOf = (spot: HTMLElement) => spot.querySelector<HTMLElement>('[data-spot-note]')!;
  const boxes = keepClear.flatMap((control) => [...control.querySelectorAll('details')]);
  const isBoxOpen = () => boxes.some((box) => box.open);
  let current: HTMLElement | undefined;
  let pressed = false;
  let timer: number | undefined;

  /** Puts the note on the side of its marker where it covers the least. */
  const place = (spot: HTMLElement) => {
    const note = noteOf(spot);
    const picture = view.getBoundingClientRect();
    // The header stays at the top of the window, and the picture starts right under it.
    const header = picture.top + window.scrollY;
    const bounds = {
      left: MARGIN,
      top: Math.max(picture.top, header) + MARGIN,
      right: document.documentElement.clientWidth - MARGIN,
      bottom: Math.min(picture.bottom, window.innerHeight - MARGIN),
    };
    const otherMarkers = spots.filter((other) => other !== spot).map((other) => markerOf(other).getBoundingClientRect());
    const controls = [...otherMarkers, ...keepClear.map((control) => control.getBoundingClientRect())];
    const places = spots.map((other) => other.getBoundingClientRect());
    const marker = markerOf(spot).getBoundingClientRect();
    const trouble = (box: Box) =>
      (area(box) - overlap(box, bounds)) * COST.outside +
      controls.reduce((sum, control) => sum + overlap(box, control) * COST.control, 0) +
      (sideOf(marker, box) ? 0 : COST.apart);
    const cost = (box: Box) =>
      trouble(box) +
      places.reduce((sum, other) => sum + overlap(box, other), 0) +
      (Math.hypot(box.left + box.right - marker.left - marker.right, box.top + box.bottom - marker.top - marker.bottom) / 2) * COST.far;
    const cheapest = (boxes: Box[]) => boxes.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    const usual = () => choices(marker, note.offsetWidth, note.offsetHeight, bounds, otherMarkers);
    const tight = () => tightChoices(marker, note.offsetWidth, note.offsetHeight, otherMarkers);
    fit(note);
    let best = cheapest(usual());
    if (trouble(best)) best = cheapest([best, ...tight()]);
    if (trouble(best)) {
      fit(note, NARROW);
      const narrow = cheapest([...usual(), ...tight()]);
      if (trouble(narrow) < trouble(best)) best = narrow;
      else fit(note);
    }
    const origin = spot.getBoundingClientRect();
    note.style.left = `${best.left - origin.left}px`;
    note.style.top = `${best.top - origin.top}px`;
    pointAt(marker, note, best);
  };

  const isSelecting = () => {
    const selection = window.getSelection();
    return Boolean(current && selection && !selection.isCollapsed && current.contains(selection.anchorNode));
  };

  const show = (spot?: HTMLElement) => {
    window.clearTimeout(timer);
    pressed = false;
    if (spot === current) return;
    if (isSelecting()) window.getSelection()?.removeAllRanges();
    current?.removeAttribute('data-open');
    current = spot;
    if (!spot) return;
    boxes.forEach((box) => (box.open = false));
    // For a visitor who gets to a place before its marker does.
    spot.setAttribute('data-in', '');
    place(spot);
    spot.setAttribute('data-open', '');
  };

  spots.forEach((spot) => {
    const button = spot.querySelector('button');

    spot.addEventListener('pointerenter', ({ pointerType }) => {
      if (pointerType !== 'mouse') return;
      window.clearTimeout(timer);
      if (spot === current || isSelecting() || isBoxOpen()) return;
      if (current) timer = window.setTimeout(() => show(spot), SWITCH_MS);
      else show(spot);
    });
    spot.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType !== 'mouse') return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!pressed && !isSelecting()) show();
      }, CLOSE_MS);
    });

    button?.addEventListener('click', () => {
      const close = spot === current && pressed;
      show(close ? undefined : spot);
      pressed = !close;
    });
    button?.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) show(spot);
    });
    button?.addEventListener('blur', ({ relatedTarget }) => {
      if (spot === current && relatedTarget) show();
    });
  });

  boxes.forEach((box) =>
    box.addEventListener('toggle', () => {
      if (box.open) show();
    }),
  );

  // A press anywhere else closes the note. A drag that selects its text can end outside it, so what counts is where it starts.
  const isInside = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest('[data-spot]'));
  let startedInside = false;
  document.addEventListener('pointerdown', ({ target }) => (startedInside = isInside(target)));
  document.addEventListener('click', ({ target }) => {
    if (!startedInside && !isInside(target)) show();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') show();
  });
  window.addEventListener('resize', () => {
    if (current) place(current);
  });
}
