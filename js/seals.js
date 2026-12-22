/**
 * Объёмные 3D-стилизованные векторные медали в духе Apple Fitness Awards
 * и Canvas-печати для диплома А4 «Юный исследователь».
 */

function badgeGlyph(icon, color) {
  switch (icon) {
    case 'hourglass':
      return `<path d="M34 27h32M34 73h32M37 27c0 14 13 18 13 23s-13 9-13 23M63 27c0 14-13 18-13 23s13 9 13 23" fill="none" stroke="${color}" stroke-width="4.4" stroke-linecap="round"/><polygon points="41,69 59,69 50,55" fill="${color}"/>`;
    case 'dino':
      return `<path d="M38 64c4-11 10-16 19-16 6 0 10 4 10 9 0 6-6 11-16 11H38Z" fill="${color}"/><path d="M34 45l10 8M44 33l5 14M58 31l-2 15" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`;
    case 'jelly':
      return `<path d="M31 48c0-11 8.5-19 19-19s19 8 19 19H31Z" fill="${color}"/><path d="M37 51c-2 8 2 13 0 21M45 51c2 9-2 13 1 22M55 51c-2 9 2 13-1 22M63 51c2 8-2 13 0 21" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round"/>`;
    case 'flame':
      return `<path d="M50 24c4 9 15 15 15 28 0 9-7 17-15 17s-15-8-15-17c0-7 4-12 7-16 0 4 3 6 5 6 1-6 0-12 3-18Z" fill="${color}"/>`;
    case 'portal':
      return `<ellipse cx="50" cy="50" rx="22" ry="22" fill="none" stroke="${color}" stroke-width="4.2"/><ellipse cx="50" cy="50" rx="14" ry="14" fill="none" stroke="${color}" stroke-width="3.6" stroke-dasharray="5 4"/><circle cx="50" cy="50" r="6.5" fill="${color}"/>`;
    case 'palette':
      return `<path d="M50 26c-14 0-24 10-24 23 0 11 9 20 19 20 3 0 5-2 5-5s-2-4-2-7c0-3 2-5 6-5h8c7 0 12-4 12-10 0-9-11-16-24-16Z" fill="${color}"/><circle cx="38" cy="43" r="3" fill="#2c1d28"/><circle cx="46" cy="35" r="3" fill="#2c1d28"/><circle cx="58" cy="36" r="3" fill="#2c1d28"/>`;
    case 'wave':
      return `<polyline points="22,50 32,50 38,32 45,67 52,25 59,64 65,44 70,50 78,50" fill="none" stroke="${color}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'ear':
      return `<path d="M40 43c0-9 7-15 15-15 9 0 15 6 15 14 0 11-9 13-11 22-2 7-10 9-14 4" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/><path d="M47 46c0-5 4-8 8-8 5 0 8 4 8 8" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round"/><path d="M29 44a14 14 0 0 0 0 18M23 39a21 21 0 0 0 0 28" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`;
    case 'compass':
      return `<circle cx="50" cy="50" r="22" fill="none" stroke="${color}" stroke-width="3.8"/><polygon points="50,24 56,50 50,45 44,50" fill="${color}"/><polygon points="50,76 56,50 50,55 44,50" fill="${color}" opacity=".62"/>`;
    case 'flask':
      return `<path d="M44 26h12v14l14 25c2 3.5-.5 7-4 7H34c-3.5 0-6-3.5-4-7l14-25V26Z" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/><path d="M36 58h28l4 8c1 2-.5 4-2.5 4h-31c-2 0-3.5-2-2.5-4l4-8Z" fill="${color}" opacity=".9"/>`;
    case 'mic':
      return `<rect x="41" y="26" width="18" height="28" rx="9" fill="${color}"/><path d="M33 47c0 10 8 17 17 17s17-7 17-17M50 64v10M40 74h20" fill="none" stroke="${color}" stroke-width="4.4" stroke-linecap="round"/>`;
    case 'book':
      return `<path d="M26 32c8-3 16-2 24 3 8-5 16-6 24-3v34c-8-3-16-2-24 3-8-5-16-6-24-3V32Z" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/><line x1="50" y1="35" x2="50" y2="69" stroke="${color}" stroke-width="3.2"/>`;
    case 'camera':
      return `<rect x="26" y="36" width="48" height="32" rx="7" fill="none" stroke="${color}" stroke-width="4.2"/><path d="M39 36l4-7h14l4 7" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="52" r="9" fill="${color}"/>`;
    case 'leaf':
      return `<path d="M50 72V44M50 68C32 62 28 40 48 26c20 14 16 36-2 42Z" fill="${color}"/><path d="M50 37v28M50 48l-7-5M50 53l7-5" stroke="#18382c" stroke-width="2.4" stroke-linecap="round" opacity=".42"/>`;
    case 'crown':
      return `<path d="M26 65l4-28 14 13 6-20 6 20 14-13 4 28H26Z" fill="${color}"/><rect x="26" y="68" width="48" height="6" rx="3" fill="${color}"/>`;
    case 'medal':
    case 'star':
    default:
      return `<polygon points="50,24 57,41 75,42 61,54 65,71 50,62 35,71 39,54 25,42 43,41" fill="${color}"/>`;
  }
}

export function renderBadgeSvg(icon, color = '#134E42', accent = '#FFE39B') {
  const uid = Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="rim-${uid}" x1="12%" y1="8%" x2="88%" y2="92%">
        <stop offset="0%" stop-color="#FFF5D6"/>
        <stop offset="32%" stop-color="#E7BA68"/>
        <stop offset="68%" stop-color="#B07A2E"/>
        <stop offset="100%" stop-color="#F6D58E"/>
      </linearGradient>
      <radialGradient id="face-${uid}" cx="32%" cy="22%" r="78%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>
        <stop offset="48%" stop-color="${color}" stop-opacity="1"/>
        <stop offset="100%" stop-color="#0A0F0E" stop-opacity="0.52"/>
      </radialGradient>
      <linearGradient id="gloss-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <filter id="sh-${uid}" x="-20%" y="-20%" width="140%" height="145%">
        <feDropShadow dx="0" dy="3.5" stdDeviation="3.2" flood-color="#0E1F1B" flood-opacity="0.28"/>
      </filter>
    </defs>
    <g filter="url(#sh-${uid})">
      <!-- Металлический скошенный ободок -->
      <circle cx="50" cy="50" r="44" fill="url(#rim-${uid})"/>
      <circle cx="50" cy="50" r="39.5" fill="rgba(0,0,0,0.22)"/>
      <!-- Эмалевое ядро -->
      <circle cx="50" cy="50" r="38" fill="${color}"/>
      <circle cx="50" cy="50" r="38" fill="url(#face-${uid})"/>
      <!-- Тонкое внутреннее кольцо -->
      <circle cx="50" cy="50" r="33.5" fill="none" stroke="${accent}" stroke-width="1.4" opacity="0.55"/>
      <!-- Барельеф иконки (лёгкая тень + основная гравюра) -->
      <g transform="translate(0, 1.4)" opacity="0.28">${badgeGlyph(icon, '#000000')}</g>
      <g>${badgeGlyph(icon, accent)}</g>
      <!-- Стеклянный блик сверху -->
      <ellipse cx="50" cy="28" rx="26" ry="12" fill="url(#gloss-${uid})"/>
    </g>
  </svg>`;
}

export function drawSealCanvas(ctx, icon, color, accent, cx, cy, radius, rotation = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const sc = radius / 46;
  ctx.scale(sc, sc);

  ctx.beginPath();
  ctx.arc(0, 3, 44, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 18, 12, 0.24)';
  ctx.fill();

  const rim = ctx.createLinearGradient(-36, -36, 36, 36);
  rim.addColorStop(0, '#FFF5D6');
  rim.addColorStop(0.45, '#E4B55F');
  rim.addColorStop(1, '#9E6A26');
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = rim;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  const gloss = ctx.createRadialGradient(-12, -16, 4, 0, 0, 38);
  gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
  gloss.addColorStop(0.6, 'rgba(255,255,255,0)');
  gloss.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = gloss;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 33, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (icon === 'compass') {
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(6, 0); ctx.lineTo(0, -4); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(6, 0); ctx.lineTo(0, 4); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (icon === 'dino') {
    // След лапы динозавра: подушечка + 3 пальца
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.quadraticCurveTo(-8, 1, 0, 0);
    ctx.quadraticCurveTo(10, -1, 14, 7);
    ctx.quadraticCurveTo(15, 16, 4, 18);
    ctx.lineTo(-10, 18);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-6, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -17); ctx.lineTo(0, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -15); ctx.lineTo(6, -1); ctx.stroke();
  } else if (icon === 'hourglass') {
    ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(15, -20); ctx.moveTo(-15, 20); ctx.lineTo(15, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -20); ctx.bezierCurveTo(-12, -7, 12, -4, 12, 20); ctx.moveTo(12, -20); ctx.bezierCurveTo(12, -7, -12, -4, -12, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 17); ctx.lineTo(9, 17); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
  } else if (icon === 'jelly') {
    ctx.beginPath(); ctx.arc(0, -2, 18, Math.PI, 0, false); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3.2;
    [-11, -3.5, 3.5, 11].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.moveTo(tx, 1);
      ctx.quadraticCurveTo(tx + (idx % 2 === 0 ? -4 : 4), 11, tx, 21);
      ctx.stroke();
    });
  } else if (icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.bezierCurveTo(6, -12, 16, -6, 15, 7);
    ctx.bezierCurveTo(14, 16, 7, 21, 0, 21);
    ctx.bezierCurveTo(-7, 21, -14, 16, -15, 7);
    ctx.bezierCurveTo(-16, -1, -11, -7, -7, -11);
    ctx.bezierCurveTo(-7, -6, -3, -4, -2, -5);
    ctx.bezierCurveTo(-2, -12, -3, -17, 0, -22);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'portal') {
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'palette') {
    ctx.beginPath(); ctx.arc(0, 1, 19, Math.PI * 0.65, Math.PI * 2.15, false); ctx.quadraticCurveTo(12, 10, 4, 10); ctx.quadraticCurveTo(1, 14, 2, 18); ctx.quadraticCurveTo(-8, 22, -14, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(-9, -4, 2.8, 0, Math.PI * 2); ctx.arc(-2, -10, 2.8, 0, Math.PI * 2); ctx.arc(8, -8, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
  } else if (icon === 'wave') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, 0); ctx.lineTo(-13, 0); ctx.lineTo(-8, -14); ctx.lineTo(-2, 15); ctx.lineTo(4, -20); ctx.lineTo(10, 12); ctx.lineTo(15, -5); ctx.lineTo(22, 0);
    ctx.stroke();
  } else if (icon === 'ear') {
    ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.arc(2, -2, 13, Math.PI * 1.1, Math.PI * 2.08, false); ctx.quadraticCurveTo(15, 11, 6, 17); ctx.quadraticCurveTo(1, 22, -4, 16); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(2, -1, 6.5, Math.PI * 1.05, Math.PI * 2.05, false); ctx.stroke();
    ctx.beginPath(); ctx.arc(-14, 1, 9, Math.PI * 0.72, Math.PI * 1.28, false); ctx.stroke();
  } else if (icon === 'flask') {
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(6, -20); ctx.lineTo(6, -8); ctx.lineTo(19, 15); ctx.quadraticCurveTo(21, 20, 15, 20); ctx.lineTo(-15, 20); ctx.quadraticCurveTo(-21, 20, -19, 15); ctx.lineTo(-6, -8); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(12, 8); ctx.lineTo(17, 17); ctx.lineTo(-17, 17); ctx.closePath(); ctx.fill();
  } else if (icon === 'mic') {
    ctx.beginPath(); ctx.roundRect(-8, -21, 16, 25, 8); ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(0, -1, 14, 0, Math.PI, false); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(0, 21); ctx.moveTo(-9, 21); ctx.lineTo(9, 21); ctx.stroke();
  } else if (icon === 'book') {
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-20, -14); ctx.quadraticCurveTo(-10, -18, 0, -12); ctx.quadraticCurveTo(10, -18, 20, -14); ctx.lineTo(20, 14); ctx.quadraticCurveTo(10, 10, 0, 16); ctx.quadraticCurveTo(-10, 10, -20, 14); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 16); ctx.stroke();
  } else if (icon === 'camera') {
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.roundRect(-20, -12, 40, 28, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-5, -18); ctx.lineTo(5, -18); ctx.lineTo(9, -12); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 2, 7.5, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(20, -5, 0, 20);
    ctx.quadraticCurveTo(-20, -5, 0, -20);
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 18); ctx.stroke();
  } else if (icon === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-21, 13); ctx.lineTo(-17, -12); ctx.lineTo(-5, 0); ctx.lineTo(0, -18); ctx.lineTo(5, 0); ctx.lineTo(17, -12); ctx.lineTo(21, 13); ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.roundRect(-21, 15, 42, 5.5, 2.5); ctx.fill();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 18 : 8;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
