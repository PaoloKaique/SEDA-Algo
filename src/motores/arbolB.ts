import { codigoArbolB } from './codigo/arbolB';
import { valoresEjemploArbolB } from './ejemplos';
import type { ArbolB, NodoB, OrdenArbolB, PasoB, Resaltados, TipoPaso, Visita } from './tipos';

export interface EstadoArbolB {
  readonly arbol: ArbolB;
  readonly orden: OrdenArbolB;
  readonly siguienteId: number;
}

export interface ResultadoArbolB {
  readonly estado: EstadoArbolB;
  readonly pasos: readonly PasoB[];
}

const pilaVacia = Object.freeze([]);

function crearNodoB(id: number, claves: readonly number[], hijos: readonly NodoB[]): NodoB {
  const altura = hijos.length === 0 ? 1 : hijos[0].altura + 1;
  return Object.freeze({
    id,
    claves: Object.freeze([...claves]),
    hijos: Object.freeze([...hijos]),
    altura,
  });
}

function agregarVisita(anterior: Visita | null, id: number): Visita {
  return Object.freeze({ id, anterior });
}

function insertarEnArreglo<T>(lista: readonly T[], indice: number, elemento: T): readonly T[] {
  return [...lista.slice(0, indice), elemento, ...lista.slice(indice)];
}

function reemplazarHijo(nodo: NodoB, indice: number, hijo: NodoB): NodoB {
  const hijos = [...nodo.hijos];
  hijos[indice] = hijo;
  return crearNodoB(nodo.id, nodo.claves, hijos);
}

function reemplazarHijoPorDos(hijos: readonly NodoB[], indice: number, izq: NodoB, der: NodoB): readonly NodoB[] {
  return [...hijos.slice(0, indice), izq, der, ...hijos.slice(indice + 1)];
}

function describirRama(claves: readonly number[], indice: number): string {
  if (indice === 0) return `claves menores que ${claves[0]}`;
  if (indice === claves.length) return `claves mayores que ${claves[indice - 1]}`;
  return `claves entre ${claves[indice - 1]} y ${claves[indice]}`;
}

export function crearArbolB(orden: OrdenArbolB = 3, siguienteId = 1): EstadoArbolB {
  return Object.freeze({ arbol: null, orden, siguienteId });
}

export function buscarArbolB(estado: EstadoArbolB, valor: number): ResultadoArbolB {
  const pasos: PasoB[] = [];
  const registrar = (tipo: TipoPaso, lineaCodigo: number, mensaje: string, resaltados: Resaltados = {}) => {
    pasos.push(Object.freeze({
      arbol: estado.arbol,
      tipo,
      lineaCodigo,
      mensaje,
      pila: pilaVacia,
      resaltados: Object.freeze(resaltados),
    }));
  };

  if (estado.arbol === null) {
    registrar('ausente', 12, `El árbol está vacío; ${valor} no se encuentra.`);
    return Object.freeze({ estado, pasos: Object.freeze(pasos) });
  }

  let actual: NodoB = estado.arbol;
  let visitados: Visita | null = null;

  while (true) {
    let i = 0;
    while (i < actual.claves.length) {
      const clave = actual.claves[i];
      if (valor > clave) {
        registrar('comparar', 5,
          `Comparamos ${valor} con ${clave}: como ${valor} > ${clave}, avanzamos a la siguiente clave.`,
          { activo: actual.id, claveActiva: [actual.id, i], visitados });
        i += 1;
      } else if (valor === clave) {
        registrar('encontrar', 8,
          `¡Encontrado! La clave ${valor} está en la posición ${i + 1} del nodo [${actual.claves.join(', ')}].`,
          { encontrado: actual.id, claveActiva: [actual.id, i], visitados });
        return Object.freeze({ estado, pasos: Object.freeze(pasos) });
      } else {
        registrar('comparar', 7,
          actual.hijos.length > 0
            ? `Comparamos ${valor} con ${clave}: como ${valor} < ${clave}, debemos seguir por el hijo izquierdo de ${clave}.`
            : `Comparamos ${valor} con ${clave}: como ${valor} < ${clave}, detenemos la búsqueda en esta hoja.`,
          { activo: actual.id, claveActiva: [actual.id, i], visitados });
        break;
      }
    }

    if (actual.hijos.length === 0) {
      registrar('ausente', 10,
        `El nodo hoja [${actual.claves.join(', ')}] no contiene ${valor}. El valor no está en el árbol.`,
        { visitados: agregarVisita(visitados, actual.id) });
      return Object.freeze({ estado, pasos: Object.freeze(pasos) });
    }

    visitados = agregarVisita(visitados, actual.id);
    const hijo = actual.hijos[i];
    registrar('descender', 11,
      `Descendemos al subárbol hijo #${i + 1} (${describirRama(actual.claves, i)}).`,
      { activo: hijo.id, aristaActiva: [actual.id, hijo.id], visitados });
    actual = hijo;
  }
}

export function insertarArbolB(estado: EstadoArbolB, valor: number): ResultadoArbolB {
  const pasos: PasoB[] = [];
  const { orden } = estado;
  let siguienteId = estado.siguienteId;

  const registrar = (arbol: ArbolB, tipo: TipoPaso, lineaCodigo: number, mensaje: string, resaltados: Resaltados = {}) => {
    pasos.push(Object.freeze({
      arbol,
      tipo,
      lineaCodigo,
      mensaje,
      pila: pilaVacia,
      resaltados: Object.freeze(resaltados),
    }));
  };

  if (estado.arbol === null) {
    registrar(null, 'comparar', 2, 'El Árbol B está vacío; crearemos el primer nodo raíz.');
    const raiz = crearNodoB(siguienteId++, [valor], []);
    registrar(raiz, 'insertar', 3, `Creamos la raíz con la clave ${valor}.`,
      { activo: raiz.id, claveActiva: [raiz.id, 0] });
    registrar(raiz, 'fin', 7,
      `Inserción de ${valor} completada. El Árbol B de orden m = ${orden} queda balanceado.`);
    return Object.freeze({
      estado: Object.freeze({ arbol: raiz, orden, siguienteId }),
      pasos: Object.freeze(pasos),
    });
  }

  function insertarEnNodo(
    nodo: NodoB,
    envolver: (rama: NodoB) => NodoB,
    visitados: Visita | null,
  ): { readonly nodo: NodoB; readonly insertado: boolean } {
    let i = 0;
    while (i < nodo.claves.length) {
      const clave = nodo.claves[i];
      if (valor > clave) {
        registrar(envolver(nodo), 'comparar', 11,
          `Comparamos ${valor} con ${clave}: como ${valor} > ${clave}, continuamos hacia la derecha.`,
          { activo: nodo.id, claveActiva: [nodo.id, i], visitados });
        i += 1;
      } else if (valor === clave) {
        registrar(envolver(nodo), 'duplicado', 14,
          `El valor ${valor} ya existe en el Árbol B. No se permiten claves duplicadas.`,
          { activo: nodo.id, claveActiva: [nodo.id, i], visitados });
        return { nodo, insertado: false };
      } else {
        registrar(envolver(nodo), 'comparar', 11,
          nodo.hijos.length > 0
            ? `Comparamos ${valor} con ${clave}: como ${valor} < ${clave}, ubicamos la rama hija #${i + 1}.`
            : `Comparamos ${valor} con ${clave}: como ${valor} < ${clave}, ${valor} se insertará antes de ${clave}.`,
          { activo: nodo.id, claveActiva: [nodo.id, i], visitados });
        break;
      }
    }

    if (nodo.hijos.length === 0) {
      const nuevasClaves = insertarEnArreglo(nodo.claves, i, valor);
      const actualizado = crearNodoB(nodo.id, nuevasClaves, []);
      registrar(envolver(actualizado), 'insertar', 16,
        `Insertamos ${valor} en la hoja ordenada [${actualizado.claves.join(', ')}].`,
        { activo: actualizado.id, claveActiva: [actualizado.id, i], visitados });
      return { nodo: actualizado, insertado: true };
    }

    const visitadosHijo = agregarVisita(visitados, nodo.id);
    const objetivo = nodo.hijos[i];
    registrar(envolver(nodo), 'descender', 18,
      `Descendemos al subárbol hijo #${i + 1} (${describirRama(nodo.claves, i)}).`,
      { activo: objetivo.id, aristaActiva: [nodo.id, objetivo.id], visitados: visitadosHijo });

    const resultadoHijo = insertarEnNodo(
      objetivo,
      rama => envolver(reemplazarHijo(nodo, i, rama)),
      visitadosHijo,
    );
    if (!resultadoHijo.insertado) return { nodo, insertado: false };

    const hijoActualizado = resultadoHijo.nodo;
    const conHijo = reemplazarHijo(nodo, i, hijoActualizado);

    if (hijoActualizado.claves.length === orden) {
      const medio = Math.floor(hijoActualizado.claves.length / 2);
      const mediana = hijoActualizado.claves[medio];
      const clavesIzq = hijoActualizado.claves.slice(0, medio);
      const clavesDer = hijoActualizado.claves.slice(medio + 1);

      registrar(envolver(conHijo), 'desbordar', 27,
        `¡Desbordamiento! El nodo [${hijoActualizado.claves.join(', ')}] alcanzó ${orden} claves (máximo ${orden - 1} para orden m = ${orden}). La clave mediana ${mediana} subirá al padre [${nodo.claves.join(', ')}] antes de dividir el bloque en [${clavesIzq.join(', ')}] y [${clavesDer.join(', ')}].`,
        {
          desbalanceado: hijoActualizado.id,
          claveMediana: [hijoActualizado.id, medio],
          clavePromovida: mediana,
          visitados,
        });

      const izq = crearNodoB(hijoActualizado.id, clavesIzq, hijoActualizado.hijos.slice(0, medio + 1));
      const der = crearNodoB(siguienteId++, clavesDer, hijoActualizado.hijos.slice(medio + 1));
      const padreActualizado = crearNodoB(
        nodo.id,
        insertarEnArreglo(nodo.claves, i, mediana),
        reemplazarHijoPorDos(nodo.hijos, i, izq, der),
      );

      registrar(envolver(padreActualizado), 'dividir', 31,
        `Dividimos el nodo lleno en [${clavesIzq.join(', ')}] y [${clavesDer.join(', ')}], promoviendo la clave mediana ${mediana} al padre.`,
        {
          pivote: padreActualizado.id,
          claveActiva: [padreActualizado.id, i],
          clavePromovida: mediana,
          visitados,
        });
      return { nodo: padreActualizado, insertado: true };
    }

    return { nodo: conHijo, insertado: true };
  }

  const resultado = insertarEnNodo(estado.arbol, rama => rama, null);
  if (!resultado.insertado) {
    return Object.freeze({ estado, pasos: Object.freeze(pasos) });
  }

  let raizFinal = resultado.nodo;
  if (raizFinal.claves.length === orden) {
    const medio = Math.floor(raizFinal.claves.length / 2);
    const mediana = raizFinal.claves[medio];
    const clavesIzq = raizFinal.claves.slice(0, medio);
    const clavesDer = raizFinal.claves.slice(medio + 1);

    registrar(raizFinal, 'desbordar', 35,
      `¡Desbordamiento en la raíz! El nodo [${raizFinal.claves.join(', ')}] alcanzó ${orden} claves (máximo ${orden - 1} para orden m = ${orden}). La clave mediana ${mediana} subirá como nueva raíz antes de dividir el bloque en [${clavesIzq.join(', ')}] y [${clavesDer.join(', ')}].`,
      {
        desbalanceado: raizFinal.id,
        claveMediana: [raizFinal.id, medio],
        clavePromovida: mediana,
      });

    const izq = crearNodoB(raizFinal.id, clavesIzq, raizFinal.hijos.slice(0, medio + 1));
    const der = crearNodoB(siguienteId++, clavesDer, raizFinal.hijos.slice(medio + 1));
    const nuevaRaiz = crearNodoB(siguienteId++, [mediana], [izq, der]);

    registrar(nuevaRaiz, 'dividir', 38,
      `Dividimos la raíz en [${clavesIzq.join(', ')}] y [${clavesDer.join(', ')}]. La clave mediana ${mediana} forma la nueva raíz y el árbol crece un nivel.`,
      {
        pivote: nuevaRaiz.id,
        claveActiva: [nuevaRaiz.id, 0],
        clavePromovida: mediana,
      });
    raizFinal = nuevaRaiz;
  }

  registrar(raizFinal, 'fin', 7,
    `Inserción de ${valor} completada. Todas las hojas están al mismo nivel y el Árbol B de orden m = ${orden} queda balanceado.`);

  return Object.freeze({
    estado: Object.freeze({ arbol: raizFinal, orden, siguienteId }),
    pasos: Object.freeze(pasos),
  });
}

export function cargarEjemploArbolB(orden: OrdenArbolB, siguienteId = 1): EstadoArbolB {
  return valoresEjemploArbolB.reduce((estado, valor) => insertarArbolB(estado, valor).estado,
    crearArbolB(orden, siguienteId));
}

export const moduloArbolB = Object.freeze({
  id: 'arbolB' as const,
  nombre: 'Árbol B',
  codigo: codigoArbolB,
  crear: crearArbolB,
  insertar: insertarArbolB,
  buscar: buscarArbolB,
  ejemplo: cargarEjemploArbolB,
});
