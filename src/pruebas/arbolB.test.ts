import { describe, expect, it } from 'vitest';
import { buscarArbolB, cargarEjemploArbolB, crearArbolB, insertarArbolB } from '../motores/arbolB';
import { codigoArbolB } from '../motores/codigo/arbolB';
import { valoresEjemploArbolB } from '../motores/ejemplos';
import {
  ALTO_NODO_B, anchoNodoB, calcularLayout, desplazamientoConectorB, prepararPasos, SEPARACION_HORIZONTAL_B,
} from '../motores/layout';
import type { ArbolB, NodoB, OrdenArbolB } from '../motores/tipos';

function construir(orden: OrdenArbolB, valores: readonly number[]) {
  return valores.reduce((estado, valor) => insertarArbolB(estado, valor).estado, crearArbolB(orden));
}

function verificarArbolB(arbol: ArbolB, orden: OrdenArbolB): number[] {
  if (!arbol) return [];
  const minClavesNoRaiz = Math.ceil(orden / 2) - 1;
  const profundidadesHojas = new Set<number>();

  function recorrer(nodo: NodoB, esRaiz: boolean, profundidad: number, min: number, max: number): number[] {
    expect(nodo.claves.length).toBeGreaterThanOrEqual(esRaiz ? 1 : minClavesNoRaiz);
    expect(nodo.claves.length).toBeLessThanOrEqual(orden - 1);

    for (let i = 0; i < nodo.claves.length; i += 1) {
      expect(nodo.claves[i]).toBeGreaterThan(min);
      expect(nodo.claves[i]).toBeLessThan(max);
      if (i > 0) expect(nodo.claves[i]).toBeGreaterThan(nodo.claves[i - 1]);
    }

    if (nodo.hijos.length === 0) {
      expect(nodo.altura).toBe(1);
      profundidadesHojas.add(profundidad);
      return [...nodo.claves];
    }

    expect(nodo.hijos.length).toBe(nodo.claves.length + 1);
    const resultado: number[] = [];
    let alturaEsperada = 0;
    for (let i = 0; i < nodo.hijos.length; i += 1) {
      const hijo = nodo.hijos[i];
      const limiteInf = i === 0 ? min : nodo.claves[i - 1];
      const limiteSup = i === nodo.claves.length ? max : nodo.claves[i];
      resultado.push(...recorrer(hijo, false, profundidad + 1, limiteInf, limiteSup));
      alturaEsperada = Math.max(alturaEsperada, hijo.altura + 1);
      if (i < nodo.claves.length) resultado.push(nodo.claves[i]);
    }
    expect(nodo.altura).toBe(alturaEsperada);
    return resultado;
  }

  const claves = recorrer(arbol, true, 0, -Infinity, Infinity);
  expect(profundidadesHojas.size).toBe(1);
  return claves;
}

describe('Árbol B (Multicamino)', () => {
  it.each([3, 4, 5] as const)(
    'mantiene todas las invariantes para orden m = %i con secuencias ascendentes, descendentes, mixtas y negativas',
    orden => {
      const ascendentes = Array.from({ length: 28 }, (_, i) => (i + 1) * 3);
      const descendentes = Array.from({ length: 28 }, (_, i) => (28 - i) * 5);
      const mixtas = [0, -40, 25, -12, 88, 17, -99, 54, 3, -1, 41, 62, 19, -25, 73, 11, 29, -5];

      for (const secuencia of [ascendentes, descendentes, mixtas]) {
        const estado = construir(orden, secuencia);
        const esperadas = [...secuencia].sort((a, b) => a - b);
        expect(verificarArbolB(estado.arbol, orden)).toEqual(esperadas);
      }
    },
  );

  it.each([3, 4, 5] as const)(
    'emite paso intermedio de desbordamiento antes del split al dividir la raíz (orden m = %i)',
    orden => {
      const previas = Array.from({ length: orden - 1 }, (_, i) => (i + 1) * 10);
      const estado = construir(orden, previas);
      const detonante = orden * 10;
      const { estado: siguiente, pasos } = insertarArbolB(estado, detonante);

      const indiceDesbordar = pasos.findIndex(p => p.tipo === 'desbordar');
      const indiceDividir = pasos.findIndex(p => p.tipo === 'dividir');
      expect(indiceDesbordar).toBeGreaterThan(-1);
      expect(indiceDividir).toBeGreaterThan(indiceDesbordar);

      const pasoDesbordar = pasos[indiceDesbordar];
      expect(pasoDesbordar.arbol?.claves).toHaveLength(orden);
      expect(pasoDesbordar.resaltados.desbalanceado).toBe(pasoDesbordar.arbol?.id);
      const medioEsperado = Math.floor(orden / 2);
      const medianaEsperada = [...previas, detonante][medioEsperado];
      expect(pasoDesbordar.resaltados.claveMediana).toEqual([pasoDesbordar.arbol!.id, medioEsperado]);
      expect(pasoDesbordar.resaltados.clavePromovida).toBe(medianaEsperada);
      expect(pasoDesbordar.mensaje).toContain(String(medianaEsperada));

      const pasoDividir = pasos[indiceDividir];
      expect(pasoDividir.arbol?.claves).toEqual([medianaEsperada]);
      expect(pasoDividir.arbol?.hijos).toHaveLength(2);
      expect(pasoDividir.arbol?.hijos[0].id).toBe(pasoDesbordar.arbol?.id);
      expect(pasoDividir.arbol?.hijos[1].id).not.toBe(pasoDesbordar.arbol?.id);
      expect(pasoDividir.arbol?.id).not.toBe(pasoDesbordar.arbol?.id);
      expect(pasos.at(-1)?.arbol).toBe(siguiente.arbol);
      expect(verificarArbolB(siguiente.arbol, orden)).toEqual([...previas, detonante]);
    },
  );

  it('divide hijos y propaga divisiones en cascada con pasos desbordar → dividir por cada nivel', () => {
    const valores = [10, 20, 30, 40, 50, 60, 70];
    const previo = construir(3, valores.slice(0, -1));
    const { estado, pasos } = insertarArbolB(previo, 70);

    const eventosSplit = pasos.filter(p => p.tipo === 'desbordar' || p.tipo === 'dividir');
    expect(eventosSplit.map(p => p.tipo)).toEqual(['desbordar', 'dividir', 'desbordar', 'dividir']);
    expect(eventosSplit[0].resaltados.clavePromovida).toBe(60);
    expect(eventosSplit[2].resaltados.clavePromovida).toBe(40);
    expect(estado.arbol?.altura).toBe(3);
    expect(verificarArbolB(estado.arbol, 3)).toEqual(valores);
  });

  it('encuentra claves existentes, detecta ausencias y maneja árbol vacío', () => {
    const vacio = crearArbolB(3);
    const resVacio = buscarArbolB(vacio, 15);
    expect(resVacio.pasos).toHaveLength(1);
    expect(resVacio.pasos[0].tipo).toBe('ausente');

    const estado = construir(4, [10, 20, 30, 40, 50, 60, 70, 5, 15, 25]);
    const encontradoRaiz = buscarArbolB(estado, 30);
    expect(encontradoRaiz.pasos.at(-1)?.tipo).toBe('encontrar');
    expect(encontradoRaiz.pasos.at(-1)?.resaltados.encontrado).toBe(estado.arbol?.id);
    expect(encontradoRaiz.pasos.at(-1)?.resaltados.claveActiva).toBeDefined();
    expect(encontradoRaiz.pasos.every(p => p.lineaCodigo >= 1 && p.lineaCodigo <= codigoArbolB.buscar.length)).toBe(true);

    const encontradoHoja = buscarArbolB(estado, 25);
    expect(encontradoHoja.pasos.at(-1)?.tipo).toBe('encontrar');
    expect(encontradoHoja.pasos.some(p => p.tipo === 'descender')).toBe(true);

    const ausente = buscarArbolB(estado, 22);
    expect(ausente.pasos.at(-1)?.tipo).toBe('ausente');
    expect(ausente.pasos.every(p => p.mensaje.length > 0)).toBe(true);
  });

  it('rechaza duplicados en hoja y en nodo interno sin modificar el árbol', () => {
    const estado = construir(3, [10, 20, 30, 40, 50]);
    const dupInterno = insertarArbolB(estado, 20);
    expect(dupInterno.estado).toBe(estado);
    expect(dupInterno.pasos.at(-1)?.tipo).toBe('duplicado');

    const dupHoja = insertarArbolB(estado, 50);
    expect(dupHoja.estado).toBe(estado);
    expect(dupHoja.pasos.at(-1)?.tipo).toBe('duplicado');
  });

  it('emite líneas de código Python y mensajes válidos en cada paso de inserción', () => {
    let estado = crearArbolB(3);
    for (const valor of [30, 10, 50, 20, 40, 60, 70, 25]) {
      const res = insertarArbolB(estado, valor);
      estado = res.estado;
      for (const paso of res.pasos) {
        expect(paso.lineaCodigo).toBeGreaterThanOrEqual(1);
        expect(paso.lineaCodigo).toBeLessThanOrEqual(codigoArbolB.insertar.length);
        expect(codigoArbolB.insertar[paso.lineaCodigo - 1].trim().length).toBeGreaterThan(0);
        expect(paso.mensaje.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it.each([3, 4, 5] as const)('carga el ejemplo de Árbol B para orden m = %i', orden => {
    const ejemplo = cargarEjemploArbolB(orden, 1);
    expect(ejemplo.orden).toBe(orden);
    expect(verificarArbolB(ejemplo.arbol, orden)).toEqual([...valoresEjemploArbolB].sort((a, b) => a - b));
  });

  it('calcula layout multicamino sin solapamientos incluso durante el desbordamiento', () => {
    const estado = construir(3, [10, 20, 30, 40, 50, 60]);
    const pasos = prepararPasos(insertarArbolB(estado, 70).pasos);
    const pasoDesbordar = pasos.find(p => p.tipo === 'desbordar')!;
    const raiz = pasoDesbordar.arbol!;

    expect(pasoDesbordar.posiciones[raiz.id]).toEqual({ x: 0, y: 0 });
    expect(pasoDesbordar.limites).not.toBeNull();

    const porNivel = new Map<number, { x: number; ancho: number }[]>();
    function recolectar(nodo: NodoB) {
      const punto = pasoDesbordar.posiciones[nodo.id]!;
      const ancho = anchoNodoB(nodo.claves.length);
      expect(punto.x - ancho / 2).toBeGreaterThanOrEqual(pasoDesbordar.limites!.izquierda);
      expect(punto.x + ancho / 2).toBeLessThanOrEqual(pasoDesbordar.limites!.derecha);
      expect(punto.y - ALTO_NODO_B / 2).toBeGreaterThanOrEqual(pasoDesbordar.limites!.arriba);
      expect(punto.y + ALTO_NODO_B / 2).toBeLessThanOrEqual(pasoDesbordar.limites!.abajo);
      const fila = porNivel.get(punto.y) ?? [];
      fila.push({ x: punto.x, ancho });
      porNivel.set(punto.y, fila);
      for (const hijo of nodo.hijos) recolectar(hijo);
    }
    recolectar(raiz);

    for (const fila of porNivel.values()) {
      fila.sort((a, b) => a.x - b.x);
      for (let i = 1; i < fila.length; i += 1) {
        const bordeAnterior = fila[i - 1].x + fila[i - 1].ancho / 2;
        const bordeActual = fila[i].x - fila[i].ancho / 2;
        expect(bordeActual - bordeAnterior).toBeGreaterThanOrEqual(SEPARACION_HORIZONTAL_B - 0.2);
      }
    }

    expect(desplazamientoConectorB(0, 2)).toBe(-anchoNodoB(2) / 2 + 8);
    expect(desplazamientoConectorB(1, 2)).toBe(0);
    expect(desplazamientoConectorB(2, 2)).toBe(anchoNodoB(2) / 2 - 8);
  });

  it('mantiene invariantes en secuencia aleatoria para los tres órdenes', () => {
    for (const orden of [3, 4, 5] as const) {
      let semilla = 1337 + orden;
      const azar = () => {
        semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
        return (semilla >>> 8) % 250 - 100;
      };
      let estado = crearArbolB(orden);
      const conjunto = new Set<number>();
      for (let i = 0; i < 80; i += 1) {
        const valor = azar();
        estado = insertarArbolB(estado, valor).estado;
        conjunto.add(valor);
      }
      expect(verificarArbolB(estado.arbol, orden)).toEqual([...conjunto].sort((a, b) => a - b));
    }
  });
});
