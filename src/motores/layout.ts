import { esGrafo, esNodoB, type Arbol, type ArbolVisual, type Grafo, type Nodo, type NodoB, type Paso } from './tipos';

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface LimitesArbol {
  readonly izquierda: number;
  readonly derecha: number;
  readonly arriba: number;
  readonly abajo: number;
}

interface LayoutArbol {
  readonly posiciones: Readonly<Partial<Record<number, Punto>>>;
  readonly limites: LimitesArbol | null;
}

export interface PasoConLayout<TArbol extends ArbolVisual = Arbol> extends Paso<TArbol>, LayoutArbol {}

export const RADIO_NODO = 22;
const SEPARACION_HORIZONTAL = 34;
const SEPARACION_VERTICAL = 76;

export const ANCHO_CELDA_B = 44;
export const ALTO_NODO_B = 40;
export const SEPARACION_HORIZONTAL_B = 26;
export const SEPARACION_VERTICAL_B = 92;

export function anchoNodoB(claves: number): number {
  return Math.max(1, claves) * ANCHO_CELDA_B;
}

export function desplazamientoConectorB(indiceHijo: number, totalClaves: number): number {
  const ancho = anchoNodoB(totalClaves);
  if (indiceHijo === 0) return -ancho / 2 + 8;
  if (indiceHijo >= totalClaves) return ancho / 2 - 8;
  return -ancho / 2 + indiceHijo * ANCHO_CELDA_B;
}

const vacio: LayoutArbol = Object.freeze({
  posiciones: Object.freeze({}),
  limites: null,
});

const layouts = new WeakMap<Nodo | NodoB | Grafo, LayoutArbol>();

function calcularLayoutGrafo(grafo: Grafo): LayoutArbol {
  if (grafo.vertices.length === 0) return vacio;
  const posiciones: Partial<Record<number, Punto>> = Object.create(null);
  let izquierda = Infinity;
  let derecha = -Infinity;
  let arriba = Infinity;
  let abajo = -Infinity;

  for (const v of grafo.vertices) {
    posiciones[v.id] = Object.freeze({ x: v.x, y: v.y });
    izquierda = Math.min(izquierda, v.x - RADIO_NODO);
    derecha = Math.max(derecha, v.x + RADIO_NODO);
    arriba = Math.min(arriba, v.y - RADIO_NODO);
    abajo = Math.max(abajo, v.y + RADIO_NODO);
  }

  const layout = Object.freeze({
    posiciones: Object.freeze(posiciones),
    limites: Object.freeze({ izquierda, derecha, arriba, abajo }),
  });
  layouts.set(grafo, layout);
  return layout;
}

function calcularLayoutB(arbol: NodoB): LayoutArbol {
  const anchos = new Map<NodoB, number>();

  function medir(nodo: NodoB): number {
    const anchoPropio = anchoNodoB(nodo.claves.length);
    if (nodo.hijos.length === 0) {
      anchos.set(nodo, anchoPropio);
      return anchoPropio;
    }
    let anchoHijos = SEPARACION_HORIZONTAL_B * (nodo.hijos.length - 1);
    for (const hijo of nodo.hijos) anchoHijos += medir(hijo);
    const total = Math.max(anchoPropio, anchoHijos);
    anchos.set(nodo, total);
    return total;
  }

  medir(arbol);

  const posiciones: Partial<Record<number, Punto>> = Object.create(null);
  let izquierda = Infinity;
  let derecha = -Infinity;
  let arriba = Infinity;
  let abajo = -Infinity;

  function posicionar(nodo: NodoB, centroX: number, profundidad: number) {
    const x = Math.round(10 * centroX) / 10;
    const y = profundidad * SEPARACION_VERTICAL_B;
    const mitad = anchoNodoB(nodo.claves.length) / 2;
    posiciones[nodo.id] = Object.freeze({ x, y });

    izquierda = Math.min(izquierda, x - mitad);
    derecha = Math.max(derecha, x + mitad);
    arriba = Math.min(arriba, y - ALTO_NODO_B / 2 - 18);
    abajo = Math.max(abajo, y + ALTO_NODO_B / 2);

    if (nodo.hijos.length === 0) return;

    let anchoHijos = SEPARACION_HORIZONTAL_B * (nodo.hijos.length - 1);
    for (const hijo of nodo.hijos) anchoHijos += anchos.get(hijo)!;

    let cursor = centroX - anchoHijos / 2;
    for (const hijo of nodo.hijos) {
      const anchoHijo = anchos.get(hijo)!;
      posicionar(hijo, cursor + anchoHijo / 2, profundidad + 1);
      cursor += anchoHijo + SEPARACION_HORIZONTAL_B;
    }
  }

  posicionar(arbol, 0, 0);

  const layout = Object.freeze({
    posiciones: Object.freeze(posiciones),
    limites: Object.freeze({ izquierda, derecha, arriba, abajo }),
  });
  layouts.set(arbol, layout);
  return layout;
}

function calcularLayoutBinario(arbol: Nodo): LayoutArbol {
  // Dos nodos de la misma fila tienen a su ancestro común entre ellos en inorden.
  // Con columnas de 34 px su distancia es de al menos 68 px, mayor que el diámetro.
  const pila: { nodo: Nodo; profundidad: number }[] = [];
  const orden: { id: number; columna: number; profundidad: number }[] = [];
  let actual: Arbol = arbol;
  let profundidad = 0;
  let profundidadMaxima = 0;
  let columnaRaiz = 0;

  while (actual || pila.length > 0) {
    while (actual) {
      pila.push({ nodo: actual, profundidad });
      actual = actual.izq;
      profundidad += 1;
    }
    const marco = pila.pop()!;
    const columna = orden.length;
    orden.push({ id: marco.nodo.id, columna, profundidad: marco.profundidad });
    if (marco.nodo === arbol) columnaRaiz = columna;
    profundidadMaxima = Math.max(profundidadMaxima, marco.profundidad);
    actual = marco.nodo.der;
    profundidad = marco.profundidad + 1;
  }

  // Mantener la raíz en el origen evita desplazarla al insertar un nodo.
  const posiciones: Partial<Record<number, Punto>> = Object.create(null);
  for (const punto of orden) {
    posiciones[punto.id] = Object.freeze({
      x: (punto.columna - columnaRaiz) * SEPARACION_HORIZONTAL,
      y: punto.profundidad * SEPARACION_VERTICAL,
    });
  }

  const layout = Object.freeze({
    posiciones: Object.freeze(posiciones),
    limites: Object.freeze({
      izquierda: -columnaRaiz * SEPARACION_HORIZONTAL - RADIO_NODO,
      derecha: (orden.length - 1 - columnaRaiz) * SEPARACION_HORIZONTAL + RADIO_NODO,
      arriba: -RADIO_NODO,
      abajo: profundidadMaxima * SEPARACION_VERTICAL + RADIO_NODO,
    }),
  });
  layouts.set(arbol, layout);
  return layout;
}

export function calcularLayout(arbol: ArbolVisual): LayoutArbol {
  if (!arbol) return vacio;
  const anterior = layouts.get(arbol);
  if (anterior) return anterior;
  if (esGrafo(arbol)) return calcularLayoutGrafo(arbol);
  return esNodoB(arbol) ? calcularLayoutB(arbol) : calcularLayoutBinario(arbol);
}

export function prepararPasos<TArbol extends ArbolVisual>(pasos: readonly Paso<TArbol>[]): readonly PasoConLayout<TArbol>[] {
  return Object.freeze(pasos.map(paso => {
    const { arbol, resaltados, lineaCodigo, mensaje, tipo } = paso;
    return Object.freeze({
      ...calcularLayout(arbol), arbol, resaltados, lineaCodigo, mensaje, tipo,
      get pila() { return paso.pila; },
      get salida() { return paso.salida; },
      get auxiliarMST() { return paso.auxiliarMST; },
    });
  }));
}
