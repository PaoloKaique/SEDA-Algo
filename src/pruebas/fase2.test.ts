import { describe, expect, it } from 'vitest';
import { buscarABB, crearABB, eliminarABB, insertarABB } from '../motores/abb';
import { calcularLayout, prepararPasos, RADIO_NODO, type PasoConLayout } from '../motores/layout';
import type { Arbol } from '../motores/tipos';
import { crearReproductor, duracionPaso, reducirReproductor } from '../reproductor/reproductor';

function construir(valores: number[]) {
  return valores.reduce((estado, valor) => insertarABB(estado, valor).estado, crearABB());
}

function* enOrden(arbol: Arbol, profundidad = 0): Generator<{ id: number; profundidad: number }> {
  if (!arbol) return;
  yield* enOrden(arbol.izq, profundidad + 1);
  yield { id: arbol.id, profundidad };
  yield* enOrden(arbol.der, profundidad + 1);
}

describe('Distribución del árbol', () => {
  it('devuelve posiciones vacías y ningún límite para un árbol vacío', () => {
    expect(calcularLayout(null)).toEqual({ posiciones: {}, limites: null });
  });

  it('distribuye 63 nodos en orden y por profundidad sin solapamientos', () => {
    const valores = [32, ...Array.from({ length: 31 }, (_, i) => i + 1),
      ...Array.from({ length: 31 }, (_, i) => i + 33)];
    const arbol = construir(valores).arbol!;
    const layout = calcularLayout(arbol);
    const orden = [...enOrden(arbol)];
    const puntos = orden.map(({ id }) => layout.posiciones[id]!);
    const limites = layout.limites!;
    expect(puntos).toHaveLength(63);
    expect(layout.posiciones[arbol.id]).toEqual({ x: 0, y: 0 });
    const ultimaColumnaPorFila = new Map<number, number>();
    for (const [i, punto] of puntos.entries()) {
      const profundidad = orden[i].profundidad;
      expect(punto.y === 0).toBe(profundidad === 0);
      expect(punto.y).toBe(profundidad * layout.posiciones[arbol.izq!.id]!.y);
      if (i > 0) expect(punto.x).toBeGreaterThan(puntos[i - 1].x);
      const anterior = ultimaColumnaPorFila.get(punto.y);
      if (anterior !== undefined) expect(punto.x - anterior).toBeGreaterThan(2 * RADIO_NODO);
      ultimaColumnaPorFila.set(punto.y, punto.x);
      expect(punto.x - RADIO_NODO).toBeGreaterThanOrEqual(limites.izquierda);
      expect(punto.x + RADIO_NODO).toBeLessThanOrEqual(limites.derecha);
      expect(punto.y - RADIO_NODO).toBeGreaterThanOrEqual(limites.arriba);
      expect(punto.y + RADIO_NODO).toBeLessThanOrEqual(limites.abajo);
    }
    expect(calcularLayout(construir(valores).arbol)).toEqual(layout);
  });

  it('reutiliza posiciones al comparar y las actualiza al cambiar la forma', () => {
    const estado = construir([20, 10, 30, 25]);
    const buscar = prepararPasos(buscarABB(estado, 25).pasos);
    const eliminar = prepararPasos(eliminarABB(estado, 20).pasos);
    const final = eliminar.at(-1)!;
    expect(buscar[0].posiciones).toBe(eliminar[0].posiciones);
    expect(buscar.every(paso => paso.posiciones === buscar[0].posiciones)).toBe(true);
    expect(final.posiciones).not.toBe(buscar[0].posiciones);
    expect(final.posiciones[estado.arbol!.der!.izq!.id]).toBeUndefined();
    expect(final.posiciones[estado.arbol!.id]).toEqual({ x: 0, y: 0 });
  });
});

describe('Reproductor de pasos', () => {
  it('carga una operación ABB y vuelve al mismo paso al retroceder', () => {
    const estado = construir([20, 10, 30]);
    const pasos = prepararPasos(insertarABB(estado, 5).pasos);
    let r = reducirReproductor(crearReproductor<PasoConLayout>(), { tipo: 'cargar', pasos });
    const inicial = r.pasos[r.indice];
    r = reducirReproductor(r, { tipo: 'anterior' });
    expect(r.indice).toBe(0);
    r = reducirReproductor(r, { tipo: 'siguiente' });
    expect(r.indice).toBe(1);
    r = reducirReproductor(r, { tipo: 'anterior' });
    expect(r.pasos[r.indice]).toBe(inicial);
    r = reducirReproductor(r, { tipo: 'ir', indice: 999 });
    expect(r.pasos[r.indice]).toBe(pasos.at(-1));
    r = reducirReproductor(r, { tipo: 'siguiente' });
    expect(r.indice).toBe(pasos.length - 1);
  });

  it('ignora un pulso anterior a la pausa o a la carga de otra operación', () => {
    const pasos = ['primero', 'segundo', 'tercero'];
    let r = reducirReproductor(crearReproductor<string>(), { tipo: 'cargar', pasos });
    const enCurso = reducirReproductor(r, { tipo: 'reproducir' });
    r = reducirReproductor(enCurso, { tipo: 'pausar' });
    expect(reducirReproductor(r, { tipo: 'pulso', origen: enCurso })).toBe(r);
    r = reducirReproductor(enCurso, { tipo: 'cargar', pasos: ['nuevo', 'final'] });
    const nuevo = reducirReproductor(r, { tipo: 'reproducir' });
    expect(reducirReproductor(nuevo, { tipo: 'pulso', origen: enCurso })).toBe(nuevo);
    expect(nuevo.pasos[nuevo.indice]).toBe('nuevo');
  });

  it('aplica la velocidad actual, se detiene al final y puede volver a empezar', () => {
    let r = reducirReproductor(crearReproductor<number>(), { tipo: 'cargar', pasos: [1, 2, 3] });
    const anterior = reducirReproductor(r, { tipo: 'reproducir' });
    r = reducirReproductor(anterior, { tipo: 'velocidad', velocidad: 2 });
    expect(duracionPaso(r.velocidad)).toBe(duracionPaso(1) / 2);
    expect(reducirReproductor(r, { tipo: 'pulso', origen: anterior })).toBe(r);
    r = reducirReproductor(r, { tipo: 'pulso', origen: r });
    expect(r.indice).toBe(1);
    expect(r.reproduciendo).toBe(true);
    r = reducirReproductor(r, { tipo: 'pulso', origen: r });
    expect(r.indice).toBe(2);
    expect(r.reproduciendo).toBe(false);
    r = reducirReproductor(r, { tipo: 'alternar' });
    expect(r.indice).toBe(0);
    expect(r.reproduciendo).toBe(true);
    expect(reducirReproductor(r, { tipo: 'siguiente' }).reproduciendo).toBe(false);
  });

  it('permite inspeccionar un único paso y manejar una lista vacía sin iniciar el reloj', () => {
    const vacio = crearReproductor<number>();
    expect(reducirReproductor(vacio, { tipo: 'siguiente' }).indice).toBe(-1);
    expect(reducirReproductor(vacio, { tipo: 'reproducir' })).toBe(vacio);
    const unico = reducirReproductor(vacio, { tipo: 'cargar', pasos: [1] });
    expect(unico.indice).toBe(0);
    expect(reducirReproductor(unico, { tipo: 'reproducir' })).toBe(unico);
    const reinicio = reducirReproductor(unico, { tipo: 'cargar', pasos: [] });
    expect(reinicio.indice).toBe(-1);
    expect(reinicio.pasos).toHaveLength(0);
  });
});
