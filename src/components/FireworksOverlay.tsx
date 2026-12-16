import { useEffect, useRef } from 'react';

interface FireworksOverlayProps {
  activeSeq: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
}

const COLORS = ['#fde047', '#f472b6', '#fb7185', '#38bdf8', '#4ade80', '#fb923c'];

export default function FireworksOverlay({ activeSeq }: FireworksOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (activeSeq === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Particle[] = [];
    const spawnBurst = (cx: number, cy: number) => {
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const speed = 2.5 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 1,
          size: 2.5 + Math.random() * 2.5,
        });
      }
    };

    spawnBurst(canvas.width * 0.25, canvas.height * 0.3);
    spawnBurst(canvas.width * 0.75, canvas.height * 0.28);
    const t1 = window.setTimeout(() => spawnBurst(canvas.width * 0.5, canvas.height * 0.22), 320);
    const t2 = window.setTimeout(() => spawnBurst(canvas.width * 0.35, canvas.height * 0.4), 680);
    const t3 = window.setTimeout(() => spawnBurst(canvas.width * 0.68, canvas.height * 0.38), 980);

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 0.08;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.013;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (particles.length > 0) {
        raf = requestAnimationFrame(render);
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [activeSeq]);

  if (activeSeq === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
}
