import { describe, expect, it } from 'vitest';
import { acercar, encuadrar, limitarCamara } from '../ui/camara';

describe('Cámara de la pizarra', () => {
  it('encuadra el árbol y mantiene el punto del cursor al acercar', () => {
    const tamano = { ancho: 680, alto: 390 };
    const base = encuadrar(tamano, { izquierda: -90, derecha: 310, arriba: -20, abajo: 360 });
    const ancla = { x: 510, y: 120 };
    const zoom = acercar(base, tamano, ancla, base.escala * 2);
    const mundoX = (c: typeof base) => c.x + (ancla.x - tamano.ancho / 2) / c.escala;
    const mundoY = (c: typeof base) => c.y + (ancla.y - tamano.alto / 2) / c.escala;
    expect(mundoX(zoom)).toBeCloseTo(mundoX(base));
    expect(mundoY(zoom)).toBeCloseTo(mundoY(base));
    expect(zoom.escala).toBe(base.escala * 2);
  });

  it('frena el arrastre antes de que el centro y un nodo real salgan del encuadre', () => {
    const tamano = { ancho: 500, alto: 300 };
    const centro = { x: 0, y: 0 };
    const ancla = { x: 50, y: -25 };
    const camara = limitarCamara({ x: -2000, y: 2000, escala: 2 }, tamano, centro, ancla);
    for (const punto of [centro, ancla]) {
      expect(Math.abs(punto.x - camara.x) * camara.escala).toBeLessThan(tamano.ancho / 2);
      expect(Math.abs(punto.y - camara.y) * camara.escala).toBeLessThan(tamano.alto / 2);
    }
  });
});
