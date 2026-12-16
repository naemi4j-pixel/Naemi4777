import * as THREE from 'three';

function finalizeTexture(canvas: HTMLCanvasElement, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c88d5c';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const plankW = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * plankW;
    const toneOffset = (i % 3) * 10 - 10;
    ctx.fillStyle = `rgb(${202 + toneOffset}, ${146 + toneOffset}, ${98 + toneOffset})`;
    ctx.fillRect(x, 0, plankW - 2, 512);

    // Subtle wood grain lines
    ctx.strokeStyle = 'rgba(118, 72, 38, 0.2)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 14; g++) {
      const gx = x + 6 + (g * (plankW - 14)) / 14;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= 512; y += 32) {
        ctx.lineTo(gx + Math.sin(y * 0.03 + i + g) * 2.5, y);
      }
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(98, 58, 30, 0.32)';
    ctx.fillRect(x + plankW - 2, 0, 2, 512);

    // Horizontal joint
    const jointY = ((i * 197) % 380) + 60;
    ctx.fillRect(x, jointY, plankW, 2);
  }

  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createWallpaperTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm cozy rose-apricot gradient (much less white!)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#f4bccb');
  grad.addColorStop(1, '#f3cab8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Warm vertical stripes
  ctx.fillStyle = 'rgba(218, 126, 154, 0.16)';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 24, 512);
  }

  // Cute scattered blossom & leaf motifs
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = col * 128 + (row % 2 === 0 ? 40 : 96);
      const cy = row * 128 + 64;
      ctx.fillStyle = 'rgba(225, 108, 148, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(245, 192, 66, 0.38)';
      ctx.beginPath();
      ctx.arc(cx + 22, cy - 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, anisotropy, 2, 1);
}

export function createRugTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e785a4';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  const rings = [
    { r: 248, color: '#de6a90' },
    { r: 218, color: '#f7c96b' },
    { r: 184, color: '#8fd1ab' },
    { r: 146, color: '#f3a683' },
    { r: 108, color: '#cfaae3' },
    { r: 64, color: '#ea7aa0' },
  ];

  rings.forEach((ring) => {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Woven stitch texture
  ctx.strokeStyle = 'rgba(122, 56, 78, 0.2)';
  ctx.lineWidth = 2;
  for (let r = 24; r < 245; r += 16) {
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Sunny banana emblem in center
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 28, 12, -0.35, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, anisotropy);
}

export function createBlanketTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8789e';
  ctx.fillRect(0, 0, 512, 512);

  // Warm apricot-peach gingham squares
  ctx.fillStyle = 'rgba(253, 214, 150, 0.32)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 26);
  }
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 26, 512);
  }

  // Little yellow bananas & sunny stars pattern
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const px = col * 128 + 64;
      const py = row * 128 + 64;
      if ((row + col) % 2 === 0) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(px, py, 14, 0.3, Math.PI - 0.3);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', px, py);
      }
    }
  }

  return finalizeTexture(canvas, anisotropy, 2, 2);
}

export function createKoalaPosterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Warm apricot-peach poster paper (not white!)
  ctx.fillStyle = '#fce0c8';
  ctx.fillRect(0, 0, 512, 680);

  // Decorative border
  ctx.strokeStyle = '#d9487b';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 640);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 444, 612);

  // Header text
  ctx.fillStyle = '#5c1f35';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('KOALA IST DER', 256, 108);
  ctx.fillStyle = '#be185d';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('BESTE BESITZER', 256, 162);

  // Cute illustrated Koala badge
  ctx.fillStyle = '#f8b4ca';
  ctx.beginPath();
  ctx.arc(256, 345, 138, 0, Math.PI * 2);
  ctx.fill();

  // Koala head
  ctx.fillStyle = '#7b8391';
  ctx.beginPath();
  ctx.arc(178, 305, 34, 0, Math.PI * 2);
  ctx.arc(334, 305, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fce7d6';
  ctx.beginPath();
  ctx.arc(178, 305, 19, 0, Math.PI * 2);
  ctx.arc(334, 305, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8b93a1';
  ctx.beginPath();
  ctx.arc(256, 345, 76, 0, Math.PI * 2);
  ctx.fill();

  // Koala nose & eyes
  ctx.fillStyle = '#1f1f24';
  ctx.beginPath();
  ctx.ellipse(256, 355, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(224, 332, 7, 0, Math.PI * 2);
  ctx.arc(288, 332, 7, 0, Math.PI * 2);
  ctx.fill();

  // Little rosy cheeks
  ctx.fillStyle = '#f4729e';
  ctx.beginPath();
  ctx.arc(210, 355, 11, 0, Math.PI * 2);
  ctx.arc(302, 355, 11, 0, Math.PI * 2);
  ctx.fill();

  // Stars (no hearts!)
  ctx.fillStyle = '#d97706';
  ctx.font = '38px sans-serif';
  ctx.fillText('★   ★   ★', 256, 535);

  // Subtle lock clue without "für immer"
  ctx.fillStyle = '#6d2842';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Seit dem 16.10.!', 256, 595);

  return finalizeTexture(canvas, anisotropy);
}

export function createTreePosterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Soft mint-sage background (less white!)
  ctx.fillStyle = '#d9f0d4';
  ctx.fillRect(0, 0, 512, 680);

  ctx.strokeStyle = '#3d8251';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 640);
  ctx.strokeStyle = '#d9a426';
  ctx.lineWidth = 5;
  ctx.strokeRect(34, 34, 444, 612);

  // Title
  ctx.fillStyle = '#1f4729';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('AUSZEICHNUNG', 256, 102);

  ctx.fillStyle = '#2d633b';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('für am höchsten auf', 256, 146);
  ctx.fillText('Bäume zu klettern', 256, 180);

  // Tall jungle tree illustration
  ctx.fillStyle = '#7c4c2f';
  ctx.fillRect(238, 280, 36, 180);

  const leaves = [
    [256, 250, 74],
    [195, 290, 56],
    [318, 290, 56],
    [256, 205, 58],
  ];
  ctx.fillStyle = '#479c56';
  leaves.forEach(([lx, ly, lr]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Gold ribbon medal
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(365, 455, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(365, 455, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#854d0e';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('1.', 365, 465);

  // Awarded to Monita + Year 2026 clue!
  ctx.fillStyle = '#1f4729';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Verliehen an Monita', 256, 545);
  ctx.fillStyle = '#a16207';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Jahr: 2026 · Rekord-Äffchen', 256, 595);

  return finalizeTexture(canvas, anisotropy);
}

export function createWindowSkyTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#58b4f2');
  grad.addColorStop(0.65, '#9ed8fa');
  grad.addColorStop(1, '#fde68a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft clouds
  ctx.fillStyle = 'rgba(255, 251, 240, 0.85)';
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 32 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy - 10 * s, 36 * s, 0, Math.PI * 2);
    ctx.arc(cx + 60 * s, cy, 28 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(80, 150, 0.9);
  drawCloud(340, 220, 0.8);

  // Distant green hills & treetops
  ctx.fillStyle = '#5fb066';
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.quadraticCurveTo(140, 395, 280, 440);
  ctx.quadraticCurveTo(400, 385, 512, 430);
  ctx.lineTo(512, 512);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, anisotropy);
}

export function createLaptopScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#fbcfe8');
  grad.addColorStop(1, '#fde68a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#fff3e6';
  ctx.fillRect(36, 36, 440, 248);
  ctx.strokeStyle = '#db2777';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 440, 248);

  ctx.fillStyle = '#831843';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Monitas Schul-Laptop', 256, 110);

  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Offene Hausaufgabe', 256, 165);
  ctx.fillStyle = '#57534e';
  ctx.font = '18px sans-serif';
  ctx.fillText('Anklicken zum Öffnen', 256, 210);

  return finalizeTexture(canvas, anisotropy);
}

export function createBathTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbe7df';
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const alt = ((x / step + y / step) % 2) === 0;
      ctx.fillStyle = alt ? '#b9dfd5' : '#d5ece5';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createKitchenFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm clay grout base
  ctx.fillStyle = '#9c6b4f';
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  const flecks = ['#c86d51', '#739e82', '#e6b85c', '#d88c9a'];
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const alt = ((x / step + y / step) % 2) === 0;
      ctx.fillStyle = alt ? '#edd2b5' : '#dfb08c';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);

      // Soft inner border
      ctx.strokeStyle = alt ? '#e0bf9c' : '#cf9a74';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 12, y + 12, step - 24, step - 24);

      // Subtle terrazzo stone flecks
      for (let i = 0; i < 14; i++) {
        const fx = x + 18 + ((i * 37 + x * 3 + y) % (step - 36));
        const fy = y + 18 + ((i * 53 + y * 5 + x) % (step - 36));
        ctx.fillStyle = flecks[(i + (x + y) / step) % flecks.length];
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createHallRunnerTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e06c93';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);

  // Cute banana prints along runner
  for (let i = 0; i < 6; i++) {
    const px = 64 + i * 76;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(px, 128, 18, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy);
}

export function createLivingRugTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89b7b';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#e88ba8';
  ctx.fillRect(24, 24, 464, 464);
  ctx.fillStyle = '#f6d482';
  ctx.fillRect(58, 58, 396, 396);
  ctx.fillStyle = '#97cfaf';
  ctx.fillRect(96, 96, 320, 320);

  // Banana center motif
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.ellipse(256, 256, 52, 22, -0.3, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(canvas, anisotropy);
}

export function createBananaTowelTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f4729e';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, 14, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy);
}

export function createCardboardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c79563';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#b47f4d';
  ctx.fillRect(0, 120, 256, 16);
  ctx.strokeStyle = '#8d5b32';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#5c3818';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BANANEN', 128, 92);
  ctx.fillText('KARTON', 128, 175);
  return finalizeTexture(canvas, anisotropy);
}

export function createHallwayArtTexture(anisotropy: number, variant: 1 | 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = variant === 1 ? '#f9d7e3' : '#d8f0dc';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = variant === 1 ? '#db2777' : '#2f7a4d';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 292);

  if (variant === 1) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(128, 145, 58, 0.25, Math.PI - 0.25);
    ctx.lineWidth = 24;
    ctx.strokeStyle = '#facc15';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.fillStyle = '#831843';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MONITAS FLUR', 128, 245);
  } else {
    ctx.fillStyle = '#6f432b';
    ctx.beginPath();
    ctx.arc(128, 140, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4c7a4';
    ctx.beginPath();
    ctx.ellipse(128, 152, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f4729';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HALLO FREUNDE!', 128, 245);
  }
  return finalizeTexture(canvas, anisotropy);
}
