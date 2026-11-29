/** Dışarıda çizgisinde, tek renk editorial çizgi ikonlar. */
export function icon(name, size = 20) {
  const p = ICONS[name] || ICONS.book;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

const ICONS = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5A2.5 2.5 0 0 1 20 21.5z"/>',
  matematik: '<circle cx="8" cy="8" r="2.2"/><path d="M14 6.5l5 3-5 3z"/><path d="M5 16h6M8 13v6"/>',
  hayat: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12V10.5"/><path d="M10 20v-5h4v5"/>',
  sosyal: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a14 14 0 0 1 0 16M12 4a14 14 0 0 0 0 16"/>',
  fen: '<path d="M9 3h6M10 3v5l-4.5 8.5A3.4 3.4 0 0 0 8.5 21h7a3.4 3.4 0 0 0 3-4.5L14 8V3"/><path d="M9.5 14h5"/>',
  ingilizce: '<path d="M4 6h10a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H9l-5 3v-3"/><path d="M8 10h5M8 13h3"/>',
  din: '<path d="M12 3v4M8 7h8"/><path d="M6 21V10l6-3 6 3v11"/><path d="M10 21v-5h4v5"/>',
  uzay: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/><path d="M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5"/>',
  doga: '<path d="M12 21V11"/><path d="M12 14c-4-1-6-5-6-8 3 0 6 2 6 5 0-3 3-5 6-5 0 3-2 7-6 8z"/>',
  hayvanlar: '<path d="M5 10c0-2 1.2-3.5 3-3.5S11 8 11 10"/><path d="M13 10c0-2 1.2-3.5 3-3.5S19 8 19 10"/><path d="M5 11c0 5 3 8 7 8s7-3 7-8"/><circle cx="9.2" cy="12" r=".7" fill="currentColor" stroke="none"/><circle cx="14.8" cy="12" r=".7" fill="currentColor" stroke="none"/>',
  satranc: '<path d="M8 21h8M9 18h6l.5-3h-7z"/><path d="M10 15c0-2 1-3 2-5 1 2 2 3 2 5"/><path d="M9.5 10.5c1.2-2 2-4 2.5-6 .5 2 1.3 4 2.5 6"/>',
  kodlama: '<path d="M8 8 4 12l4 4M16 8l4 4-4 4M13 6l-2 12"/>',
  muzik: '<path d="M9 18a2.5 2.5 0 1 1 0-1"/><path d="M17 16a2.5 2.5 0 1 1 0-1"/><path d="M11 17.2V6l8-2v11.2"/>',
  resim: '<path d="M4 6h16v12H4z"/><circle cx="9" cy="10" r="1.3"/><path d="M4 16l5-5 4 4 3-3 4 4"/>',
  spor: '<circle cx="12" cy="12" r="8"/><path d="M12 4a12 8 0 0 1 0 16M12 4a12 8 0 0 0 0 16M4 12h16"/>',
  masallar: '<path d="M5 5h9a3 3 0 0 1 3 3v12H8a3 3 0 0 0-3 3z"/><path d="M17 8h2a2 2 0 0 1 2 2v11H8"/><path d="M8 9h6M8 12h5"/>',
};

const SUBJECT_ICON = {
  turkce: 'book', matematik: 'matematik', hayat: 'hayat', sosyal: 'sosyal',
  fen: 'fen', ingilizce: 'ingilizce', din: 'din',
};

export function subjectIcon(id, size = 20) {
  return icon(SUBJECT_ICON[id] || id || 'book', size);
}
