// Interface icons: one consistent line style (24×24, round caps), in place of emoji.
const P: Record<string, string> = {
  arena: '<path d="m4 3 5 2 11 13-2 2L5 9zM15 16l5-4M14 20l3-3m-5-7 3-5 5-2-2 5-3 4M8 15l-4 4 1 1 5-3"/><path d="m5 4 4 4m7 12 2 2"/>',
  journal: '<path d="M5 4h11l3 3v13H5zM8 3v2m3-2v2m3-2v2m-6 7h8m-8 4h6m3-12v4h3"/><path d="M3 8h4m-4 4h4m-4 4h4"/>',
  rank: '<path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 2h8m-7-2h6"/>',
  invite: '<path d="M7 12v7h10v-7m-5-7v10m-4-5 4-5 4 5M4 15v7h16v-7"/>',

  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  bag: '<path d="M7 7h10a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a3 3 0 0 1 3-3z"/><path d="M9 7V5a3 3 0 0 1 6 0v2M8 14h8v4H8z"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L3.6 8.4l1.7-2.9 2.3.8 1.6-.9z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>',
  scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>',
  fist: '<path d="M6 11V8a2 2 0 0 1 4 0v3M10 10V7a2 2 0 0 1 4 0v4M14 10V8a2 2 0 0 1 4 0v5a7 7 0 0 1-7 7H10a4 4 0 0 1-4-4v-3a2 2 0 0 1 2-2h3"/>',
  anvil: '<path d="M3 7h13a5 5 0 0 1-5 5H9l1 4H6l1-4H5a2 2 0 0 1-2-2z"/><path d="M5 20h10M16 7h5"/>',
  orb: '<circle cx="12" cy="10" r="6"/><path d="M8 20h8M10 16l-1 4M14 16l1 4M10 8a2.5 2.5 0 0 1 3-1"/>',
  castle: '<path d="M4 21V9l2-1V5h2v2h2V5h4v2h2V5h2v3l2 1v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
};
export function ui(name: keyof typeof P | string, cls = 'ui'): string {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] ?? ''}</svg>`;
}
