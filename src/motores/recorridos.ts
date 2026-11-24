import type { Arbol, MarcoRecorrido, Nodo, Paso, Resaltados, TipoPaso, Visita } from './tipos';

export const nombresRecorridos = {
  preorden: 'Preorden', inorden: 'Inorden', postorden: 'Postorden', niveles: 'Niveles',
} as const;
export type Recorrido = keyof typeof nombresRecorridos;

const ordenes = {
  preorden: ['visita', 'izq', 'der'],
  inorden: ['izq', 'visita', 'der'],
  postorden: ['izq', 'der', 'visita'],
} as const;

function codigoProfundidad(modo: keyof typeof ordenes): readonly string[] {
  const instrucciones = {
    visita: '    visitar(nodo.valor)',
    izq: `    ${modo}(nodo.izq)`,
    der: `    ${modo}(nodo.der)`,
  };
  return Object.freeze([
    `def ${modo}(nodo):`, '    if nodo is None:', '        return',
    ...ordenes[modo].map(accion => instrucciones[accion]), '    return',
  ]);
}

export const codigoRecorridos: Readonly<Record<Recorrido, readonly string[]>> = Object.freeze({
  preorden: codigoProfundidad('preorden'),
  inorden: codigoProfundidad('inorden'),
  postorden: codigoProfundidad('postorden'),
  niveles: Object.freeze([
    'def niveles(raiz):', '    if raiz is None:', '        return',
    '    cola = deque([raiz])', '    while cola:',
    '        nodo = cola.popleft()', '        visitar(nodo.valor)',
    '        if nodo.izq is not None:',
    '            cola.append(nodo.izq)', '        if nodo.der is not None:',
    '            cola.append(nodo.der)',
  ]),
});

interface MarcoEnlazado {
  readonly marco: MarcoRecorrido;
  readonly anterior: MarcoEnlazado | null;
}

function marcoDe({ id, valor }: Nodo): MarcoRecorrido {
  return Object.freeze({ id, valor });
}

export function recorrer(arbol: Arbol, modo: Recorrido): readonly Paso[] {
  const pasos: Paso[] = [];
  const valores: number[] = [];
  const cola: MarcoRecorrido[] = [];
  let frente = 0;
  let cima: MarcoEnlazado | null = null;
  let emitidos: Visita | null = null;

  function emitir(tipo: TipoPaso, lineaCodigo: number, mensaje: string, marcas: Resaltados = {}) {
    const marcoInicial = cima;
    const desde = frente;
    const hasta = cola.length;
    const total = valores.length;
    pasos.push(Object.freeze({
      arbol, tipo, lineaCodigo, mensaje,
      resaltados: Object.freeze({ emitidos, ...marcas }),
      get pila() {
        if (modo === 'niveles') return Object.freeze(cola.slice(desde, hasta));
        const marcos: MarcoRecorrido[] = [];
        for (let marco = marcoInicial; marco; marco = marco.anterior) marcos.push(marco.marco);
        return Object.freeze(marcos);
      },
      get salida() { return Object.freeze(valores.slice(0, total)); },
    }));
  }

  function visitar(nodo: Nodo, linea: number) {
    valores.push(nodo.valor);
    emitidos = Object.freeze({ id: nodo.id, anterior: emitidos });
    emitir('visitar', linea, `Añadimos ${nodo.valor} al resultado del recorrido.`, { activo: nodo.id });
  }

  function profundidad(nodo: Nodo, orden: (typeof ordenes)[keyof typeof ordenes]) {
    cima = { marco: marcoDe(nodo), anterior: cima };
    emitir('apilar', 1, `Entramos en ${nodo.valor} y apilamos esta llamada.`, { activo: nodo.id });
    for (const [indice, accion] of orden.entries()) {
      if (accion === 'visita') {
        visitar(nodo, indice + 4);
        continue;
      }
      const hijo = nodo[accion];
      const lado = accion === 'izq' ? 'izquierda' : 'derecha';
      emitir('descender', indice + 4, `Exploramos el lado ${lado === 'izquierda' ? 'izquierdo' : 'derecho'} de ${nodo.valor}.`, {
        activo: nodo.id,
        aristaActiva: hijo ? Object.freeze([nodo.id, hijo.id] as const) : undefined,
      });
      if (hijo) profundidad(hijo, orden);
      else emitir('ausente', 3, `No hay nodo a la ${lado} de ${nodo.valor}. Regresamos.`, { activo: nodo.id });
    }
    cima = cima.anterior;
    emitir('desapilar', 7, `Terminamos con ${nodo.valor} y retiramos su llamada de la pila.`,
      { activo: cima?.marco.id });
  }

  function porNiveles(raiz: Nodo) {
    const pendientes: Nodo[] = [raiz];
    cola.push(marcoDe(raiz));
    emitir('encolar', 4, `Añadimos la raíz ${raiz.valor} al final de la cola.`, { activo: raiz.id });
    while (frente < pendientes.length) {
      const nodo = pendientes[frente++];
      emitir('desencolar', 6, `Sacamos ${nodo.valor} del frente de la cola.`, { activo: nodo.id });
      visitar(nodo, 7);
      for (const [hijo, linea] of [[nodo.izq, 9], [nodo.der, 11]] as const) {
        if (!hijo) continue;
        pendientes.push(hijo);
        cola.push(marcoDe(hijo));
        emitir('encolar', linea, `Añadimos ${hijo.valor} al final de la cola.`, { activo: hijo.id });
      }
    }
  }

  if (!arbol) emitir('ausente', 3, 'El árbol está vacío. No hay nodos que recorrer.');
  else {
    if (modo === 'niveles') porNiveles(arbol);
    else profundidad(arbol, ordenes[modo]);
    emitir('fin', modo === 'niveles' ? 5 : 7, 'Recorrido completo. Ya puedes revisar el orden en que salieron los valores.');
  }
  Object.freeze(cola);
  Object.freeze(valores);
  return Object.freeze(pasos);
}
