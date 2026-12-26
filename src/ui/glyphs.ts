// All glyphs share a 24-unit grid so that their strokes line up at small sizes.
const paths = {
  bell: 'M5 15c2-2 1-8 4-10a5 5 0 0 1 6 0c3 2 2 8 4 10l2 2H3zM10 20q2 3 4 0M12 2v2',
  skip: 'M4 5l9 7-9 7zM15 6l6 6-6 6',
  blade: 'M4 20l5-5m-4-3 7 7M8 14l3 3 9-10V4h-3L7 13m-4 5 3 3',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  house: 'M2 11l10-8 10 8M5 10v10h5v-6h4v6h5V10M16 5V3h3v5',
  crown: 'M3 7l5 4 4-7 4 7 5-4-2 10H5L3 7zm3 13h12M12 13v1',
  book: 'M12 6c-2-2-6-3-10-2v15c4-1 8 0 10 2 2-2 6-3 10-2V4c-4-1-8 0-10 2zm0 0v15',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  muted: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
  options: 'M4 8h3m4 0h9M4 16h9m4 0h3M7 5v6h4V5zM13 13v6h4v-6z',
  gear: 'M10 2h4l.6 2.7 2.2 1.2 2.6-.8 2 3.5-2 1.9v3l2 1.9-2 3.5-2.6-.8-2.2 1.2L14 22h-4l-.6-2.7-2.2-1.2-2.6.8-2-3.5 2-1.9v-3l-2-1.9 2-3.5 2.6.8 2.2-1.2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z',
  back: 'M10 5l-7 7 7 7M3 12h18',
  play: 'M6 3l14 9-14 9z',
  next: 'M8 5l7 7-7 7',
  check: 'M3 12l6 6 12-13',
  flag: 'M5 22V4c5-5 9 4 15-1v11c-6 5-10-4-15 1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  retry: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  save: 'M4 3h13l4 4v14H4zM8 3v6h8V3m-8 18v-8h9v8',
  close: 'M5 5l14 14M19 5 5 19',
  paw: 'M4 9a1.5 2 0 1 0 0 .01M10 5a1.5 2 0 1 0 0 .01M16 5a1.5 2 0 1 0 0 .01M22 9a1.5 2 0 1 0 0 .01M5 17q1-3 5-6 2-1 4 0 4 3 5 6 1 4-3 4l-4-1-4 1q-4 0-3-4z',
};

export type Glyph = keyof typeof paths;

export function glyph(name: Glyph): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;
}
