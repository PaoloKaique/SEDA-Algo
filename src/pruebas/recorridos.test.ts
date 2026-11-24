import { describe, expect, it } from 'vitest';
import { crearABB, insertarABB } from '../motores/abb';
import { cargarEjemplo, simularOrdenados, valoresOrdenados } from '../motores/ejemplos';
import { prepararPasos } from '../motores/layout';
import { codigoRecorridos, recorrer, type Recorrido } from '../motores/recorridos';

const estado = cargarEjemplo(11);
const salidas: [Recorrido, number[]][] = [
  ['preorden', [40, 20, 10, 30, 60, 50, 70]],
  ['inorden', [10, 20, 30, 40, 50, 60, 70]],
  ['postorden', [10, 30, 20, 50, 70, 60, 40]],
  ['niveles', [40, 20, 60, 10, 30, 50, 70]],
];

describe('Recorridos ABB', () => {
  it.each(salidas)('%s emite la secuencia esperada y termina sin llamadas ni nodos pendientes', (modo, esperada) => {
    const pasos = prepararPasos(recorrer(estado.arbol, modo));
    const visitas = pasos.filter(paso => paso.tipo === 'visitar');
    expect(visitas.map(paso => paso.salida?.at(-1))).toEqual(esperada);
    expect(pasos.at(-1)?.salida).toEqual(esperada);
    expect(pasos.at(-1)?.pila).toEqual([]);
    expect(pasos[0].salida).toEqual([]);
    expect(pasos.every(paso => paso.arbol === estado.arbol && codigoRecorridos[modo][paso.lineaCodigo - 1])).toBe(true);
  });

  it('retiene la cima y los antecesores al retroceder a un nodo profundo', () => {
    const pasos = recorrer(estado.arbol, 'inorden');
    const paso = pasos.find(p => p.tipo === 'visitar' && p.salida?.length === 1)!;
    expect(paso.pila.map(marco => marco.valor)).toEqual([10, 20, 40]);
    expect(paso.salida).toEqual([10]);
    expect(Object.isFrozen(paso.pila)).toBe(true);
  });

  it('muestra el orden FIFO mientras encola hijos por niveles', () => {
    const pasos = recorrer(estado.arbol, 'niveles');
    expect(pasos.slice(0, 6).map(p => p.pila.map(m => m.valor))).toEqual([
      [40], [], [], [20], [20, 60], [60],
    ]);
  });

  it('representa un árbol vacío y un árbol con un solo nodo', () => {
    expect(recorrer(null, 'postorden').map(paso => paso.salida)).toEqual([[]]);
    const unico = insertarABB(crearABB(), -1).estado.arbol;
    expect(recorrer(unico, 'niveles').at(-1)?.salida).toEqual([-1]);
  });
});

describe('Datos ordenados', () => {
  it('muestra una rama derecha que crece con cada paso y explica la búsqueda O(n)', () => {
    const { estado: final, pasos } = simularOrdenados(18);
    expect(pasos[0].arbol).toBeNull();
    expect(pasos.filter(paso => paso.tipo === 'insertar').map(paso => paso.arbol?.altura))
      .toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(pasos.at(-1)?.arbol).toBe(final.arbol);
    expect(pasos.at(-1)?.mensaje).toContain('O(n)');
    let nodo = final.arbol;
    for (const valor of valoresOrdenados) {
      expect(nodo?.valor).toBe(valor);
      expect(nodo?.izq).toBeNull();
      nodo = nodo?.der ?? null;
    }
    expect(nodo).toBeNull();
  });
});
