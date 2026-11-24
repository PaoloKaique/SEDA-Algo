import type { LimitesArbol, Punto } from '../motores/layout';

export interface Tamano { readonly ancho: number; readonly alto: number }
export interface Camara extends Punto { readonly escala: number }

export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 2;

export function limitar(valor: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, valor));
}

export function centroArbol(limites: LimitesArbol | null): Punto {
  return limites ? { x: (limites.izquierda + limites.derecha) / 2, y: (limites.arriba + limites.abajo) / 2 }
    : { x: 0, y: 0 };
}

export function encuadrar(tamano: Tamano, limites: LimitesArbol | null): Camara {
  const ancho = limites ? Math.max(430, limites.derecha - limites.izquierda + 120) : 430;
  const alto = limites ? Math.max(310, limites.abajo - limites.arriba + 114) : 310;
  return { ...centroArbol(limites), escala: Math.min(tamano.ancho / ancho, tamano.alto / alto) };
}

export function limitarCamara(camara: Camara, tamano: Tamano, centro: Punto, ancla = centro): Camara {
  const x = Math.max(0, tamano.ancho / 2 - 12) / camara.escala;
  const y = Math.max(0, tamano.alto / 2 - 12) / camara.escala;
  function limitarEje(valor: number, a: number, b: number, margen: number) {
    const minimo = Math.max(a, b) - margen;
    const maximo = Math.min(a, b) + margen;
    return minimo <= maximo ? limitar(valor, minimo, maximo) : limitar(valor, b - margen, b + margen);
  }
  return {
    escala: camara.escala,
    x: limitarEje(camara.x, centro.x, ancla.x, x),
    y: limitarEje(camara.y, centro.y, ancla.y, y),
  };
}

export function acercar(camara: Camara, tamano: Tamano, ancla: Punto, escala: number): Camara {
  return {
    escala,
    x: camara.x + (ancla.x - tamano.ancho / 2) * (1 / camara.escala - 1 / escala),
    y: camara.y + (ancla.y - tamano.alto / 2) * (1 / camara.escala - 1 / escala),
  };
}

export function transformacionCamara(camara: Camara, tamano: Tamano): string {
  const x = tamano.ancho / 2 - camara.x * camara.escala;
  const y = tamano.alto / 2 - camara.y * camara.escala;
  return `translate3d(${x}px, ${y}px, 0) scale(${camara.escala})`;
}
