/**
 * Единая библиотека чистых округлых SVG-иконок в стиле Apple SF Symbols (24×24).
 * Заменяет системные эмодзи во всём интерфейсе «Юного исследователя».
 */

const PATHS = {
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  flask: '<path d="M10 2v6.5L4.8 17.7A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-3.3L14 8.5V2"/><path d="M8.5 2h7"/><path d="M7 15h10"/>',
  headphones: '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><path d="M21 17a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5ZM3 17a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5Z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-2.8L17 22l-1.5-8"/>',
  volumeOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/>',
  volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  expand: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
  shutter: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  sticker: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10l6-6V5a2 2 0 0 0-2-2z"/><path d="M15 21v-4a2 2 0 0 1 2-2h4"/><circle cx="9.5" cy="10" r="1"/><circle cx="14.5" cy="10" r="1"/><path d="M9.5 14a3.5 3.5 0 0 0 5 0"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/>',
  hourglass: '<path d="M5 2h14M5 22h14"/><path d="M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22"/><path d="M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>',
  fossil: '<circle cx="12" cy="12" r="8"/><path d="M12 12c0-2 1.5-3 3-3s3 1.5 3 3.5-2 4.5-5.5 4.5S6 14.5 6 11"/>',
  jelly: '<path d="M5 11a7 7 0 0 1 14 0H5z"/><path d="M8 14c0 2.5-1 4-1 6M12 14c0 2.8.5 4.5.5 7M16 14c0 2.5 1 4 1 6"/>',
  flame: '<path d="M12 2c2 3.5 6 6.5 6 11a6 6 0 1 1-12 0c0-2.5 1.3-4.5 2.6-6 .2 1.5 1.2 2.4 2.2 2.4.4-2.8 0-5.4 1.2-7.4z"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="9.5" r="1.2"/><circle cx="14.5" cy="9" r="1.2"/><circle cx="16" cy="13.5" r="1.2"/><path d="M12 21a2.5 2.5 0 0 0 0-5h-1.5a2 2 0 0 1 0-4"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  ear: '<path d="M6 10a6 6 0 1 1 12 0c0 4-3 5-4 8-1 3-4.5 4-6.5 2"/><path d="M9.5 10.5a2.5 2.5 0 0 1 5 0"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  snowflake: '<line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="4.9" y2="19.1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/>',
  drop: '<path d="M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z"/>',
  mountain: '<path d="M8 21l4-9 4 9"/><path d="M2 21l6-12 3 6 4-8 7 14H2z"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  star: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>',
};

export function iconSvg(name, { size = 20, strokeWidth = 2, className = '' } = {}) {
  const body = PATHS[name] || PATHS.star;
  const cls = className ? ` class="ui-icon ${className}"` : ' class="ui-icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const EXPERIMENT_ICONS = {
  salt_crystals: { icon: 'sparkles', bg: '#E3F2FD', color: '#1E6091' },
  towel_mountains: { icon: 'mountain', bg: '#EFEBE2', color: '#6E5239' },
  soda_volcano: { icon: 'flame', bg: '#FDE8E1', color: '#C24124' },
  dough_earth: { icon: 'globe', bg: '#E3F3EE', color: '#134E42' },
  shadow_clock: { icon: 'sun', bg: '#FFF4D8', color: '#C27814' },
  stone_detective: { icon: 'search', bg: '#ECEAE4', color: '#4B4B47' },
  leaf_rubbing: { icon: 'leaf', bg: '#E6F5E8', color: '#2B6E3F' },
  under_rock: { icon: 'eye', bg: '#EDF3E4', color: '#4A6E2B' },
  rainbow_glass: { icon: 'sun', bg: '#FCE8F3', color: '#A33E7A' },
  ocean_light: { icon: 'drop', bg: '#E1F3F8', color: '#19647E' },
  deep_sea_signal: { icon: 'jelly', bg: '#E4EAFD', color: '#2D4B9E' },
  crystal_sparkle: { icon: 'sparkles', bg: '#EFE6FC', color: '#693B9E' },
  ice_bubbles: { icon: 'snowflake', bg: '#E3F6FC', color: '#1B6E8C' },
  iceberg_float: { icon: 'mountain', bg: '#E0F1F7', color: '#1C5F78' },
  orange_boat: { icon: 'drop', bg: '#FFF0DF', color: '#C96818' },
  sponge_pressure: { icon: 'layers', bg: '#E4F1F5', color: '#1A5268' },
};

export const LINK_ICONS = {
  link_deep_sea: { icon: 'drop', bg: '#DFF2F7', color: '#155D75' },
  link_penguin_cam: { icon: 'snowflake', bg: '#E6F2FA', color: '#1D5E8A' },
  link_jelly_cam: { icon: 'jelly', bg: '#E4EAFD', color: '#334E9E' },
  link_nasa_kids: { icon: 'star', bg: '#ECE7FB', color: '#5A3A9C' },
  link_natgeo: { icon: 'globe', bg: '#FFF3D8', color: '#A86E14' },
  link_darwin: { icon: 'fossil', bg: '#F2EAE1', color: '#6E4B2E' },
  link_paleo: { icon: 'layers', bg: '#F5E8DE', color: '#8A4824' },
  link_stars: { icon: 'sparkles', bg: '#E5EBF9', color: '#2A4185' },
};

export const CAMERA_MODE_ICON = {
  time_machine: 'hourglass',
  fossil: 'fossil',
  biolum: 'jelly',
  thermal: 'flame',
  portal: 'layers',
  palette: 'palette',
};
