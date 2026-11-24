import { crearABB, insertarABB, type ResultadoABB } from './abb';
import type { Grafo, Paso } from './tipos';

const ejemplo = [40, 20, 60, 10, 30, 50, 70];
export const valoresOrdenados = Object.freeze([10, 20, 30, 40, 50, 60, 70]);
export const valoresEjemploArbolB = Object.freeze([10, 20, 5, 6, 12, 30, 7, 17, 25, 40]);

export interface EjemploGrafoMST {
  readonly id: string;
  readonly nombre: string;
  readonly grafo: Grafo;
}

function crearEjemploGrafo(
  id: string,
  nombre: string,
  vertices: readonly { id: number; etiqueta: string; x: number; y: number }[],
  aristas: readonly [origen: number, destino: number, peso: number][],
): EjemploGrafoMST {
  return Object.freeze({
    id,
    nombre,
    grafo: Object.freeze({
      vertices: Object.freeze(vertices.map(v => Object.freeze({ ...v }))),
      aristas: Object.freeze(aristas.map(([origen, destino, peso]) => Object.freeze({
        id: `${Math.min(origen, destino)}-${Math.max(origen, destino)}`,
        origen,
        destino,
        peso,
        estado: 'normal' as const,
      }))),
    }),
  });
}

export const grafosEjemploMST: readonly EjemploGrafoMST[] = Object.freeze([
  crearEjemploGrafo(
    'red-basica',
    'Red básica',
    [
      { id: 1, etiqueta: 'A', x: -220, y: 0 },
      { id: 2, etiqueta: 'B', x: -80, y: -115 },
      { id: 3, etiqueta: 'C', x: -80, y: 115 },
      { id: 4, etiqueta: 'D', x: 80, y: -115 },
      { id: 5, etiqueta: 'E', x: 80, y: 115 },
      { id: 6, etiqueta: 'F', x: 220, y: 0 },
    ],
    [
      [1, 2, 4], [1, 3, 2], [2, 3, 3],
      [2, 4, 7], [3, 4, 1], [3, 5, 6],
      [4, 5, 5], [4, 6, 9], [5, 6, 8],
    ],
  ),
  crearEjemploGrafo(
    'diamante',
    'Diamante',
    [
      { id: 1, etiqueta: 'A', x: -240, y: 0 },
      { id: 2, etiqueta: 'B', x: -100, y: -135 },
      { id: 3, etiqueta: 'C', x: -100, y: 135 },
      { id: 4, etiqueta: 'D', x: 0, y: 0 },
      { id: 5, etiqueta: 'E', x: 100, y: -135 },
      { id: 6, etiqueta: 'F', x: 100, y: 135 },
      { id: 7, etiqueta: 'G', x: 240, y: 0 },
    ],
    [
      [1, 2, 8], [1, 3, 7], [1, 4, 10],
      [2, 4, 4], [2, 5, 9], [3, 4, 3],
      [3, 6, 6], [4, 5, 2], [4, 6, 5],
      [5, 7, 4], [6, 7, 1],
    ],
  ),
  crearEjemploGrafo(
    'anillo-denso',
    'Anillo denso',
    [
      { id: 1, etiqueta: 'A', x: 0, y: -145 },
      { id: 2, etiqueta: 'B', x: 150, y: -35 },
      { id: 3, etiqueta: 'C', x: 95, y: 130 },
      { id: 4, etiqueta: 'D', x: -95, y: 130 },
      { id: 5, etiqueta: 'E', x: -150, y: -35 },
    ],
    [
      [1, 2, 2], [2, 3, 3], [3, 4, 7],
      [4, 5, 6], [5, 1, 5], [1, 3, 4],
      [2, 5, 8], [1, 4, 9],
    ],
  ),
]);

export function cargarEjemplo(siguienteId: number) {
  return ejemplo.reduce((estado, valor) => insertarABB(estado, valor).estado,
    { ...crearABB(), siguienteId });
}

export const codigoOrdenados = Object.freeze([
  'def datos_ordenados(valores):',
  '    raiz = None',
  '    for valor in valores:',
  '        raiz = insertar(raiz, valor)',
  '    return raiz',
]);

export function simularOrdenados(siguienteId: number): ResultadoABB {
  let estado = { ...crearABB(), siguienteId };
  const pasos: Paso[] = [];
  const registrar = (tipo: Paso['tipo'], lineaCodigo: number, mensaje: string, activo?: number) => {
    pasos.push(Object.freeze({
      arbol: estado.arbol, tipo, lineaCodigo, mensaje,
      resaltados: Object.freeze({ activo }), pila: Object.freeze([]),
    }));
  };

  registrar('inicio', 2, 'Partimos de un árbol vacío. Insertaremos siete valores de menor a mayor.');
  for (const valor of valoresOrdenados) {
    const resultado = insertarABB(estado, valor);
    estado = resultado.estado;
    registrar('insertar', 4, `Insertamos ${valor}. ${estado.arbol?.altura === 1
      ? 'Es el primer nodo.' : 'Es mayor que todos los anteriores, así que queda al extremo derecho.'}`,
      resultado.pasos.at(-1)?.resaltados.activo);
  }
  registrar('fin', 5,
    `Con ${valoresOrdenados.length} nodos, la altura también es ${estado.arbol?.altura}. El árbol se parece a una lista: una búsqueda puede visitar todos sus nodos, O(n). Un AVL usa rotaciones para mantener baja la altura.`);
  return Object.freeze({ estado, pasos: Object.freeze(pasos) });
}
