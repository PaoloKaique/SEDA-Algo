import { buscarABB, eliminarABB, insertarABB, type EstadoABB, type ResultadoABB } from './abb';
import { codigoABB } from './codigo/abb';
import { valoresOrdenados } from './ejemplos';
import type { Arbol, Nodo, Paso, Resaltados, TipoPaso } from './tipos';

type OperacionAVL = 'insertar' | 'buscar' | 'eliminar';
type Giro = 'izquierda' | 'derecha';

const codigoBalance = Object.freeze([
  '',
  'def revisar_camino(nodo):',
  '    actualizar_altura(nodo)',
  '    fe = altura(nodo.der) - altura(nodo.izq)',
  '    if fe < -1:',
  '        if factor(nodo.izq) > 0:',
  '            nodo.izq = rotar_izquierda(nodo.izq)',
  '        return rotar_derecha(nodo)',
  '    if fe > 1:',
  '        if factor(nodo.der) < 0:',
  '            nodo.der = rotar_derecha(nodo.der)',
  '        return rotar_izquierda(nodo)',
  '    return nodo',
  '',
  'def rotar_derecha(nodo):',
  '    pivote = nodo.izq',
  '    nodo.izq = pivote.der',
  '    pivote.der = nodo',
  '    actualizar_altura(nodo)',
  '    actualizar_altura(pivote)',
  '    return pivote',
  '',
  'def rotar_izquierda(nodo):',
  '    pivote = nodo.der',
  '    nodo.der = pivote.izq',
  '    pivote.izq = nodo',
  '    actualizar_altura(nodo)',
  '    actualizar_altura(pivote)',
  '    return pivote',
]);

export const codigoAVL: Readonly<Record<OperacionAVL, readonly string[]>> = Object.freeze({
  insertar: Object.freeze([...codigoABB.insertar, ...codigoBalance]),
  buscar: codigoABB.buscar,
  eliminar: Object.freeze([...codigoABB.eliminar, ...codigoBalance]),
});

function actualizar(nodo: Nodo, izq: Arbol, der: Arbol): Nodo {
  if (nodo.izq === izq && nodo.der === der) return nodo;
  const hi = izq?.altura ?? 0;
  const hd = der?.altura ?? 0;
  return Object.freeze({
    ...nodo, izq, der, altura: 1 + Math.max(hi, hd), factorEquilibrio: hd - hi,
  });
}

function girar(raiz: Nodo, direccion: Giro): Nodo {
  if (direccion === 'derecha') {
    const pivote = raiz.izq!;
    return actualizar(pivote, pivote.izq, actualizar(raiz, pivote.der, raiz.der));
  }
  const pivote = raiz.der!;
  return actualizar(pivote, actualizar(raiz, raiz.izq, pivote.izq), pivote.der);
}

function rebalancear(inicial: EstadoABB, base: ResultadoABB, operacion: Exclude<OperacionAVL, 'buscar'>): ResultadoABB {
  if (base.estado === inicial) return base;

  const pasos = [...base.pasos];
  const offset = codigoABB[operacion].length;
  const pila = Object.freeze([]);
  function registrar(arbol: Arbol, tipo: TipoPaso, linea: number, mensaje: string, resaltados: Resaltados = {}) {
    pasos.push(Object.freeze({
      arbol, tipo, lineaCodigo: offset + linea, mensaje, resaltados: Object.freeze(resaltados), pila,
    }));
  }

  function revisar(anterior: Arbol, siguiente: Arbol, envolver: (rama: Arbol) => Arbol): Arbol {
    // Una rama intacta, un nodo nuevo o un hijo promovido ya tienen alturas correctas.
    if (!siguiente || anterior === siguiente || anterior?.id !== siguiente.id) return siguiente;

    const izq = revisar(anterior.izq, siguiente.izq,
      rama => envolver(actualizar(siguiente, rama, siguiente.der)));
    const der = revisar(anterior.der, siguiente.der,
      rama => envolver(actualizar(siguiente, izq, rama)));
    let nodo = actualizar(siguiente, izq, der);
    const fe = nodo.factorEquilibrio;
    const foto = envolver(nodo);
    registrar(foto, 'recalcular', 4,
      `En ${nodo.valor} restamos la altura izquierda a la derecha: ${der?.altura ?? 0} − ${izq?.altura ?? 0} = ${fe}. Este es su factor de equilibrio.`,
      { activo: nodo.id, desbalanceado: Math.abs(fe) > 1 ? nodo.id : undefined });
    if (Math.abs(fe) < 2) return nodo;

    const lado = fe < 0 ? 'izq' : 'der';
    const pesado = nodo[lado]!;
    const doble = fe < 0 ? pesado.factorEquilibrio > 0 : pesado.factorEquilibrio < 0;
    const caso = fe < 0 ? (doble ? 'LR' : 'LL') : (doble ? 'RL' : 'RR');
    const direccion = fe < 0 ? 'derecha' : 'izquierda';
    const lateral = fe < 0 ? 'izquierdo' : 'derecho';
    const primerPivote = doble ? (fe < 0 ? pesado.der! : pesado.izq!) : pesado;
    const transferido = fe < 0
      ? (doble ? primerPivote.izq : primerPivote.der)
      : (doble ? primerPivote.der : primerPivote.izq);
    registrar(foto, 'desbalancear', fe < 0 ? 5 : 9,
      `Caso ${caso}. El lado ${lateral} de ${nodo.valor} es demasiado alto. Haremos ${doble ? 'dos giros' : `un giro hacia la ${direccion}`}.`,
      { desbalanceado: nodo.id, pivote: primerPivote.id, transferido: transferido?.id, rotacion: caso });

    if (doble) {
      const primero = fe < 0 ? 'izquierda' : 'derecha';
      const girado = girar(pesado, primero);
      const entre = fe < 0 ? girado.izq?.der : girado.der?.izq;
      nodo = fe < 0 ? actualizar(nodo, girado, der) : actualizar(nodo, izq, girado);
      registrar(envolver(nodo), 'rotar', fe < 0 ? 7 : 11,
        `${caso}, primer giro. Rotamos el hijo ${lateral} ${pesado.valor} hacia la ${primero}. El pivote ${girado.valor} ocupa su lugar.`,
        { desbalanceado: nodo.id, pivote: girado.id, transferido: entre?.id, rotacion: caso });
    }

    const pivote = nodo[lado]!;
    const entre = fe < 0 ? pivote.der : pivote.izq;
    const nuevo = girar(nodo, direccion);
    registrar(envolver(nuevo), 'rotar', fe < 0 ? 8 : 12,
      `${caso}${doble ? ', segundo giro' : ''}. Rotamos ${nodo.valor} hacia la ${direccion}; ${nuevo.valor} sube y recalculamos las alturas de ambos.`,
      { pivote: nuevo.id, activo: nodo.id, transferido: entre?.id, rotacion: caso });
    return nuevo;
  }

  const arbol = revisar(inicial.arbol, base.estado.arbol, rama => rama);
  registrar(arbol, 'fin', 13, arbol
    ? 'El árbol AVL queda equilibrado. En cada nodo, las alturas de sus ramas difieren a lo sumo en uno.'
    : 'El árbol queda vacío.');
  return Object.freeze({
    estado: Object.freeze({ ...base.estado, arbol }),
    pasos: Object.freeze(pasos),
  });
}

export const buscarAVL = buscarABB;

export function insertarAVL(estado: EstadoABB, valor: number): ResultadoABB {
  return rebalancear(estado, insertarABB(estado, valor), 'insertar');
}

export function eliminarAVL(estado: EstadoABB, valor: number): ResultadoABB {
  return rebalancear(estado, eliminarABB(estado, valor), 'eliminar');
}

export function cargarEjemploAVL(siguienteId: number): EstadoABB {
  return [40, 20, 60, 10, 30, 50, 70].reduce(
    (estado, valor) => insertarAVL(estado, valor).estado, { arbol: null, siguienteId } as EstadoABB);
}

export function compararAVL(siguienteId: number): ResultadoABB {
  let estado: EstadoABB = { arbol: null, siguienteId };
  const pasos: Paso[] = [];
  for (const [indice, valor] of valoresOrdenados.entries()) {
    estado = insertarAVL(estado, valor).estado;
    const altura = estado.arbol?.altura ?? 0;
    pasos.push(Object.freeze({
      arbol: estado.arbol,
      tipo: 'insertar',
      lineaCodigo: indice + 1 === valoresOrdenados.length ? 5 : 4,
      mensaje: `Insertamos ${valor}. Con ${indice + 1} valores ascendentes, el ABB tendría altura ${indice + 1} y el AVL tiene altura ${altura}.`,
      pila: Object.freeze([]),
      resaltados: Object.freeze({}),
    }));
  }
  return Object.freeze({ estado, pasos: Object.freeze(pasos) });
}

export const moduloAVL = Object.freeze({
  id: 'avl' as const, nombre: 'Árbol AVL', codigo: codigoAVL,
  insertar: insertarAVL, buscar: buscarAVL, eliminar: eliminarAVL,
  ejemplo: cargarEjemploAVL, demostracion: compararAVL, tituloDemo: 'Comparar con ABB',
});
