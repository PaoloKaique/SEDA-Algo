import { describe, expect, it } from 'vitest';
import { codigoMST } from '../motores/codigo/mst';
import { grafosEjemploMST } from '../motores/ejemplos';
import { calcularLayout, prepararPasos, RADIO_NODO } from '../motores/layout';
import {
  agregarAristaGrafo, agregarVerticeGrafo, ejecutarKruskal,
  ejecutarPrim, generarGrafoAleatorioMST, reiniciarGrafo,
} from '../motores/mst';
import type { Grafo } from '../motores/tipos';

function verificarArbolExpansion(grafo: Grafo, aristasEsperadas: number) {
  const aceptadas = grafo.aristas.filter(a => a.estado === 'aceptada');
  expect(aceptadas).toHaveLength(aristasEsperadas);

  const padre = new Map<number, number>(grafo.vertices.map(v => [v.id, v.id]));
  const encontrar = (x: number): number => {
    let actual = x;
    while (padre.get(actual) !== actual) actual = padre.get(actual)!;
    return actual;
  };

  for (const arista of aceptadas) {
    const ru = encontrar(arista.origen);
    const rv = encontrar(arista.destino);
    expect(ru).not.toBe(rv);
    padre.set(rv, ru);
  }

  const raices = new Set(grafo.vertices.map(v => encontrar(v.id)));
  expect(raices.size).toBe(grafo.vertices.length > 0 ? 1 : 0);
  return aceptadas.reduce((suma, a) => suma + a.peso, 0);
}

describe('Árbol de Expansión Mínima (Prim y Kruskal)', () => {
  it.each([
    ['red-basica', 19],
    ['diamante', 21],
    ['anillo-denso', 16],
  ] as const)('calcula el mismo MST óptimo (%s → %i) con Prim y Kruskal', (idEjemplo, costoEsperado) => {
    const ejemplo = grafosEjemploMST.find(g => g.id === idEjemplo)!;
    expect(ejemplo).toBeDefined();
    const n = ejemplo.grafo.vertices.length;

    const resKruskal = ejecutarKruskal(ejemplo.grafo);
    expect(resKruskal.costoTotal).toBe(costoEsperado);
    expect(verificarArbolExpansion(resKruskal.grafoFinal, n - 1)).toBe(costoEsperado);

    for (const vertice of ejemplo.grafo.vertices) {
      const resPrim = ejecutarPrim(ejemplo.grafo, vertice.id);
      expect(resPrim.costoTotal).toBe(costoEsperado);
      expect(verificarArbolExpansion(resPrim.grafoFinal, n - 1)).toBe(costoEsperado);
    }
  });

  it('mantiene el Min-Heap ordenado, acumula costo y descarta aristas hacia vértices ya visitados en Prim', () => {
    const grafo = grafosEjemploMST[0].grafo;
    const res = ejecutarPrim(grafo, grafo.vertices[0].id);

    let costoPrevio = 0;
    for (const paso of res.pasos) {
      const aux = paso.auxiliarMST!;
      expect(aux.algoritmo).toBe('prim');
      expect(aux.costoTotal).toBeGreaterThanOrEqual(costoPrevio);
      costoPrevio = aux.costoTotal;

      const cola = aux.colaPrioridad ?? [];
      for (let i = 1; i < cola.length; i += 1) {
        expect(cola[i].peso).toBeGreaterThanOrEqual(cola[i - 1].peso);
      }

      expect(paso.lineaCodigo).toBeGreaterThanOrEqual(1);
      expect(paso.lineaCodigo).toBeLessThanOrEqual(codigoMST.prim.length);
      expect(codigoMST.prim[paso.lineaCodigo - 1].trim().length).toBeGreaterThan(0);
      expect(paso.mensaje.trim().length).toBeGreaterThan(0);
    }

    const pasoDescarte = res.pasos.find(p => p.tipo === 'descartar')!;
    expect(pasoDescarte).toBeDefined();
    expect(pasoDescarte.resaltados.aristaEnfoque).toBeDefined();
    const aristaDescartada = pasoDescarte.arbol.aristas.find(a => a.id === pasoDescarte.resaltados.aristaEnfoque);
    expect(aristaDescartada?.estado).toBe('descartada');
    expect(res.pasos.at(-1)?.arbol.aristas.some(a => a.estado === 'activa')).toBe(false);
  });

  it('ordena aristas, fusiona conjuntos DSU y marca ciclos en rojo antes de continuar en Kruskal', () => {
    const grafo = grafosEjemploMST[0].grafo;
    const res = ejecutarKruskal(grafo);

    const pasoOrdenar = res.pasos.find(p => p.tipo === 'ordenar')!;
    const ordenadas = pasoOrdenar.auxiliarMST!.aristasOrdenadas!;
    for (let i = 1; i < ordenadas.length; i += 1) {
      expect(ordenadas[i].peso).toBeGreaterThanOrEqual(ordenadas[i - 1].peso);
    }

    expect(res.pasos[0].auxiliarMST!.conjuntos).toHaveLength(grafo.vertices.length);
    expect(res.pasos.at(-1)!.auxiliarMST!.conjuntos).toHaveLength(1);

    const pasoDescarte = res.pasos.find(p => p.tipo === 'descartar')!;
    expect(pasoDescarte).toBeDefined();
    expect(pasoDescarte.resaltados.aristaEnfoque).toBeDefined();
    const aristaRojaGrafo = pasoDescarte.arbol.aristas.find(a => a.id === pasoDescarte.resaltados.aristaEnfoque);
    const aristaRojaLista = pasoDescarte.auxiliarMST!.aristasOrdenadas!.find(
      a => a.idArista === pasoDescarte.resaltados.aristaEnfoque,
    );
    expect(aristaRojaGrafo?.estado).toBe('descartada');
    expect(aristaRojaLista?.estado).toBe('descartada');

    for (const paso of res.pasos) {
      expect(paso.lineaCodigo).toBeGreaterThanOrEqual(1);
      expect(paso.lineaCodigo).toBeLessThanOrEqual(codigoMST.kruskal.length);
      expect(codigoMST.kruskal[paso.lineaCodigo - 1].trim().length).toBeGreaterThan(0);
      expect(paso.mensaje.trim().length).toBeGreaterThan(0);
    }
  });

  it('maneja grafos de un vértice y grafos disconexos sin errores ni ciclos infinitos', () => {
    const unVertice: Grafo = {
      vertices: [{ id: 1, etiqueta: 'A', x: 0, y: 0 }],
      aristas: [],
    };
    expect(ejecutarPrim(unVertice).costoTotal).toBe(0);
    expect(ejecutarKruskal(unVertice).costoTotal).toBe(0);

    const disconexo: Grafo = {
      vertices: [
        { id: 1, etiqueta: 'A', x: -100, y: 0 },
        { id: 2, etiqueta: 'B', x: -50, y: 0 },
        { id: 3, etiqueta: 'C', x: 50, y: 0 },
        { id: 4, etiqueta: 'D', x: 100, y: 0 },
      ],
      aristas: [
        { id: '1-2', origen: 1, destino: 2, peso: 3, estado: 'normal' },
        { id: '3-4', origen: 3, destino: 4, peso: 5, estado: 'normal' },
      ],
    };

    const primDisconexo = ejecutarPrim(disconexo, 1);
    expect(primDisconexo.aristasAceptadas).toBe(1);
    expect(primDisconexo.costoTotal).toBe(3);

    const kruskalDisconexo = ejecutarKruskal(disconexo);
    expect(kruskalDisconexo.aristasAceptadas).toBe(2);
    expect(kruskalDisconexo.costoTotal).toBe(8);
    expect(kruskalDisconexo.pasos.at(-1)?.auxiliarMST?.conjuntos).toHaveLength(2);
  });

  it('genera grafos aleatorios conexos con costo coincidente y valida edición manual de nodos y aristas', () => {
    for (let i = 0; i < 10; i += 1) {
      const aleatorio = generarGrafoAleatorioMST();
      expect(aleatorio.vertices.length).toBeGreaterThanOrEqual(5);
      expect(aleatorio.vertices.length).toBeLessThanOrEqual(7);
      const prim = ejecutarPrim(aleatorio);
      const kruskal = ejecutarKruskal(aleatorio);
      expect(prim.aristasAceptadas).toBe(aleatorio.vertices.length - 1);
      expect(kruskal.aristasAceptadas).toBe(aleatorio.vertices.length - 1);
      expect(prim.costoTotal).toBe(kruskal.costoTotal);
    }

    const base = grafosEjemploMST[2].grafo;
    const conVertice = agregarVerticeGrafo(base);
    expect(conVertice.error).toBeUndefined();
    expect(conVertice.grafo.vertices).toHaveLength(base.vertices.length + 1);
    expect(conVertice.grafo.vertices.at(-1)?.etiqueta).toBe('F');

    const autoBucle = agregarAristaGrafo(conVertice.grafo, 1, 1, 5);
    expect(autoBucle.error).toBeDefined();

    const duplicada = agregarAristaGrafo(conVertice.grafo, 1, 2, 5);
    expect(duplicada.error).toBeDefined();

    const pesoInvalido = agregarAristaGrafo(conVertice.grafo, 1, 6, 0);
    expect(pesoInvalido.error).toBeDefined();

    const valida = agregarAristaGrafo(conVertice.grafo, 1, 6, 11);
    expect(valida.error).toBeUndefined();
    expect(valida.grafo.aristas).toHaveLength(base.aristas.length + 1);

    const ejecutado = ejecutarKruskal(valida.grafo).grafoFinal;
    expect(reiniciarGrafo(ejecutado).aristas.every(a => a.estado === 'normal')).toBe(true);
  });

  it('calcula layout de grafos y preserva auxiliarMST en prepararPasos', () => {
    const grafo = grafosEjemploMST[1].grafo;
    const layout = calcularLayout(grafo);
    expect(layout.limites).not.toBeNull();
    for (const v of grafo.vertices) {
      expect(layout.posiciones[v.id]).toEqual({ x: v.x, y: v.y });
      expect(v.x - RADIO_NODO).toBeGreaterThanOrEqual(layout.limites!.izquierda);
      expect(v.x + RADIO_NODO).toBeLessThanOrEqual(layout.limites!.derecha);
      expect(v.y - RADIO_NODO).toBeGreaterThanOrEqual(layout.limites!.arriba);
      expect(v.y + RADIO_NODO).toBeLessThanOrEqual(layout.limites!.abajo);
    }

    const pasosPreparados = prepararPasos(ejecutarPrim(grafo).pasos);
    expect(pasosPreparados[0].auxiliarMST).toBeDefined();
    expect(pasosPreparados[0].auxiliarMST?.algoritmo).toBe('prim');
    expect(pasosPreparados.at(-1)?.auxiliarMST?.costoTotal).toBe(21);
  });
});
