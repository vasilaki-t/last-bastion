// Procedural VFX textures: a rune circle for ability zones and a soft radial glow for flashes.
import * as THREE from 'three';

function canvas(size: number) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
let rune: THREE.Texture | null = null, glow: THREE.Texture | null = null;
/** White magic circle (tinted by material colour): double ring, star, rune ticks. */
export function runeTexture(): THREE.Texture {
  if (rune) return rune;
  const c = canvas(256), g = c.getContext('2d')!, m = 128;
  g.strokeStyle = '#fff'; g.fillStyle = 'rgba(255,255,255,0.10)';
  g.beginPath(); g.arc(m, m, 124, 0, Math.PI * 2); g.fill();
  g.lineWidth = 6; g.beginPath(); g.arc(m, m, 120, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(m, m, 100, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(m, m, 52, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 6; i++) { const a = (i * 2 * Math.PI * 2) / 6 - Math.PI / 2; const x = m + Math.cos(a) * 98, y = m + Math.sin(a) * 98; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.beginPath();
  for (let i = 0; i <= 6; i++) { const a = (i * 2 * Math.PI * 2) / 6 + Math.PI / 2; const x = m + Math.cos(a) * 98, y = m + Math.sin(a) * 98; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.save(); g.translate(m + Math.cos(a) * 110, m + Math.sin(a) * 110); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(-2, -5, 4, i % 3 ? 6 : 10); g.restore(); }
  rune = new THREE.CanvasTexture(c); rune.colorSpace = THREE.SRGBColorSpace;
  return rune;
}
export function glowTexture(): THREE.Texture {
  if (glow) return glow;
  const c = canvas(128), g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}
