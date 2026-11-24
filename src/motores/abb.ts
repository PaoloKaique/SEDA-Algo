import type { Arbol, Nodo, Paso, Resaltados, TipoPaso, Visita } from './tipos';

export interface EstadoABB {
  readonly arbol: Arbol;
  readonly siguienteId: number;
}

export interface ResultadoABB {
  readonly estado: EstadoABB;
  readonly pasos: readonly Paso[];
}

export function crearABB(): EstadoABB {
  return Object.freeze({ arbol: null, siguienteId: 1 });
}

type Lado = 'izq' | 'der';
type Operacion = 'insertar' | 'buscar' | 'eliminar';

interface Enlace {
  readonly padre: Nodo;
  readonly lado: Lado;
  readonly anterior: Enlace | null;
}

const lineas = {
  insertar: { comparar: 4, izq: 7, der: 9 },
  buscar: { comparar: 3, izq: 6, der: 8 },
  eliminar: { comparar: 4, izq: 5, der: 7 },
} as const;

function nodo(id: number, valor: number, izq: Arbol = null, der: Arbol = null): Nodo {
  const izquierda = izq?.altura ?? 0;
  const derecha = der?.altura ?? 0;
  return Object.freeze({
    id, valor, izq, der,
    altura: 1 + Math.max(izquierda, derecha),
    factorEquilibrio: derecha - izquierda,
  });
}

// Solo se reconstruyen los antecesores del enlace modificado.
function reconstruir(camino: Enlace | null, rama: Arbol): Arbol {
  for (let enlace = camino; enlace; enlace = enlace.anterior) {
    const { padre, lado } = enlace;
    rama = nodo(padre.id, padre.valor,
      lado === 'izq' ? rama : padre.izq,
      lado === 'der' ? rama : padre.der);
  }
  return rama;
}

const sinPila = Object.freeze([]);

function registro(estado: EstadoABB) {
  const pasos: Paso[] = [];
  let visitados: Visita | null = null;

  return {
    visitar(id: number) {
      visitados = Object.freeze({ id, anterior: visitados });
    },
    emitir(tipo: TipoPaso, lineaCodigo: number, mensaje: string, resaltados: Resaltados = {}, arbol = estado.arbol) {
      pasos.push(Object.freeze({
        tipo, lineaCodigo, mensaje, arbol, pila: sinPila,
        resaltados: Object.freeze({ visitados, ...resaltados }),
      }));
    },
    terminar(nuevoEstado = estado): ResultadoABB {
      return Object.freeze({ estado: nuevoEstado, pasos: Object.freeze(pasos) });
    },
  };
}

type Registro = ReturnType<typeof registro>;

function arista(padre: Nodo, hijo: Arbol): Resaltados {
  return hijo ? { aristaActiva: Object.freeze([padre.id, hijo.id] as const) } : {};
}

function localizar(arbol: Arbol, valor: number, operacion: Operacion, r: Registro) {
  if (!Number.isSafeInteger(valor)) throw new RangeError('El valor debe ser un entero seguro.');
  let camino: Enlace | null = null;
  let actual = arbol;
  const codigo = lineas[operacion];

  while (actual) {
    r.visitar(actual.id);
    const comparacion = operacion === 'eliminar' && valor >= actual.valor ? 6 : codigo.comparar;
    r.emitir('comparar', comparacion, `Comparamos ${valor} con ${actual.valor}.`, { activo: actual.id });
    if (valor === actual.valor) break;

    const lado = valor < actual.valor ? 'izq' : 'der';
    const hijo: Arbol = actual[lado];
    const relacion = lado === 'izq' ? 'menor' : 'mayor';
    const direccion = lado === 'izq' ? 'izquierda' : 'derecha';
    r.emitir('descender', codigo[lado],
      `Como ${valor} es ${relacion} que ${actual.valor}, bajamos por la ${direccion}.`,
      { activo: actual.id, ...arista(actual, hijo) });
    camino = { padre: actual, lado, anterior: camino };
    actual = hijo;
  }
  return { actual, camino };
}

export function insertarABB(estado: EstadoABB, valor: number): ResultadoABB {
  const r = registro(estado);
  const { actual, camino } = localizar(estado.arbol, valor, 'insertar', r);
  if (actual) {
    r.emitir('duplicado', 5, `El valor ${valor} ya está en el árbol.`, { activo: actual.id });
    return r.terminar();
  }

  const nuevo = nodo(estado.siguienteId, valor);
  const arbol = reconstruir(camino, nuevo);
  r.emitir('insertar', 3,
    camino ? `La posición está libre. Insertamos ${valor} aquí.` : `El árbol estaba vacío. ${valor} es ahora la raíz.`,
    { activo: nuevo.id }, arbol);
  return r.terminar(Object.freeze({ arbol, siguienteId: nuevo.id + 1 }));
}

export function buscarABB(estado: EstadoABB, valor: number): ResultadoABB {
  const r = registro(estado);
  const { actual } = localizar(estado.arbol, valor, 'buscar', r);
  if (actual) {
    r.emitir('encontrar', 4, `Encontramos ${valor} en el árbol.`, { activo: actual.id, encontrado: actual.id });
  } else {
    r.emitir('ausente', 9, `Llegamos a una posición vacía. ${valor} no está en el árbol.`);
  }
  return r.terminar();
}

export function eliminarABB(estado: EstadoABB, valor: number): ResultadoABB {
  const r = registro(estado);
  const { actual, camino } = localizar(estado.arbol, valor, 'eliminar', r);
  if (!actual) {
    r.emitir('ausente', 3, `El valor ${valor} no está en el árbol.`);
    return r.terminar();
  }

  const objetivo = { activo: actual.id, aEliminar: actual.id };
  r.emitir('seleccionar', 9, `Encontramos el nodo ${valor} que queremos eliminar.`, objetivo);
  const { izq, der } = actual;
  if (!izq || !der) {
    const hijo = izq ?? der;
    const arbol = reconstruir(camino, hijo);
    r.emitir('eliminar', izq ? 16 : 14, hijo
      ? `El nodo tiene un solo hijo. ${hijo.valor} ocupa el lugar de ${valor}.`
      : `El nodo ${valor} es una hoja. Lo quitamos del árbol.`,
    hijo ? { activo: hijo.id } : {}, arbol);
    return r.terminar(Object.freeze({ ...estado, arbol }));
  }

  r.emitir('descender', 17,
    'El nodo tiene dos hijos. Buscamos el sucesor inorden, el menor valor del subárbol derecho.',
    { ...objetivo, ...arista(actual, der) });
  let sucesor = der;
  let caminoSucesor: Enlace | null = null;
  while (sucesor.izq) {
    r.visitar(sucesor.id);
    r.emitir('descender', 25, `A la izquierda de ${sucesor.valor} hay un valor menor. Seguimos por ahí.`,
      { activo: sucesor.id, aEliminar: actual.id, ...arista(sucesor, sucesor.izq) });
    caminoSucesor = { padre: sucesor, lado: 'izq', anterior: caminoSucesor };
    sucesor = sucesor.izq;
  }
  r.visitar(sucesor.id);
  const elegido = { activo: sucesor.id, aEliminar: actual.id, sucesor: sucesor.id };
  r.emitir('seleccionar', 24, `El sucesor inorden es ${sucesor.valor}: ya no tiene hijo izquierdo.`, elegido);
  r.emitir('reemplazar', 18, `Copiaremos ${sucesor.valor} en el nodo que contiene ${valor}.`, elegido);

  const derecha = reconstruir(caminoSucesor, sucesor.der);
  const arbol = reconstruir(camino, nodo(actual.id, sucesor.valor, izq, derecha));
  r.emitir('eliminar', 19, `El valor ${sucesor.valor} ocupa el lugar de ${valor}. Quitamos su nodo original.`,
    { activo: actual.id }, arbol);
  return r.terminar(Object.freeze({ ...estado, arbol }));
}
