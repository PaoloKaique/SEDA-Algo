export type Arbol = Nodo | null;

export interface Nodo {
  readonly id: number;
  readonly valor: number;
  readonly altura: number;
  readonly factorEquilibrio: number;
  readonly izq: Arbol;
  readonly der: Arbol;
}

export type OrdenArbolB = 3 | 4 | 5;

export interface NodoB {
  readonly id: number;
  readonly claves: readonly number[];
  readonly hijos: readonly NodoB[];
  readonly altura: number;
}

export type ArbolB = NodoB | null;

export type EstadoArista = 'normal' | 'activa' | 'aceptada' | 'descartada';

export interface VerticeGrafo {
  readonly id: number;
  readonly etiqueta: string;
  readonly x: number;
  readonly y: number;
}

export interface AristaGrafo {
  readonly id: string;
  readonly origen: number;
  readonly destino: number;
  readonly peso: number;
  readonly estado: EstadoArista;
}

export interface Grafo {
  readonly vertices: readonly VerticeGrafo[];
  readonly aristas: readonly AristaGrafo[];
}

export type AlgoritmoMST = 'prim' | 'kruskal';

export interface EntradaColaPrioridad {
  readonly idArista: string;
  readonly origen: string;
  readonly destino: string;
  readonly peso: number;
}

export interface EntradaAristaKruskal {
  readonly idArista: string;
  readonly origen: string;
  readonly destino: string;
  readonly peso: number;
  readonly estado: EstadoArista;
}

export interface EstadoAuxiliarMST {
  readonly algoritmo: AlgoritmoMST;
  readonly costoTotal: number;
  readonly colaPrioridad?: readonly EntradaColaPrioridad[];
  readonly aristasOrdenadas?: readonly EntradaAristaKruskal[];
  readonly conjuntos?: readonly (readonly string[])[];
}

export type ArbolVisual = Arbol | ArbolB | Grafo;

export function esNodoB(nodo: ArbolVisual): nodo is NodoB {
  return nodo !== null && 'claves' in nodo;
}

export function esGrafo(valor: ArbolVisual): valor is Grafo {
  return valor !== null && 'vertices' in valor;
}

export interface Visita {
  readonly id: number;
  readonly anterior: Visita | null;
}

export type TipoRotacionAVL = 'LL' | 'RR' | 'LR' | 'RL';
export type DireccionDescenso = 'izq' | 'der';
export type DecisionAristaMST = 'aceptar' | 'descartar';

export interface OpcionHijoB {
  readonly indice: number;
  readonly nodoId: number;
  readonly claves: readonly number[];
  readonly rango: string;
}

export type PuntoDecision =
  | {
      readonly clase: 'descenso';
      readonly nodoId: number;
      readonly valorNodo: number;
      readonly valorBuscado: number | null;
      readonly correcto: DireccionDescenso;
      readonly hijoIzqId?: number;
      readonly hijoIzqValor?: number;
      readonly hijoDerId?: number;
      readonly hijoDerValor?: number;
      readonly siguienteNodoId?: number;
    }
  | {
      readonly clase: 'rotacion';
      readonly nodoId: number;
      readonly valorNodo: number;
      readonly fe: number;
      readonly feHijoPesado?: number;
      readonly valorHijoPesado?: number;
      readonly ladoPesado: DireccionDescenso;
      readonly correcto: TipoRotacionAVL;
    }
  | {
      readonly clase: 'aristaKruskal';
      readonly idArista: string;
      readonly origen: string;
      readonly destino: string;
      readonly peso: number;
      readonly conjuntoOrigen?: readonly string[];
      readonly conjuntoDestino?: readonly string[];
      readonly correcto: DecisionAristaMST;
    }
  | {
      readonly clase: 'aristaPrim';
      readonly idArista: string;
      readonly origen: string;
      readonly destino: string;
      readonly peso: number;
      readonly visitadosMST: readonly string[];
      readonly correcto: DecisionAristaMST;
    }
  | {
      readonly clase: 'descensoB';
      readonly nodoId: number;
      readonly clavesNodo: readonly number[];
      readonly valorBuscado: number | null;
      readonly hijos: readonly OpcionHijoB[];
      readonly correcto: number;
    }
  | {
      readonly clase: 'divisionB';
      readonly nodoId: number;
      readonly claves: readonly number[];
      readonly indiceCorrecto: number;
      readonly correcto: number;
      readonly esRaiz: boolean;
    };

export type RespuestaPrediccion =
  | { readonly clase: 'descenso'; readonly direccion: DireccionDescenso }
  | { readonly clase: 'rotacion'; readonly rotacion: TipoRotacionAVL }
  | { readonly clase: 'aristaKruskal'; readonly decision: DecisionAristaMST }
  | { readonly clase: 'aristaPrim'; readonly decision: DecisionAristaMST }
  | { readonly clase: 'descensoB'; readonly indiceHijo: number }
  | { readonly clase: 'divisionB'; readonly claveMediana: number };

export interface EvaluacionPrediccion {
  readonly correcta: boolean;
  readonly explicacion: string;
}

export interface Resaltados {
  readonly activo?: number;
  readonly visitados?: Visita | null;
  readonly emitidos?: Visita | null;
  readonly aristaActiva?: readonly [padre: number, hijo: number];
  readonly aristaEnfoque?: string;
  readonly encontrado?: number;
  readonly aEliminar?: number;
  readonly sucesor?: number;
  readonly desbalanceado?: number;
  readonly pivote?: number;
  readonly transferido?: number;
  readonly rotacion?: TipoRotacionAVL;
  readonly claveActiva?: readonly [nodo: number, indice: number];
  readonly claveMediana?: readonly [nodo: number, indice: number];
  readonly clavePromovida?: number;
}

export type TipoPaso =
  | 'comparar' | 'descender' | 'insertar' | 'encontrar'
  | 'ausente' | 'duplicado' | 'seleccionar' | 'reemplazar' | 'eliminar'
  | 'inicio' | 'apilar' | 'desapilar' | 'encolar' | 'desencolar' | 'visitar' | 'fin'
  | 'recalcular' | 'desbalancear' | 'rotar'
  | 'desbordar' | 'dividir'
  | 'ordenar' | 'aceptar' | 'descartar' | 'unir';

export interface MarcoRecorrido {
  readonly id: number;
  readonly valor: number;
}

export interface Paso<TArbol extends ArbolVisual = Arbol> {
  readonly arbol: TArbol;
  readonly resaltados: Resaltados;
  readonly lineaCodigo: number;
  readonly mensaje: string;
  readonly pila: readonly MarcoRecorrido[];
  readonly salida?: readonly number[];
  readonly auxiliarMST?: EstadoAuxiliarMST;
  readonly tipo: TipoPaso;
  readonly puntoDecision?: 'descenso' | 'rotacion' | 'aristaKruskal' | 'aristaPrim' | 'descensoB' | 'divisionB';
}

export type PasoB = Paso<ArbolB>;
export type PasoMST = Paso<Grafo>;

function buscarNodoBinario(arbol: Arbol, id: number): Nodo | null {
  if (!arbol) return null;
  if (arbol.id === id) return arbol;
  return buscarNodoBinario(arbol.izq, id) ?? buscarNodoBinario(arbol.der, id);
}

function buscarNodoB(arbol: ArbolB, id: number): NodoB | null {
  if (!arbol) return null;
  if (arbol.id === id) return arbol;
  for (const hijo of arbol.hijos) {
    const encontrado = buscarNodoB(hijo, id);
    if (encontrado) return encontrado;
  }
  return null;
}

function describirRangoB(claves: readonly number[], indice: number): string {
  if (indice === 0) return `< ${claves[0]}`;
  if (indice === claves.length) return `> ${claves[claves.length - 1]}`;
  return `${claves[indice - 1]}–${claves[indice]}`;
}

function extraerValorBuscado(mensaje: string): number | null {
  const coincidencia = /Comparamos\s+(-?\d+)\s+con\s+(-?\d+)/.exec(mensaje);
  if (!coincidencia) return null;
  const valor = Number(coincidencia[1]);
  return Number.isSafeInteger(valor) ? valor : null;
}

function formatearFE(fe: number): string {
  if (fe > 0) return `+${fe}`;
  if (fe < 0) return `−${Math.abs(fe)}`;
  return '0';
}

const DESCRIPCION_ROTACION: Readonly<Record<TipoRotacionAVL, string>> = {
  LL: 'rotación simple LL (giro a la derecha)',
  RR: 'rotación simple RR (giro a la izquierda)',
  LR: 'rotación doble LR (izquierda y luego derecha)',
  RL: 'rotación doble RL (derecha y luego izquierda)',
};

/** Detecta si el paso actual representa un punto de decisión pedagógico en ABB, AVL, Árbol B, Prim o Kruskal. */
export function detectarPuntoDecision(pasos: readonly Paso<ArbolVisual>[], indice: number): PuntoDecision | null {
  if (indice < 0 || indice + 1 >= pasos.length) return null;
  const actual = pasos[indice];
  const siguiente = pasos[indice + 1];
  if (!actual.arbol) return null;

  if (esNodoB(actual.arbol)) {
    if (actual.tipo === 'comparar' && siguiente.tipo === 'descender') {
      const nodo = actual.resaltados.activo !== undefined ? buscarNodoB(actual.arbol, actual.resaltados.activo) : null;
      if (!nodo || nodo.hijos.length === 0) return null;

      const hijoObjetivoId = siguiente.resaltados.aristaActiva?.[1] ?? siguiente.resaltados.activo;
      const correcto = nodo.hijos.findIndex(hijo => hijo.id === hijoObjetivoId);
      if (correcto < 0) return null;

      const hijos: readonly OpcionHijoB[] = Object.freeze(
        nodo.hijos.map((hijo, idx) => Object.freeze({
          indice: idx,
          nodoId: hijo.id,
          claves: hijo.claves,
          rango: describirRangoB(nodo.claves, idx),
        })),
      );

      return {
        clase: 'descensoB',
        nodoId: nodo.id,
        clavesNodo: nodo.claves,
        valorBuscado: extraerValorBuscado(actual.mensaje),
        hijos,
        correcto,
      };
    }

    if ((actual.tipo === 'insertar' || actual.tipo === 'dividir') && siguiente.tipo === 'desbordar') {
      const nodoId = siguiente.resaltados.desbalanceado;
      const nodo = nodoId !== undefined ? buscarNodoB(actual.arbol, nodoId) : null;
      if (!nodo || nodo.claves.length < 3) return null;

      const indiceCorrecto = siguiente.resaltados.claveMediana?.[0] === nodo.id
        ? siguiente.resaltados.claveMediana[1]
        : Math.floor(nodo.claves.length / 2);
      const correcto = siguiente.resaltados.clavePromovida ?? nodo.claves[indiceCorrecto];
      if (correcto === undefined || !nodo.claves.includes(correcto)) return null;

      return {
        clase: 'divisionB',
        nodoId: nodo.id,
        claves: nodo.claves,
        indiceCorrecto,
        correcto,
        esRaiz: actual.arbol.id === nodo.id,
      };
    }

    return null;
  }

  if (esGrafo(actual.arbol)) {
    const algoritmo = actual.auxiliarMST?.algoritmo;
    if (siguiente.tipo !== 'aceptar' && siguiente.tipo !== 'descartar') return null;

    if (algoritmo === 'kruskal' && actual.tipo === 'comparar') {
      const idArista = actual.resaltados.aristaEnfoque;
      const arista = idArista ? actual.arbol.aristas.find(a => a.id === idArista) : undefined;
      if (!arista) return null;

      const origen = actual.arbol.vertices.find(v => v.id === arista.origen)?.etiqueta ?? String(arista.origen);
      const destino = actual.arbol.vertices.find(v => v.id === arista.destino)?.etiqueta ?? String(arista.destino);
      const conjuntos = actual.auxiliarMST?.conjuntos;
      const conjuntoOrigen = conjuntos?.find(grupo => grupo.includes(origen));
      const conjuntoDestino = conjuntos?.find(grupo => grupo.includes(destino));

      return {
        clase: 'aristaKruskal',
        idArista: arista.id,
        origen,
        destino,
        peso: arista.peso,
        conjuntoOrigen,
        conjuntoDestino,
        correcto: siguiente.tipo,
      };
    }

    if (algoritmo === 'prim' && actual.tipo === 'desencolar') {
      const idArista = actual.resaltados.aristaEnfoque;
      const arista = idArista ? actual.arbol.aristas.find(a => a.id === idArista) : undefined;
      if (!arista) return null;

      const destinoId = actual.resaltados.activo === arista.origen ? arista.origen : arista.destino;
      const origenId = destinoId === arista.origen ? arista.destino : arista.origen;
      const etiquetas = new Map(actual.arbol.vertices.map(v => [v.id, v.etiqueta]));
      const origen = etiquetas.get(origenId) ?? String(origenId);
      const destino = etiquetas.get(destinoId) ?? String(destinoId);

      const visitadosSet = new Set<string>();
      for (let visita = actual.resaltados.emitidos; visita; visita = visita.anterior) {
        visitadosSet.add(etiquetas.get(visita.id) ?? String(visita.id));
      }
      const visitadosMST = Object.freeze([...visitadosSet].sort((a, b) => a.localeCompare(b)));

      return {
        clase: 'aristaPrim',
        idArista: arista.id,
        origen,
        destino,
        peso: arista.peso,
        visitadosMST,
        correcto: siguiente.tipo,
      };
    }

    return null;
  }

  if (actual.tipo === 'comparar' && siguiente.tipo === 'descender') {
    const nodo = actual.resaltados.activo !== undefined ? buscarNodoBinario(actual.arbol, actual.resaltados.activo) : null;
    if (!nodo) return null;

    const valorBuscado = extraerValorBuscado(actual.mensaje);
    const arista = siguiente.resaltados.aristaActiva;
    let correcto: DireccionDescenso | null = null;
    let siguienteNodoId: number | undefined;

    if (arista && arista[0] === nodo.id) {
      if (nodo.izq?.id === arista[1]) {
        correcto = 'izq';
        siguienteNodoId = nodo.izq.id;
      } else if (nodo.der?.id === arista[1]) {
        correcto = 'der';
        siguienteNodoId = nodo.der.id;
      }
    }

    if (!correcto) {
      if (/\bizquierda\b/i.test(siguiente.mensaje)) correcto = 'izq';
      else if (/\bderecha\b/i.test(siguiente.mensaje)) correcto = 'der';
      else if (valorBuscado !== null && valorBuscado !== nodo.valor) {
        correcto = valorBuscado < nodo.valor ? 'izq' : 'der';
      }
    }

    if (!correcto) return null;

    return {
      clase: 'descenso',
      nodoId: nodo.id,
      valorNodo: nodo.valor,
      valorBuscado,
      correcto,
      hijoIzqId: nodo.izq?.id,
      hijoIzqValor: nodo.izq?.valor,
      hijoDerId: nodo.der?.id,
      hijoDerValor: nodo.der?.valor,
      siguienteNodoId,
    };
  }

  if (actual.tipo === 'recalcular' && siguiente.tipo === 'desbalancear' && siguiente.resaltados.rotacion !== undefined) {
    const nodoId = actual.resaltados.desbalanceado ?? siguiente.resaltados.desbalanceado ?? actual.resaltados.activo;
    const nodo = nodoId !== undefined ? buscarNodoBinario(actual.arbol, nodoId) : null;
    if (!nodo || Math.abs(nodo.factorEquilibrio) <= 1) return null;

    const ladoPesado: DireccionDescenso = nodo.factorEquilibrio < 0 ? 'izq' : 'der';
    const hijoPesado = nodo[ladoPesado];

    return {
      clase: 'rotacion',
      nodoId: nodo.id,
      valorNodo: nodo.valor,
      fe: nodo.factorEquilibrio,
      feHijoPesado: hijoPesado?.factorEquilibrio,
      valorHijoPesado: hijoPesado?.valor,
      ladoPesado,
      correcto: siguiente.resaltados.rotacion,
    };
  }

  return null;
}

/** Evalúa la predicción del estudiante comparándola con el paso siguiente ya calculado. */
export function evaluarPrediccion(decision: PuntoDecision, respuesta: RespuestaPrediccion): EvaluacionPrediccion {
  if (decision.clase === 'descenso') {
    const correcta = respuesta.clase === 'descenso' && respuesta.direccion === decision.correcto;
    const esIzq = decision.correcto === 'izq';
    const direccion = esIzq ? 'la izquierda' : 'la derecha';
    const destinoValor = esIzq ? decision.hijoIzqValor : decision.hijoDerValor;
    const destino = destinoValor !== undefined ? ` hacia ${destinoValor}` : ' (rama vacía)';

    if (decision.valorBuscado !== null) {
      const comparacion = `${decision.valorBuscado} ${esIzq ? '<' : '>'} ${decision.valorNodo}`;
      return {
        correcta,
        explicacion: correcta
          ? `¡Correcto! Como ${comparacion}, bajamos por ${direccion}${destino}.`
          : `No exactamente: como ${comparacion}, corresponde bajar por ${direccion}${destino}.`,
      };
    }

    return {
      correcta,
      explicacion: correcta
        ? `¡Correcto! Corresponde bajar por ${direccion}${destino}.`
        : `No exactamente: corresponde bajar por ${direccion}${destino}.`,
    };
  }

  if (decision.clase === 'aristaKruskal') {
    const correcta = respuesta.clase === 'aristaKruskal' && respuesta.decision === decision.correcto;
    const aristaTexto = `${decision.origen} − ${decision.destino} (peso ${decision.peso})`;

    if (decision.correcto === 'aceptar') {
      const detalle = decision.conjuntoOrigen && decision.conjuntoDestino
        ? `{${decision.conjuntoOrigen.join(', ')}} y {${decision.conjuntoDestino.join(', ')}} son conjuntos disjuntos`
        : `${decision.origen} y ${decision.destino} pertenecen a conjuntos distintos`;
      return {
        correcta,
        explicacion: correcta
          ? `¡Correcto! ${detalle}, así que ${aristaTexto} no forma ciclo y se acepta en el MST.`
          : `No exactamente: ${detalle}, así que ${aristaTexto} no forma ciclo y debe aceptarse en el MST.`,
      };
    }

    const detalle = decision.conjuntoOrigen
      ? `${decision.origen} y ${decision.destino} ya están en el mismo conjunto {${decision.conjuntoOrigen.join(', ')}}`
      : `${decision.origen} y ${decision.destino} ya pertenecen al mismo conjunto`;
    return {
      correcta,
      explicacion: correcta
        ? `¡Correcto! ${detalle}, por lo que ${aristaTexto} formaría un ciclo y se descarta.`
        : `No exactamente: ${detalle}, por lo que ${aristaTexto} formaría un ciclo y debe descartarse.`,
    };
  }

  if (decision.clase === 'aristaPrim') {
    const correcta = respuesta.clase === 'aristaPrim' && respuesta.decision === decision.correcto;
    const aristaTexto = `${decision.origen} − ${decision.destino} (peso ${decision.peso})`;
    const mstTexto = decision.visitadosMST.length > 0 ? ` {${decision.visitadosMST.join(', ')}}` : '';

    if (decision.correcto === 'aceptar') {
      return {
        correcta,
        explicacion: correcta
          ? `¡Correcto! El vértice ${decision.destino} aún no pertenece al MST${mstTexto}, así que aceptamos ${aristaTexto} para conectarlo.`
          : `No exactamente: el vértice ${decision.destino} aún no pertenece al MST${mstTexto}, así que debe aceptarse ${aristaTexto}.`,
      };
    }

    return {
      correcta,
      explicacion: correcta
        ? `¡Correcto! El vértice ${decision.destino} ya pertenece al MST${mstTexto}, por lo que ${aristaTexto} formaría un ciclo y se descarta.`
        : `No exactamente: el vértice ${decision.destino} ya pertenece al MST${mstTexto}, por lo que ${aristaTexto} formaría un ciclo y debe descartarse.`,
    };
  }

  if (decision.clase === 'descensoB') {
    const correcta = respuesta.clase === 'descensoB' && respuesta.indiceHijo === decision.correcto;
    const opcion = decision.hijos[decision.correcto];
    const destino = opcion
      ? `hijo #${decision.correcto + 1} (${opcion.rango}, nodo [${opcion.claves.join(', ')}])`
      : `hijo #${decision.correcto + 1}`;

    if (decision.valorBuscado !== null && opcion) {
      return {
        correcta,
        explicacion: correcta
          ? `¡Correcto! Como ${decision.valorBuscado} corresponde al rango ${opcion.rango}, bajamos al ${destino}.`
          : `No exactamente: ${decision.valorBuscado} corresponde al rango ${opcion.rango}, así que debemos bajar al ${destino}.`,
      };
    }

    return {
      correcta,
      explicacion: correcta
        ? `¡Correcto! Corresponde bajar al ${destino}.`
        : `No exactamente: corresponde bajar al ${destino}.`,
    };
  }

  if (decision.clase === 'divisionB') {
    const correcta = respuesta.clase === 'divisionB' && respuesta.claveMediana === decision.correcto;
    const izq = decision.claves.slice(0, decision.indiceCorrecto);
    const der = decision.claves.slice(decision.indiceCorrecto + 1);
    const destino = decision.esRaiz ? 'como nueva raíz' : 'al padre';
    const detalle = `en [${decision.claves.join(', ')}] el índice central es ⌊${decision.claves.length}/2⌋ = ${decision.indiceCorrecto}, por lo que sube ${decision.correcto} ${destino} y el nodo se divide en [${izq.join(', ')}] y [${der.join(', ')}]`;
    return {
      correcta,
      explicacion: correcta
        ? `¡Correcto! ${detalle.charAt(0).toUpperCase()}${detalle.slice(1)}.`
        : `No exactamente: ${detalle}.`,
    };
  }

  const correcta = respuesta.clase === 'rotacion' && respuesta.rotacion === decision.correcto;
  const ladoTexto = decision.ladoPesado === 'izq' ? 'izquierdo' : 'derecho';
  const feNodo = formatearFE(decision.fe);
  const detalleHijo = decision.feHijoPesado !== undefined
    ? ` y el hijo ${ladoTexto}${decision.valorHijoPesado !== undefined ? ` (${decision.valorHijoPesado})` : ''} tiene FE = ${formatearFE(decision.feHijoPesado)}`
    : ` en el lado ${ladoTexto}`;
  const motivo = `FE = ${feNodo}${detalleHijo}`;
  const rotacionTexto = DESCRIPCION_ROTACION[decision.correcto];
  const explicacion = correcta
    ? `¡Correcto! Con ${motivo}, se aplica ${rotacionTexto}.`
    : `No exactamente: con ${motivo}, corresponde ${rotacionTexto}.`;

  return { correcta, explicacion };
}
