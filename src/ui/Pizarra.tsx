import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ALTO_NODO_B, ANCHO_CELDA_B, anchoNodoB, calcularLayout, desplazamientoConectorB, RADIO_NODO, type Punto,
} from '../motores/layout';
import {
  esGrafo, esNodoB, type AlgoritmoMST, type ArbolVisual, type AristaGrafo,
  type EstadoAuxiliarMST, type Nodo, type NodoB, type OrdenArbolB, type Resaltados, type VerticeGrafo, type Visita,
} from '../motores/tipos';
import { centroArbol } from './camara';
import { useCamara } from './useCamara';

const sinMarcas: Resaltados = Object.freeze({});
const centro = { x: 0, y: 0 };
const limiteLigero = 63;

interface AristaEscena {
  readonly padre: number;
  readonly hijo: number;
  readonly origenDx: number;
  readonly origenDy: number;
  readonly destinoDy: number;
  readonly curva: boolean;
}

function ids(visitas: Visita | null | undefined): Set<number> {
  const resultado = new Set<number>();
  for (let visita = visitas; visita; visita = visita.anterior) resultado.add(visita.id);
  return resultado;
}

function rutaVisitados(visitas: Visita | null | undefined, destino?: number): number[] {
  const orden: number[] = [];
  for (let visita = visitas; visita; visita = visita.anterior) orden.push(visita.id);
  orden.reverse();
  if (destino !== undefined && orden.length > 0 && orden[orden.length - 1] !== destino && !orden.includes(destino)) {
    orden.push(destino);
  }
  return orden;
}

function distanciaAlBorde(ux: number, uy: number, anchoB?: number): number {
  if (anchoB === undefined) return RADIO_NODO;
  const hw = anchoB / 2;
  const hh = ALTO_NODO_B / 2;
  const tx = ux !== 0 ? hw / Math.abs(ux) : Infinity;
  const ty = uy !== 0 ? hh / Math.abs(uy) : Infinity;
  return Math.min(tx, ty);
}

function dibujar(arbol: ArbolVisual) {
  const nodosBinarios: Nodo[] = [];
  const nodosB: NodoB[] = [];
  const vertices: VerticeGrafo[] = [];
  const aristasGrafo: AristaGrafo[] = [];
  const aristas: AristaEscena[] = [];
  const nodosIds: number[] = [];

  if (!arbol) {
    return { esB: false, esGrafo: false, nodosBinarios, nodosB, vertices, aristasGrafo, aristas, nodosIds, totalClaves: 0 };
  }

  if (esGrafo(arbol)) {
    for (const v of arbol.vertices) {
      vertices.push(v);
      nodosIds.push(v.id);
    }
    for (const a of arbol.aristas) aristasGrafo.push(a);
    return { esB: false, esGrafo: true, nodosBinarios, nodosB, vertices, aristasGrafo, aristas, nodosIds, totalClaves: 0 };
  }

  if (esNodoB(arbol)) {
    let totalClaves = 0;
    const pendientes: NodoB[] = [arbol];
    while (pendientes.length > 0) {
      const nodo = pendientes.pop()!;
      nodosB.push(nodo);
      nodosIds.push(nodo.id);
      totalClaves += nodo.claves.length;
      for (let i = 0; i < nodo.hijos.length; i += 1) {
        const hijo = nodo.hijos[i];
        aristas.push({
          padre: nodo.id,
          hijo: hijo.id,
          origenDx: desplazamientoConectorB(i, nodo.claves.length),
          origenDy: ALTO_NODO_B / 2,
          destinoDy: -ALTO_NODO_B / 2,
          curva: true,
        });
      }
      for (let i = nodo.hijos.length - 1; i >= 0; i -= 1) {
        pendientes.push(nodo.hijos[i]);
      }
    }
    return { esB: true, esGrafo: false, nodosBinarios, nodosB, vertices, aristasGrafo, aristas, nodosIds, totalClaves };
  }

  const pendientes: Nodo[] = [arbol];
  while (pendientes.length > 0) {
    const nodo = pendientes.pop()!;
    nodosBinarios.push(nodo);
    nodosIds.push(nodo.id);
    for (const hijo of [nodo.der, nodo.izq]) {
      if (!hijo) continue;
      pendientes.push(hijo);
      aristas.push({
        padre: nodo.id,
        hijo: hijo.id,
        origenDx: 0,
        origenDy: 0,
        destinoDy: 0,
        curva: false,
      });
    }
  }
  return { esB: false, esGrafo: false, nodosBinarios, nodosB, vertices, aristasGrafo, aristas, nodosIds, totalClaves: nodosBinarios.length };
}

function estadoNodo(id: number, marcas: Resaltados, visitados: Set<number>, emitidos: Set<number>) {
  if (id === marcas.encontrado) return 'encontrado';
  if (id === marcas.aEliminar) return 'eliminar';
  if (id === marcas.desbalanceado) return 'desbalanceado';
  if (id === marcas.pivote) return 'pivote';
  if (id === marcas.transferido) return 'transferido';
  if (id === marcas.sucesor) return 'sucesor';
  if (id === marcas.activo) return 'activo';
  if (emitidos.has(id)) return 'emitido';
  return visitados.has(id) ? 'visitado' : 'normal';
}

const NodoSVG = memo(function NodoSVG({ id, valor, estado, fe, candidato, alElegir, guardar }: {
  id: number; valor: number; estado: string; fe?: number;
  candidato?: boolean; alElegir?: (id: number) => void;
  guardar: (id: number, elemento: SVGGElement | null) => void;
}) {
  const ref = useCallback((elemento: SVGGElement | null) => guardar(id, elemento), [guardar, id]);
  const interactivo = Boolean(candidato && alElegir);
  return <g
    ref={ref}
    className="nodo-svg"
    data-nodo-id={id}
    data-estado={estado}
    data-candidato={interactivo ? 'true' : undefined}
    onPointerDown={interactivo ? evento => evento.stopPropagation() : undefined}
    onClick={interactivo ? () => alElegir?.(id) : undefined}
  >
    <circle r={RADIO_NODO} />
    <text textAnchor="middle" dominantBaseline="central">{valor}</text>
    {fe !== undefined && <g className="pastilla-fe" transform="translate(19 -19)" data-fe={fe}
      data-desbalance={Math.abs(fe) > 1}>
      <title>Factor de equilibrio: {fe}</title>
      <rect x="-11" y="-8" width="26" height="16" rx="8" />
      <text x="2" textAnchor="middle" dominantBaseline="central">{fe > 0 ? '+' : ''}{fe}</text>
    </g>}
  </g>;
});

const NodoBSVG = memo(function NodoBSVG({ id, claves, estado, celdaActiva, celdaMediana, candidato, alElegir, guardar }: {
  id: number; claves: readonly number[]; estado: string;
  celdaActiva?: number; celdaMediana?: number;
  candidato?: boolean; alElegir?: (id: number) => void;
  guardar: (id: number, elemento: SVGGElement | null) => void;
}) {
  const ref = useCallback((elemento: SVGGElement | null) => guardar(id, elemento), [guardar, id]);
  const interactivo = Boolean(candidato && alElegir);
  const ancho = anchoNodoB(claves.length);
  const xInicio = -ancho / 2;
  const yInicio = -ALTO_NODO_B / 2;
  return <g ref={ref} className="nodo-svg nodo-b" data-nodo-id={id} data-estado={estado}
    data-celda-activa={celdaActiva !== undefined ? 'true' : undefined}
    data-candidato={interactivo ? 'true' : undefined}
    onPointerDown={interactivo ? evento => evento.stopPropagation() : undefined}
    onClick={interactivo ? () => alElegir?.(id) : undefined}>
    <rect className="caja-b" x={xInicio} y={yInicio} width={ancho} height={ALTO_NODO_B} rx={8} />
    {claves.map((clave, i) => {
      const cx = xInicio + i * ANCHO_CELDA_B;
      const tipoCelda = celdaMediana === i ? 'mediana' : celdaActiva === i ? 'activa' : undefined;
      return <g key={i} className="celda-b" data-celda={tipoCelda}>
        {tipoCelda && <rect className="celda-b__fondo" x={cx + 2} y={yInicio + 2}
          width={ANCHO_CELDA_B - 4} height={ALTO_NODO_B - 4} rx={6} />}
        {i > 0 && <line className="divisor-b" x1={cx} y1={yInicio} x2={cx} y2={yInicio + ALTO_NODO_B} />}
        <text x={cx + ANCHO_CELDA_B / 2} y={0} textAnchor="middle" dominantBaseline="central">{clave}</text>
      </g>;
    })}
    {celdaMediana !== undefined && <g className="insignia-mediana"
      transform={`translate(${xInicio + celdaMediana * ANCHO_CELDA_B + ANCHO_CELDA_B / 2} ${yInicio - 10})`}>
      <title>Clave mediana que subirá al padre al dividir el nodo</title>
      <rect x="-25" y="-8" width="50" height="16" rx="8" />
      <text textAnchor="middle" dominantBaseline="central">↑ sube</text>
    </g>}
  </g>;
});

const VerticeSVG = memo(function VerticeSVG({ id, etiqueta, estado, guardar }: {
  id: number; etiqueta: string; estado: string; guardar: (id: number, elemento: SVGGElement | null) => void;
}) {
  const ref = useCallback((elemento: SVGGElement | null) => guardar(id, elemento), [guardar, id]);
  return <g ref={ref} className="nodo-svg nodo-grafo" data-nodo-id={id} data-estado={estado}>
    <circle r={RADIO_NODO} />
    <text textAnchor="middle" dominantBaseline="central">{etiqueta}</text>
  </g>;
});

export function TarjetaAuxiliarMST({ auxiliar }: { auxiliar: EstadoAuxiliarMST }) {
  if (auxiliar.algoritmo === 'prim') {
    const cola = auxiliar.colaPrioridad ?? [];
    return <aside className="recorrido-flotante auxiliar-mst" aria-label="Cola de prioridad y costo del MST">
      <p className="auxiliar-titulo">Cola de prioridad (Min-Heap)</p>
      <div className="lista-mst" aria-label="Aristas candidatas ordenadas por peso">
        {cola.length === 0 ? <span className="sin-fichas">Vacía</span> : cola.map((entrada, i) =>
          <span className="ficha ficha-arista" key={`${entrada.idArista}-${entrada.origen}-${entrada.destino}`}
            data-primero={i === 0}>({entrada.peso}, {entrada.origen} − {entrada.destino})</span>)}
      </div>
      <p className="auxiliar-titulo salida-rotulo">Costo total MST</p>
      <div className="fichas" aria-label="Costo total acumulado del MST">
        <span className="ficha ficha-costo">{auxiliar.costoTotal}</span>
      </div>
    </aside>;
  }

  const aristas = auxiliar.aristasOrdenadas ?? [];
  const conjuntos = auxiliar.conjuntos ?? [];
  return <aside className="recorrido-flotante auxiliar-mst" aria-label="Aristas ordenadas y conjuntos disjuntos">
    <p className="auxiliar-titulo">Aristas ordenadas</p>
    <div className="lista-mst" aria-label="Aristas ordenadas por peso">
      {aristas.length === 0 ? <span className="sin-fichas">Sin aristas</span> : aristas.map(entrada =>
        <span className="ficha ficha-arista" key={entrada.idArista} data-estado-arista={entrada.estado}>
          ({entrada.peso}, {entrada.origen} − {entrada.destino})
        </span>)}
    </div>
    <p className="auxiliar-titulo salida-rotulo">Conjuntos disjuntos (DSU)</p>
    <div className="fichas" aria-label="Conjuntos disjuntos activos">
      {conjuntos.length === 0 ? <span className="sin-fichas">Vacío</span> : conjuntos.map(grupo =>
        <span className="ficha ficha-dsu" key={grupo.join(',')}>{`{${grupo.join(', ')}}`}</span>)}
    </div>
    <p className="auxiliar-titulo salida-rotulo">Costo total MST</p>
    <div className="fichas" aria-label="Costo total acumulado del MST">
      <span className="ficha ficha-costo">{auxiliar.costoTotal}</span>
    </div>
  </aside>;
}

const prioridadEstado: Readonly<Record<AristaGrafo['estado'], number>> = {
  normal: 0,
  descartada: 1,
  aceptada: 2,
  activa: 3,
};

function curvaBezierB(a: Punto, b: Punto, arista: AristaEscena): string {
  const ox = Math.round(10 * (a.x + arista.origenDx)) / 10;
  const oy = Math.round(10 * (a.y + arista.origenDy)) / 10;
  const dx = Math.round(10 * b.x) / 10;
  const dy = Math.round(10 * (b.y + arista.destinoDy)) / 10;
  const my = Math.round(10 * ((oy + dy) / 2)) / 10;
  return `M${ox} ${oy}C${ox} ${my} ${dx} ${my} ${dx} ${dy}`;
}

function tramo(a: Punto, b: Punto, arista?: AristaEscena): string {
  if (!arista?.curva) return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  return curvaBezierB(a, b, arista);
}

function interpolar(desde: number, hasta: number, avance: number): number {
  return desde + (hasta - desde) * avance;
}

function inclinar(raiz: Nodo | undefined, posiciones: ReturnType<typeof calcularLayout>['posiciones']) {
  const resultado = new Map<number, Punto>();
  if (!raiz || Math.abs(raiz.factorEquilibrio) <= 1) return resultado;
  const pivote = posiciones[raiz.id]!;
  const rad = Math.sign(raiz.factorEquilibrio) * 9 * Math.PI / 180;
  const cos = Math.cos(rad);
  const sen = Math.sin(rad);
  for (const { id } of dibujar(raiz).nodosBinarios) {
    const punto = posiciones[id]!;
    const x = punto.x - pivote.x;
    const y = punto.y - pivote.y;
    resultado.set(id, { x: pivote.x + cos * x - sen * y, y: pivote.y + sen * x + cos * y });
  }
  return resultado;
}

export const Pizarra = memo(function Pizarra({
  arbol, titulo, avl, orden, algoritmoMST, costoMST, comparaciones, resaltados = sinMarcas, velocidad, alCargar, overlay,
  candidatoIzq, candidatoDer, candidatosB, alElegirNodo,
}: {
  arbol: ArbolVisual; titulo: string; avl: boolean; orden?: OrdenArbolB;
  algoritmoMST?: AlgoritmoMST; costoMST?: number; comparaciones?: number;
  resaltados?: Resaltados; velocidad: number; alCargar: () => void; overlay?: ReactNode;
  candidatoIzq?: number; candidatoDer?: number; candidatosB?: readonly number[]; alElegirNodo?: (id: number) => void;
}) {
  const escena = useMemo(() => dibujar(arbol), [arbol]);
  const modoB = orden !== undefined || escena.esB;
  const modoGrafo = algoritmoMST !== undefined || escena.esGrafo;
  const layout = useMemo(() => calcularLayout(arbol), [arbol]);
  const [reducir, fijarReducir] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useLayoutEffect(() => {
    const medio = matchMedia('(prefers-reduced-motion: reduce)');
    const cambiar = () => fijarReducir(medio.matches);
    medio.addEventListener('change', cambiar);
    return () => medio.removeEventListener('change', cambiar);
  }, []);
  const desbalanceado = resaltados.desbalanceado;
  const inclinadas = useMemo(() => inclinar(avl && !reducir && !modoB && !modoGrafo
    ? escena.nodosBinarios.find(nodo => nodo.id === desbalanceado) : undefined, layout.posiciones),
  [avl, reducir, modoB, modoGrafo, escena.nodosBinarios, desbalanceado, layout]);
  const activo = resaltados.activo ?? resaltados.encontrado ?? resaltados.desbalanceado ?? resaltados.pivote;
  const ancla = useMemo(() => {
    const centro = centroArbol(layout.limites);
    let cerca: Punto | undefined;
    let menor = Infinity;
    for (const id of escena.nodosIds) {
      const punto = layout.posiciones[id]!;
      const distancia = (punto.x - centro.x) ** 2 + (punto.y - centro.y) ** 2;
      if (distancia < menor) {
        menor = distancia;
        cerca = punto;
      }
    }
    return cerca;
  }, [escena, layout]);
  const camara = useCamara(layout.limites, activo === undefined ? undefined : layout.posiciones[activo], ancla);
  const { animarNodos } = camara;
  const visitados = useMemo(() => ids(resaltados.visitados), [resaltados.visitados]);
  const emitidos = useMemo(() => ids(resaltados.emitidos), [resaltados.emitidos]);
  const rutaClave = useMemo(() => {
    if (escena.esGrafo || emitidos.size > 0) return '';
    const destino = resaltados.aristaActiva?.[1] ?? resaltados.encontrado ?? resaltados.activo;
    const ordenIds = rutaVisitados(resaltados.visitados, destino);
    return ordenIds.length >= 2 ? ordenIds.join(',') : '';
  }, [escena.esGrafo, emitidos.size, resaltados.visitados, resaltados.aristaActiva, resaltados.encontrado, resaltados.activo]);
  const rutaIds = useMemo(() => (rutaClave ? rutaClave.split(',').map(Number) : []), [rutaClave]);
  const anchosB = useMemo(() => {
    const mapa = new Map<number, number>();
    if (escena.esB) {
      for (const nodo of escena.nodosB) mapa.set(nodo.id, anchoNodoB(nodo.claves.length));
    }
    return mapa;
  }, [escena.esB, escena.nodosB]);
  const mapaAristas = useMemo(() =>
    new Map(escena.aristas.map(arista => [`${arista.padre}-${arista.hijo}`, arista])),
  [escena.aristas]);
  const nodos = useRef(new Map<number, SVGGElement>());
  const aristas = useRef<SVGPathElement>(null);
  const aristasEnMovimiento = useRef<SVGPathElement>(null);
  const trazoActivo = useRef<SVGPathElement>(null);
  const rutaFija = useRef<SVGPathElement>(null);
  const rutaNueva = useRef<SVGPathElement>(null);
  const aristaActiva = useRef(resaltados.aristaActiva);
  const rutaIdsRef = useRef<readonly number[]>(rutaIds);
  const fijaHastaRef = useRef(0);
  const suprimirActivaRef = useRef(rutaIds.length >= 2);
  const anchosBRef = useRef(anchosB);
  const layoutRef = useRef(layout);
  const esBRef = useRef(escena.esB);
  const progresoRutaRef = useRef(1);
  const prevRutaIdsRef = useRef<readonly number[]>([]);
  const aristasPorPar = useRef(mapaAristas);
  const dibujadas = useRef(new Map<number, Punto>());

  const guardarNodo = useCallback((id: number, el: SVGGElement | null) => {
    if (el) nodos.current.set(id, el);
    else nodos.current.delete(id);
  }, []);
  const dibujarActiva = useCallback((puntos: Map<number, Punto>) => {
    const par = suprimirActivaRef.current ? undefined : aristaActiva.current;
    const a = par && puntos.get(par[0]);
    const b = par && puntos.get(par[1]);
    const arista = par && aristasPorPar.current.get(`${par[0]}-${par[1]}`);
    const d = a && b ? tramo(a, b, arista) : '';
    const elemento = trazoActivo.current;
    if (elemento && elemento.getAttribute('d') !== d) elemento.setAttribute('d', d);
  }, []);
  const construirTramoRuta = useCallback((idsRuta: readonly number[], desdeIdx: number, hastaIdx: number, puntos: Map<number, Punto>) => {
    let d = '';
    for (let i = desdeIdx; i < hastaIdx; i += 1) {
      const idA = idsRuta[i];
      const idB = idsRuta[i + 1];
      const pA = puntos.get(idA) ?? layoutRef.current.posiciones[idA];
      const pB = puntos.get(idB) ?? layoutRef.current.posiciones[idB];
      if (!pA || !pB || !Number.isFinite(pA.x) || !Number.isFinite(pA.y) || !Number.isFinite(pB.x) || !Number.isFinite(pB.y)) {
        continue;
      }
      if (esBRef.current) {
        const arista = aristasPorPar.current.get(`${idA}-${idB}`);
        if (arista?.curva) {
          d += curvaBezierB(pA, pB, arista);
          continue;
        }
      }
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0) continue;
      const ux = dx / dist;
      const uy = dy / dist;
      const recorteA = distanciaAlBorde(ux, uy, anchosBRef.current.get(idA));
      const recorteB = distanciaAlBorde(ux, uy, anchosBRef.current.get(idB));
      if (recorteA + recorteB >= dist) continue;
      const x1 = Math.round(10 * (pA.x + ux * recorteA)) / 10;
      const y1 = Math.round(10 * (pA.y + uy * recorteA)) / 10;
      const x2 = Math.round(10 * (pB.x - ux * recorteB)) / 10;
      const y2 = Math.round(10 * (pB.y - uy * recorteB)) / 10;
      d += `M${x1} ${y1}L${x2} ${y2}`;
    }
    return d;
  }, []);
  const dibujarRuta = useCallback((puntos: Map<number, Punto>) => {
    const elFija = rutaFija.current;
    const elNueva = rutaNueva.current;
    if (!elFija || !elNueva) return;
    const idsRuta = rutaIdsRef.current;
    if (idsRuta.length < 2) {
      if (elFija.hasAttribute('d')) elFija.removeAttribute('d');
      if (elNueva.hasAttribute('d')) elNueva.removeAttribute('d');
      elNueva.removeAttribute('stroke-dasharray');
      elNueva.removeAttribute('stroke-dashoffset');
      return;
    }

    const fijaHasta = Math.min(fijaHastaRef.current, idsRuta.length);
    const finFija = fijaHasta >= 2 ? fijaHasta - 1 : 0;
    const dFija = finFija > 0 ? construirTramoRuta(idsRuta, 0, finFija, puntos) : '';
    if (dFija) {
      if (elFija.getAttribute('d') !== dFija) elFija.setAttribute('d', dFija);
    } else if (elFija.hasAttribute('d')) {
      elFija.removeAttribute('d');
    }

    const dNueva = finFija < idsRuta.length - 1 ? construirTramoRuta(idsRuta, finFija, idsRuta.length - 1, puntos) : '';
    if (dNueva) {
      if (elNueva.getAttribute('d') !== dNueva) elNueva.setAttribute('d', dNueva);
      if (progresoRutaRef.current < 1) {
        const total = elNueva.getTotalLength();
        elNueva.setAttribute('stroke-dasharray', String(total));
        elNueva.setAttribute('stroke-dashoffset', String(Math.max(0, total * (1 - progresoRutaRef.current))));
      } else {
        elNueva.removeAttribute('stroke-dasharray');
        elNueva.removeAttribute('stroke-dashoffset');
      }
    } else if (elNueva.hasAttribute('d')) {
      elNueva.removeAttribute('d');
      elNueva.removeAttribute('stroke-dasharray');
      elNueva.removeAttribute('stroke-dashoffset');
    }
  }, [construirTramoRuta]);

  useLayoutEffect(() => {
    aristasPorPar.current = mapaAristas;
    esBRef.current = escena.esB;
  }, [mapaAristas, escena.esB]);

  useLayoutEffect(() => {
    anchosBRef.current = anchosB;
    layoutRef.current = layout;
    dibujarRuta(dibujadas.current);
  }, [anchosB, layout, dibujarRuta]);

  useLayoutEffect(() => {
    aristaActiva.current = resaltados.aristaActiva;
    suprimirActivaRef.current = rutaIds.length >= 2;
    dibujarActiva(dibujadas.current);
  }, [resaltados.aristaActiva, rutaIds, mapaAristas, dibujarActiva]);

  useLayoutEffect(() => {
    rutaIdsRef.current = rutaIds;
    const previo = prevRutaIdsRef.current;
    prevRutaIdsRef.current = rutaIds;

    if (rutaIds.length < 2) {
      fijaHastaRef.current = 0;
      progresoRutaRef.current = 1;
      dibujarRuta(dibujadas.current);
      return;
    }

    const esPrefijoMenor = previo.length >= 2
      && previo.length < rutaIds.length
      && previo.every((id, i) => id === rutaIds[i]);
    const esRetroceso = previo.length > rutaIds.length
      && rutaIds.every((id, i) => id === previo[i]);

    if (esRetroceso) {
      fijaHastaRef.current = rutaIds.length;
      progresoRutaRef.current = 1;
      dibujarRuta(dibujadas.current);
      return;
    }

    fijaHastaRef.current = esPrefijoMenor ? previo.length : 0;

    if (reducir || escena.nodosIds.length > limiteLigero) {
      progresoRutaRef.current = 1;
      dibujarRuta(dibujadas.current);
      return;
    }

    progresoRutaRef.current = 0;
    dibujarRuta(dibujadas.current);
    const elNueva = rutaNueva.current;
    if (!elNueva || !elNueva.hasAttribute('d')) {
      progresoRutaRef.current = 1;
      return;
    }

    let raf = 0;
    let comienzo: number | null = null;
    const duracion = 320 / velocidad;

    function animarTrazo(ahora: number) {
      comienzo ??= ahora;
      const avance = Math.min(1, (ahora - comienzo) / duracion);
      const ease = avance * avance * (3 - 2 * avance);
      progresoRutaRef.current = ease;
      const actual = rutaNueva.current;
      if (!actual) return;
      const actualTotal = actual.getTotalLength();
      if (avance < 1) {
        actual.setAttribute('stroke-dasharray', String(actualTotal));
        actual.setAttribute('stroke-dashoffset', String(Math.max(0, actualTotal * (1 - ease))));
        raf = requestAnimationFrame(animarTrazo);
      } else {
        progresoRutaRef.current = 1;
        actual.removeAttribute('stroke-dasharray');
        actual.removeAttribute('stroke-dashoffset');
      }
    }

    raf = requestAnimationFrame(animarTrazo);
    return () => cancelAnimationFrame(raf);
  }, [rutaIds, dibujarRuta, reducir, velocidad, escena.nodosIds.length]);

  useLayoutEffect(() => {
    const previo = dibujadas.current;
    const posiciones = new Map<number, { x: number; y: number }>();
    const padres = new Map(escena.aristas.map(arista => [arista.hijo, arista.padre]));
    let comienzo: number | null = null;
    const duracion = 420 / velocidad;
    const cambiantes = new Set<number>();
    const trayectorias = escena.nodosIds.map(id => {
      const final = inclinadas.get(id) ?? layout.posiciones[id] ?? centro;
      const previa = previo.get(id);
      const padre = padres.get(id);
      const inicial = previa ?? (padre === undefined ? final : previo.get(padre) ?? final);
      const punto = previa ? { ...previa } : { x: NaN, y: NaN };
      posiciones.set(id, punto);
      const elemento = nodos.current.get(id);
      if (elemento?.hasAttribute('opacity')) elemento.removeAttribute('opacity');
      if (!previa || inicial.x !== final.x || inicial.y !== final.y) cambiantes.add(id);
      return { elemento, final, punto, inicial, nuevo: !previa };
    });
    const conexiones = escena.aristas.map(arista => ({
      arista,
      a: posiciones.get(arista.padre)!, b: posiciones.get(arista.hijo)!,
      cambia: cambiantes.has(arista.padre) || cambiantes.has(arista.hijo),
    }));
    const estaticas = conexiones.filter(conexion => !conexion.cambia);
    const dinamicas = conexiones.filter(conexion => conexion.cambia);
    aristas.current?.setAttribute('d', estaticas.map(({ a, b, arista }) => tramo(a, b, arista)).join(''));

    function pintar(avance: number) {
      const t = avance * avance * (3 - 2 * avance);
      for (const { elemento, inicial, final, punto, nuevo } of trayectorias) {
        const x = Math.round(10 * interpolar(inicial.x, final.x, t)) / 10;
        const y = Math.round(10 * interpolar(inicial.y, final.y, t)) / 10;
        if (punto.x !== x || punto.y !== y) {
          punto.x = x;
          punto.y = y;
          elemento?.setAttribute('transform', `translate(${x} ${y})`);
        }
        if (nuevo) elemento?.setAttribute('opacity', String(0.18 + 0.82 * t));
      }
      let trazos = '';
      for (const { a, b, arista } of dinamicas) trazos += tramo(a, b, arista);
      aristasEnMovimiento.current?.setAttribute('d', trazos);
      dibujarActiva(posiciones);
      dibujarRuta(posiciones);
      dibujadas.current = posiciones;
    }

    function animar(ahora: number) {
      comienzo ??= ahora;
      const avance = Math.min(1, (ahora - comienzo) / duracion);
      pintar(avance);
      return avance < 1;
    }

    if (reducir || escena.nodosIds.length > limiteLigero || cambiantes.size === 0) pintar(1);
    else {
      pintar(0);
      animarNodos(animar);
    }
    return () => animarNodos(null);
  }, [escena, layout, inclinadas, reducir, velocidad, animarNodos, dibujarActiva, dibujarRuta]);

  const verticesPorId = useMemo(
    () => new Map(escena.vertices.map(v => [v.id, v])),
    [escena.vertices],
  );
  const aristasGrafoOrdenadas = useMemo(() => {
    if (!escena.esGrafo) return [];
    const enfoque = resaltados.aristaEnfoque;
    return [...escena.aristasGrafo].sort((a, b) => {
      const pa = a.id === enfoque ? 4 : prioridadEstado[a.estado];
      const pb = b.id === enfoque ? 4 : prioridadEstado[b.estado];
      return pa - pb;
    });
  }, [escena.esGrafo, escena.aristasGrafo, resaltados.aristaEnfoque]);

  const altura = arbol && !esGrafo(arbol) ? arbol.altura : 0;
  const total = escena.nodosIds.length;
  const ocupado = !!arbol && (!esGrafo(arbol) || total > 0);
  const elementosEficiencia = modoB ? escena.totalClaves : total;
  const refLog = elementosEficiencia > 0 ? Math.floor(Math.log2(elementosEficiencia)) + 1 : 0;
  const degenerado = !modoGrafo && !avl && !modoB && elementosEficiencia >= 3
    && altura > 2 * Math.floor(Math.log2(elementosEficiencia));
  return <section className="pizarra" aria-label={modoGrafo ? 'Pizarra del grafo' : 'Pizarra del árbol'}>
    <div className="pizarra__cabecera">
      <h2>{titulo}</h2>
      <div className="indicadores">
        {orden !== undefined && <span>Orden m = {orden}</span>}
        {resaltados.rotacion && <span className="indicador-rotacion">Rotación {resaltados.rotacion}</span>}
        {resaltados.clavePromovida !== undefined && <span className="indicador-rotacion">División · sube {resaltados.clavePromovida}</span>}
        {modoGrafo && costoMST !== undefined && <span className="indicador-mst">Costo MST {costoMST}</span>}
        {modoGrafo ? <>
          <span>{total} {total === 1 ? 'vértice' : 'vértices'}</span>
          <span>{escena.aristasGrafo.length} {escena.aristasGrafo.length === 1 ? 'arista' : 'aristas'}</span>
        </> : <>
          {elementosEficiencia > 0 && <span className="indicador-eficiencia"
            data-eficiencia={degenerado ? 'degenerado' : 'optimo'}
            title={`Comparaciones realizadas vs. cota teórica ⌊log₂(${elementosEficiencia})⌋ + 1 = ${refLog}`}>
            {comparaciones ?? 0} comp. (ref {refLog}){degenerado ? ' · O(n)' : ''}
          </span>}
          <span>{total} {total === 1 ? 'nodo' : 'nodos'}</span>
          {modoB && <span>{escena.totalClaves} {escena.totalClaves === 1 ? 'clave' : 'claves'}</span>}
          <span>Altura {altura}</span>
        </>}
      </div>
    </div>
    <div ref={camara.superficie} className="lienzo" data-ocupado={ocupado}
      onPointerDown={camara.iniciar} onPointerMove={camara.mover} onPointerUp={camara.terminar}
      onPointerCancel={camara.terminar} onLostPointerCapture={camara.terminar}>
      <div ref={camara.escena} className="escena-svg">
        <svg className="arbol-svg" role="img"
          aria-label={modoGrafo ? `Grafo con ${total} vértices y ${escena.aristasGrafo.length} aristas` : `Árbol con ${total} nodos, altura ${altura}`}>
          <g aria-hidden="true">
            <path ref={aristas} className="arista-svg" />
            <path ref={aristasEnMovimiento} className="arista-svg" />
            <path ref={trazoActivo} className="arista-svg" data-activa="true" />
            {escena.esGrafo && <g className="aristas-grafo">
              {aristasGrafoOrdenadas.map(arista => {
                const o = verticesPorId.get(arista.origen);
                const d = verticesPorId.get(arista.destino);
                if (!o || !d) return null;
                const mx = Math.round(10 * ((o.x + d.x) / 2)) / 10;
                const my = Math.round(10 * ((o.y + d.y) / 2)) / 10;
                const enfocada = arista.id === resaltados.aristaEnfoque;
                return <g key={arista.id} className="arista-grafo" data-estado={arista.estado}
                  data-enfoque={enfocada ? 'true' : undefined}>
                  <line x1={o.x} y1={o.y} x2={d.x} y2={d.y} />
                  <g className="peso-arista" transform={`translate(${mx} ${my})`}>
                    <rect x="-14" y="-10" width="28" height="20" rx="10" />
                    <text textAnchor="middle" dominantBaseline="central">{arista.peso}</text>
                  </g>
                </g>;
              })}
            </g>}
            {escena.esGrafo
              ? escena.vertices.map(({ id, etiqueta }) => <VerticeSVG key={id} id={id} etiqueta={etiqueta}
                  guardar={guardarNodo} estado={estadoNodo(id, resaltados, visitados, emitidos)} />)
              : escena.esB
                ? escena.nodosB.map(({ id, claves }) => {
                    const esCandidato = Boolean(alElegirNodo && candidatosB?.includes(id));
                    return <NodoBSVG key={id} id={id} claves={claves} guardar={guardarNodo}
                      celdaActiva={resaltados.claveActiva?.[0] === id ? resaltados.claveActiva[1] : undefined}
                      celdaMediana={resaltados.claveMediana?.[0] === id ? resaltados.claveMediana[1] : undefined}
                      candidato={esCandidato}
                      alElegir={esCandidato ? alElegirNodo : undefined}
                      estado={estadoNodo(id, resaltados, visitados, emitidos)} />;
                  })
                : escena.nodosBinarios.map(({ id, valor, factorEquilibrio }) => {
                    const esCandidato = Boolean(alElegirNodo && (id === candidatoIzq || id === candidatoDer));
                    return <NodoSVG key={id} id={id} valor={valor} guardar={guardarNodo}
                      fe={avl ? factorEquilibrio : undefined}
                      candidato={esCandidato}
                      alElegir={esCandidato ? alElegirNodo : undefined}
                      estado={estadoNodo(id, resaltados, visitados, emitidos)} />;
                  })}
            <path
              ref={rutaFija}
              className="ruta-visitada-svg"
              fill="none"
              stroke="var(--celeste-trazo)"
              strokeOpacity={0.45}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
            <path
              ref={rutaNueva}
              className="ruta-visitada-svg"
              fill="none"
              stroke="var(--celeste-trazo)"
              strokeOpacity={0.45}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          </g>
        </svg>
      </div>
      {!ocupado && <div className="lienzo__vacio">
        {modoGrafo ? <>
          <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
            <path d="M16 44 32 16l16 28H16z" />
            <circle cx="32" cy="16" r="6" /><circle cx="16" cy="44" r="6" /><circle cx="48" cy="44" r="6" />
          </svg>
          <h3>Tu grafo empieza aquí</h3>
          <p>Carga un ejemplo o añade vértices para ejecutar el algoritmo.</p>
        </> : orden !== undefined ? <>
          <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
            <path d="M18 14h28v12H18zm-8 24h16v12H10zm28 0h16v12H38zM32 26v6H18v6m14-6h14v6" />
          </svg>
          <h3>Tu Árbol B empieza aquí</h3>
          <p>Inserta tu primer valor para empezar.</p>
        </> : <>
          <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
            <path d="M32 20 16 43m16-23 16 23" />
            <circle cx="32" cy="17" r="7" /><circle cx="16" cy="46" r="7" /><circle cx="48" cy="46" r="7" />
          </svg>
          <h3>Tu árbol empieza aquí</h3>
          <p>Inserta tu primer valor para empezar.</p>
        </>}
        <button onClick={alCargar} className="boton-ejemplo">Cargar ejemplo</button>
      </div>}
      {overlay}
      <div className="camara" role="group" aria-label="Controles de cámara">
        <button onClick={() => camara.zoom(1 / 1.2)} disabled={!ocupado} aria-label="Alejar">−</button>
        <output ref={camara.porcentaje} aria-label="Nivel de zoom">100 %</output>
        <button onClick={() => camara.zoom(1.2)} disabled={!ocupado} aria-label="Acercar">+</button>
        <button onClick={camara.centrar} className="centrar" data-manual={camara.manual} disabled={!ocupado && !camara.manual}>Centrar</button>
        <button onClick={camara.alternarSeguimiento} aria-pressed={camara.seguir} disabled={!ocupado && !camara.seguir}
          title="Mover la cámara hacia el nodo activo">Seguir nodo</button>
      </div>
      {total > limiteLigero && <p className="modo-ligero">Modo ligero · el árbol supera los 63 nodos</p>}
    </div>
    <footer className="leyenda" aria-label={modoGrafo ? 'Leyenda del grafo' : 'Leyenda del árbol'}>
      {modoGrafo ? <>
        <span><i /> Normal</span>
        <span><i data-color="activo" /> Evaluando</span>
        <span><i data-color="emitido" /> Aceptada (MST)</span>
        <span><i data-color="eliminar" /> Descartada (ciclo)</span>
      </> : <>
        <span><i /> Normal</span>
        <span><i data-color="visitado" /> Visitado</span>
        <span><i data-color="activo" /> Activo</span>
        <span><i data-color="emitido" /> Recorrido / Éxito</span>
        {modoB
          ? <span title="Nodo lleno con m claves antes de dividirse (Split)"><i data-color="desbalanceado" /> Desbalanceado</span>
          : <>
              <span><i data-color="eliminar" /> A eliminar</span>
              {avl && <span title="Factor de equilibrio = altura derecha − altura izquierda"><i data-color="desbalanceado" /> Desbalanceado</span>}
            </>}
      </>}
    </footer>
  </section>;
});
