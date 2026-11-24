import { codigoMST } from './codigo/mst';
import type {
  AlgoritmoMST, AristaGrafo, EntradaAristaKruskal, EntradaColaPrioridad,
  EstadoArista, EstadoAuxiliarMST, Grafo, PasoMST, Resaltados, TipoPaso, VerticeGrafo, Visita,
} from './tipos';

export interface ResultadoMST {
  readonly grafoFinal: Grafo;
  readonly pasos: readonly PasoMST[];
  readonly costoTotal: number;
  readonly aristasAceptadas: number;
}

interface ElementoHeap {
  readonly idArista: string;
  readonly origen: number;
  readonly destino: number;
  readonly origenEtiqueta: string;
  readonly destinoEtiqueta: string;
  readonly peso: number;
}

const pilaVacia = Object.freeze([]);
const letras = 'ABCDEFGHIJKL';

function compararHeap(a: ElementoHeap, b: ElementoHeap): number {
  return a.peso - b.peso
    || a.origenEtiqueta.localeCompare(b.origenEtiqueta)
    || a.destinoEtiqueta.localeCompare(b.destinoEtiqueta)
    || a.idArista.localeCompare(b.idArista);
}

class MinHeapMST {
  private datos: ElementoHeap[] = [];

  get tamano(): number {
    return this.datos.length;
  }

  insertar(elemento: ElementoHeap): void {
    this.datos.push(elemento);
    let i = this.datos.length - 1;
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (compararHeap(this.datos[i], this.datos[padre]) >= 0) break;
      [this.datos[i], this.datos[padre]] = [this.datos[padre], this.datos[i]];
      i = padre;
    }
  }

  extraerMinimo(): ElementoHeap | undefined {
    if (this.datos.length === 0) return undefined;
    const minimo = this.datos[0];
    const ultimo = this.datos.pop()!;
    if (this.datos.length > 0) {
      this.datos[0] = ultimo;
      let i = 0;
      const n = this.datos.length;
      while (true) {
        let menor = i;
        const izq = 2 * i + 1;
        const der = 2 * i + 2;
        if (izq < n && compararHeap(this.datos[izq], this.datos[menor]) < 0) menor = izq;
        if (der < n && compararHeap(this.datos[der], this.datos[menor]) < 0) menor = der;
        if (menor === i) break;
        [this.datos[i], this.datos[menor]] = [this.datos[menor], this.datos[i]];
        i = menor;
      }
    }
    return minimo;
  }

  ordenados(): readonly EntradaColaPrioridad[] {
    return Object.freeze(
      [...this.datos]
        .sort(compararHeap)
        .map(({ idArista, origenEtiqueta, destinoEtiqueta, peso }) => Object.freeze({
          idArista,
          origen: origenEtiqueta,
          destino: destinoEtiqueta,
          peso,
        })),
    );
  }
}

function agregarVisita(anterior: Visita | null, id: number): Visita {
  return Object.freeze({ id, anterior });
}

function congelarGrafo(vertices: readonly VerticeGrafo[], aristas: readonly AristaGrafo[]): Grafo {
  return Object.freeze({
    vertices: Object.freeze(vertices.map(v => Object.freeze({ ...v }))),
    aristas: Object.freeze(aristas.map(a => Object.freeze({ ...a }))),
  });
}

function aplicarEstadosAristas(
  grafo: Grafo,
  estados: ReadonlyMap<string, EstadoArista>,
): Grafo {
  return Object.freeze({
    vertices: grafo.vertices,
    aristas: Object.freeze(grafo.aristas.map(arista => Object.freeze({
      ...arista,
      estado: estados.get(arista.id) ?? 'normal',
    }))),
  });
}

export function reiniciarGrafo(grafo: Grafo): Grafo {
  return Object.freeze({
    vertices: grafo.vertices,
    aristas: Object.freeze(grafo.aristas.map(arista => Object.freeze({
      ...arista,
      estado: 'normal' as const,
    }))),
  });
}

export function ejecutarPrim(grafoBase: Grafo, inicioId?: number): ResultadoMST {
  const grafoInicial = reiniciarGrafo(grafoBase);
  const pasos: PasoMST[] = [];
  const vertices = grafoInicial.vertices;
  const etiquetas = new Map(vertices.map(v => [v.id, v.etiqueta]));

  const registrar = (
    grafo: Grafo,
    tipo: TipoPaso,
    lineaCodigo: number,
    mensaje: string,
    resaltados: Resaltados,
    auxiliarMST: EstadoAuxiliarMST,
  ) => {
    pasos.push(Object.freeze({
      arbol: grafo,
      tipo,
      lineaCodigo,
      mensaje,
      pila: pilaVacia,
      resaltados: Object.freeze(resaltados),
      auxiliarMST: Object.freeze(auxiliarMST),
    }));
  };

  if (vertices.length === 0) {
    registrar(grafoInicial, 'fin', 16, 'El grafo no tiene vértices para calcular el MST.', {}, {
      algoritmo: 'prim',
      costoTotal: 0,
      colaPrioridad: Object.freeze([]),
    });
    return Object.freeze({ grafoFinal: grafoInicial, pasos: Object.freeze(pasos), costoTotal: 0, aristasAceptadas: 0 });
  }

  const adyacencia = new Map<number, { idArista: string; vecino: number; peso: number }[]>();
  for (const v of vertices) adyacencia.set(v.id, []);
  for (const arista of grafoInicial.aristas) {
    adyacencia.get(arista.origen)?.push({ idArista: arista.id, vecino: arista.destino, peso: arista.peso });
    adyacencia.get(arista.destino)?.push({ idArista: arista.id, vecino: arista.origen, peso: arista.peso });
  }

  const inicio = vertices.find(v => v.id === inicioId) ?? vertices[0];
  const visitados = new Set<number>([inicio.id]);
  let emitidos: Visita | null = agregarVisita(null, inicio.id);
  const estadosAristas = new Map<string, EstadoArista>(grafoInicial.aristas.map(a => [a.id, 'normal']));
  const heap = new MinHeapMST();
  let costoTotal = 0;
  let aristasAceptadas = 0;
  let grafoActual = grafoInicial;

  registrar(
    grafoActual,
    'inicio',
    2,
    `Iniciamos Prim desde el vértice ${inicio.etiqueta}. Lo marcamos como visitado dentro del MST.`,
    { activo: inicio.id, emitidos },
    { algoritmo: 'prim', costoTotal: 0, colaPrioridad: Object.freeze([]) },
  );

  let agregadasInicio = 0;
  for (const { idArista, vecino, peso } of adyacencia.get(inicio.id) ?? []) {
    if (!visitados.has(vecino)) {
      heap.insertar({
        idArista,
        origen: inicio.id,
        destino: vecino,
        origenEtiqueta: inicio.etiqueta,
        destinoEtiqueta: etiquetas.get(vecino) ?? String(vecino),
        peso,
      });
      agregadasInicio += 1;
    }
  }

  if (agregadasInicio > 0) {
    registrar(
      grafoActual,
      'encolar',
      6,
      `Insertamos en la cola de prioridad (Min-Heap) ${agregadasInicio === 1 ? 'la arista incidente' : `las ${agregadasInicio} aristas incidentes`} a ${inicio.etiqueta}.`,
      { activo: inicio.id, emitidos },
      { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
    );
  }

  while (heap.tamano > 0 && visitados.size < vertices.length) {
    const candidata = heap.extraerMinimo()!;
    const estadoPrevio = estadosAristas.get(candidata.idArista);
    if (estadoPrevio !== 'aceptada') estadosAristas.set(candidata.idArista, 'activa');
    grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);

    registrar(
      grafoActual,
      'desencolar',
      8,
      `Extraemos del Min-Heap la arista de menor peso: ${candidata.origenEtiqueta} − ${candidata.destinoEtiqueta} (peso ${candidata.peso}).`,
      { activo: candidata.destino, emitidos, aristaEnfoque: candidata.idArista },
      { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
    );

    if (visitados.has(candidata.destino)) {
      if (estadoPrevio !== 'aceptada') estadosAristas.set(candidata.idArista, 'descartada');
      grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);
      registrar(
        grafoActual,
        'descartar',
        10,
        `El vértice ${candidata.destinoEtiqueta} ya pertenece al MST. Descartamos ${candidata.origenEtiqueta} − ${candidata.destinoEtiqueta} porque formaría un ciclo.`,
        { emitidos, aristaEnfoque: candidata.idArista },
        { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
      );
      continue;
    }

    visitados.add(candidata.destino);
    emitidos = agregarVisita(emitidos, candidata.destino);
    estadosAristas.set(candidata.idArista, 'aceptada');
    costoTotal += candidata.peso;
    aristasAceptadas += 1;
    grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);

    registrar(
      grafoActual,
      'aceptar',
      12,
      `Aceptamos la arista ${candidata.origenEtiqueta} − ${candidata.destinoEtiqueta} (peso ${candidata.peso}). Costo acumulado: ${costoTotal}.`,
      { activo: candidata.destino, emitidos, aristaEnfoque: candidata.idArista },
      { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
    );

    let agregadas = 0;
    for (const { idArista, vecino, peso } of adyacencia.get(candidata.destino) ?? []) {
      if (!visitados.has(vecino)) {
        heap.insertar({
          idArista,
          origen: candidata.destino,
          destino: vecino,
          origenEtiqueta: candidata.destinoEtiqueta,
          destinoEtiqueta: etiquetas.get(vecino) ?? String(vecino),
          peso,
        });
        agregadas += 1;
      }
    }

    if (agregadas > 0) {
      registrar(
        grafoActual,
        'encolar',
        15,
        `Desde ${candidata.destinoEtiqueta}, encolamos ${agregadas === 1 ? '1 nueva arista candidata' : `${agregadas} nuevas aristas candidatas`} hacia vértices no visitados.`,
        { activo: candidata.destino, emitidos },
        { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
      );
    }
  }

  const completo = visitados.size === vertices.length;
  registrar(
    grafoActual,
    'fin',
    16,
    completo
      ? `¡Prim completado! El MST conecta los ${vertices.length} vértices con ${aristasAceptadas} aristas y costo total ${costoTotal}.`
      : `Prim terminó sobre el componente conexo de ${inicio.etiqueta}: se conectaron ${visitados.size} de ${vertices.length} vértices con costo ${costoTotal}.`,
    { emitidos },
    { algoritmo: 'prim', costoTotal, colaPrioridad: heap.ordenados() },
  );

  return Object.freeze({
    grafoFinal: grafoActual,
    pasos: Object.freeze(pasos),
    costoTotal,
    aristasAceptadas,
  });
}

export function ejecutarKruskal(grafoBase: Grafo): ResultadoMST {
  const grafoInicial = reiniciarGrafo(grafoBase);
  const pasos: PasoMST[] = [];
  const vertices = grafoInicial.vertices;
  const etiquetas = new Map(vertices.map(v => [v.id, v.etiqueta]));

  const registrar = (
    grafo: Grafo,
    tipo: TipoPaso,
    lineaCodigo: number,
    mensaje: string,
    resaltados: Resaltados,
    auxiliarMST: EstadoAuxiliarMST,
  ) => {
    pasos.push(Object.freeze({
      arbol: grafo,
      tipo,
      lineaCodigo,
      mensaje,
      pila: pilaVacia,
      resaltados: Object.freeze(resaltados),
      auxiliarMST: Object.freeze(auxiliarMST),
    }));
  };

  if (vertices.length === 0) {
    registrar(grafoInicial, 'fin', 14, 'El grafo no tiene vértices para calcular el MST.', {}, {
      algoritmo: 'kruskal',
      costoTotal: 0,
      aristasOrdenadas: Object.freeze([]),
      conjuntos: Object.freeze([]),
    });
    return Object.freeze({ grafoFinal: grafoInicial, pasos: Object.freeze(pasos), costoTotal: 0, aristasAceptadas: 0 });
  }

  const padre = new Map<number, number>(vertices.map(v => [v.id, v.id]));
  const rango = new Map<number, number>(vertices.map(v => [v.id, 0]));

  function encontrar(x: number): number {
    let raiz = x;
    while (padre.get(raiz) !== raiz) raiz = padre.get(raiz)!;
    let actual = x;
    while (actual !== raiz) {
      const sig = padre.get(actual)!;
      padre.set(actual, raiz);
      actual = sig;
    }
    return raiz;
  }

  function unir(raizU: number, raizV: number): void {
    const rU = rango.get(raizU) ?? 0;
    const rV = rango.get(raizV) ?? 0;
    if (rU < rV) padre.set(raizU, raizV);
    else if (rU > rV) padre.set(raizV, raizU);
    else {
      padre.set(raizV, raizU);
      rango.set(raizU, rU + 1);
    }
  }

  function conjuntosActuales(): readonly (readonly string[])[] {
    const grupos = new Map<number, string[]>();
    for (const v of vertices) {
      const raiz = encontrar(v.id);
      const grupo = grupos.get(raiz);
      if (grupo) grupo.push(v.etiqueta);
      else grupos.set(raiz, [v.etiqueta]);
    }
    return Object.freeze(
      [...grupos.values()]
        .map(grupo => Object.freeze([...grupo].sort((a, b) => a.localeCompare(b))))
        .sort((a, b) => a[0].localeCompare(b[0])),
    );
  }

  const estadosAristas = new Map<string, EstadoArista>(grafoInicial.aristas.map(a => [a.id, 'normal']));
  const ordenadas = [...grafoInicial.aristas].sort((a, b) => {
    const oa = etiquetas.get(a.origen) ?? '';
    const da = etiquetas.get(a.destino) ?? '';
    const ob = etiquetas.get(b.origen) ?? '';
    const db = etiquetas.get(b.destino) ?? '';
    return a.peso - b.peso || oa.localeCompare(ob) || da.localeCompare(db) || a.id.localeCompare(b.id);
  });

  function snapshotAristas(lista: readonly AristaGrafo[]): readonly EntradaAristaKruskal[] {
    return Object.freeze(lista.map(a => Object.freeze({
      idArista: a.id,
      origen: etiquetas.get(a.origen) ?? String(a.origen),
      destino: etiquetas.get(a.destino) ?? String(a.destino),
      peso: a.peso,
      estado: estadosAristas.get(a.id) ?? 'normal',
    })));
  }

  let costoTotal = 0;
  let aristasAceptadas = 0;
  let grafoActual = grafoInicial;
  let emitidos: Visita | null = null;
  const emitidosSet = new Set<number>();

  registrar(
    grafoActual,
    'inicio',
    2,
    `Inicializamos la estructura de conjuntos disjuntos (DSU): cada uno de los ${vertices.length} vértices comienza en su propio conjunto.`,
    {},
    {
      algoritmo: 'kruskal',
      costoTotal: 0,
      aristasOrdenadas: snapshotAristas(grafoInicial.aristas),
      conjuntos: conjuntosActuales(),
    },
  );

  registrar(
    grafoActual,
    'ordenar',
    3,
    `Ordenamos las ${ordenadas.length} aristas de menor a mayor peso para evaluarlas en orden creciente.`,
    {},
    {
      algoritmo: 'kruskal',
      costoTotal: 0,
      aristasOrdenadas: snapshotAristas(ordenadas),
      conjuntos: conjuntosActuales(),
    },
  );

  for (const arista of ordenadas) {
    const etiqU = etiquetas.get(arista.origen) ?? String(arista.origen);
    const etiqV = etiquetas.get(arista.destino) ?? String(arista.destino);
    const raizU = encontrar(arista.origen);
    const raizV = encontrar(arista.destino);
    const etiqRaizU = etiquetas.get(raizU) ?? String(raizU);
    const etiqRaizV = etiquetas.get(raizV) ?? String(raizV);

    estadosAristas.set(arista.id, 'activa');
    grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);

    registrar(
      grafoActual,
      'comparar',
      6,
      `Evaluamos la arista ${etiqU} − ${etiqV} (peso ${arista.peso}). Representantes DSU: ${etiqU} → ${etiqRaizU}, ${etiqV} → ${etiqRaizV}.`,
      { emitidos, aristaEnfoque: arista.id },
      {
        algoritmo: 'kruskal',
        costoTotal,
        aristasOrdenadas: snapshotAristas(ordenadas),
        conjuntos: conjuntosActuales(),
      },
    );

    if (raizU === raizV) {
      estadosAristas.set(arista.id, 'descartada');
      grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);
      registrar(
        grafoActual,
        'descartar',
        9,
        `¡Ciclo detectado! ${etiqU} y ${etiqV} ya comparten el conjunto con representante ${etiqRaizU}. Descartamos ${etiqU} − ${etiqV}.`,
        { emitidos, aristaEnfoque: arista.id },
        {
          algoritmo: 'kruskal',
          costoTotal,
          aristasOrdenadas: snapshotAristas(ordenadas),
          conjuntos: conjuntosActuales(),
        },
      );
      continue;
    }

    unir(raizU, raizV);
    estadosAristas.set(arista.id, 'aceptada');
    if (!emitidosSet.has(arista.origen)) {
      emitidosSet.add(arista.origen);
      emitidos = agregarVisita(emitidos, arista.origen);
    }
    if (!emitidosSet.has(arista.destino)) {
      emitidosSet.add(arista.destino);
      emitidos = agregarVisita(emitidos, arista.destino);
    }
    costoTotal += arista.peso;
    aristasAceptadas += 1;
    grafoActual = aplicarEstadosAristas(grafoInicial, estadosAristas);

    registrar(
      grafoActual,
      'aceptar',
      11,
      `Unimos los conjuntos de ${etiqU} y ${etiqV} y aceptamos la arista ${etiqU} − ${etiqV} (peso ${arista.peso}). Costo acumulado: ${costoTotal}.`,
      { emitidos, aristaEnfoque: arista.id },
      {
        algoritmo: 'kruskal',
        costoTotal,
        aristasOrdenadas: snapshotAristas(ordenadas),
        conjuntos: conjuntosActuales(),
      },
    );

    if (aristasAceptadas === vertices.length - 1) break;
  }

  const completo = vertices.length <= 1 || aristasAceptadas === vertices.length - 1;
  registrar(
    grafoActual,
    'fin',
    14,
    completo
      ? `¡Kruskal completado! El MST reúne ${aristasAceptadas} aristas con costo total ${costoTotal}.`
      : `Kruskal finalizó sobre un grafo disconexo: bosque de expansión mínima con ${aristasAceptadas} aristas y costo total ${costoTotal}.`,
    { emitidos },
    {
      algoritmo: 'kruskal',
      costoTotal,
      aristasOrdenadas: snapshotAristas(ordenadas),
      conjuntos: conjuntosActuales(),
    },
  );

  return Object.freeze({
    grafoFinal: grafoActual,
    pasos: Object.freeze(pasos),
    costoTotal,
    aristasAceptadas,
  });
}

function clavePar(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

export function generarGrafoAleatorioMST(cantidadVertices?: number): Grafo {
  const n = Math.max(2, Math.min(12, cantidadVertices ?? (5 + Math.floor(Math.random() * 3))));
  const rx = 215;
  const ry = 140;
  const fase = -Math.PI / 2;

  const vertices: VerticeGrafo[] = [];
  for (let i = 0; i < n; i += 1) {
    const angulo = fase + (2 * Math.PI * i) / n;
    const x = Math.round(rx * Math.cos(angulo));
    const y = Math.round(ry * Math.sin(angulo));
    vertices.push({ id: i + 1, etiqueta: letras[i], x, y });
  }

  const aristas: AristaGrafo[] = [];
  const usadas = new Set<string>();
  const puntosMedios: { x: number; y: number }[] = [];

  function agregarPar(uIdx: number, vIdx: number) {
    const u = vertices[uIdx];
    const v = vertices[vIdx];
    const id = clavePar(u.id, v.id);
    if (usadas.has(id)) return false;
    usadas.add(id);
    const peso = 1 + Math.floor(Math.random() * 15);
    aristas.push({ id, origen: u.id, destino: v.id, peso, estado: 'normal' });
    puntosMedios.push({ x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 });
    return true;
  }

  const orden = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  for (let i = 1; i < n; i += 1) {
    const padreIdx = Math.floor(Math.random() * i);
    agregarPar(orden[i], orden[padreIdx]);
  }

  const candidatos: [number, number][] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (!usadas.has(clavePar(vertices[i].id, vertices[j].id))) {
        candidatos.push([i, j]);
      }
    }
  }
  for (let i = candidatos.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]];
  }

  const objetivoAristas = Math.min(n + 3, (n * (n - 1)) / 2);
  for (const [i, j] of candidatos) {
    if (aristas.length >= objetivoAristas) break;
    const mx = (vertices[i].x + vertices[j].x) / 2;
    const my = (vertices[i].y + vertices[j].y) / 2;
    const chocaMedio = puntosMedios.some(p => Math.hypot(p.x - mx, p.y - my) < 28);
    const chocaVertice = vertices.some((v, k) => k !== i && k !== j && Math.hypot(v.x - mx, v.y - my) < 36);
    if (!chocaMedio && !chocaVertice) agregarPar(i, j);
  }
  for (const [i, j] of candidatos) {
    if (aristas.length >= Math.min(n + 1, (n * (n - 1)) / 2)) break;
    agregarPar(i, j);
  }

  return congelarGrafo(vertices, aristas);
}

export function agregarVerticeGrafo(grafo: Grafo): { readonly grafo: Grafo; readonly error?: string } {
  if (grafo.vertices.length >= letras.length) {
    return { grafo, error: `Máximo ${letras.length} vértices permitidos en la pizarra.` };
  }
  const usadas = new Set(grafo.vertices.map(v => v.etiqueta));
  const etiqueta = [...letras].find(letra => !usadas.has(letra));
  if (!etiqueta) {
    return { grafo, error: `Máximo ${letras.length} vértices permitidos en la pizarra.` };
  }
  const siguienteId = grafo.vertices.reduce((max, v) => Math.max(max, v.id), 0) + 1;

  let mejorX = 0;
  let mejorY = 0;
  if (grafo.vertices.length > 0) {
    let mejorDistancia = -1;
    const anillos: readonly [number, number][] = [[230, 150], [290, 195]];
    for (const [rx, ry] of anillos) {
      for (let paso = 0; paso < 24; paso += 1) {
        const angulo = -Math.PI / 2 + (2 * Math.PI * paso) / 24;
        const cx = Math.round(rx * Math.cos(angulo));
        const cy = Math.round(ry * Math.sin(angulo));
        let minDist = Infinity;
        for (const v of grafo.vertices) {
          minDist = Math.min(minDist, Math.hypot(v.x - cx, v.y - cy));
        }
        if (minDist > mejorDistancia) {
          mejorDistancia = minDist;
          mejorX = cx;
          mejorY = cy;
        }
      }
      if (mejorDistancia >= 85) break;
    }
  }

  const nuevo: VerticeGrafo = { id: siguienteId, etiqueta, x: mejorX, y: mejorY };
  return {
    grafo: reiniciarGrafo(congelarGrafo([...grafo.vertices, nuevo], grafo.aristas)),
  };
}

export function agregarAristaGrafo(
  grafo: Grafo,
  origenId: number,
  destinoId: number,
  peso: number,
): { readonly grafo: Grafo; readonly error?: string } {
  if (origenId === destinoId) {
    return { grafo, error: 'El origen y el destino deben ser vértices distintos.' };
  }
  const tieneOrigen = grafo.vertices.some(v => v.id === origenId);
  const tieneDestino = grafo.vertices.some(v => v.id === destinoId);
  if (!tieneOrigen || !tieneDestino) {
    return { grafo, error: 'Selecciona dos vértices válidos del grafo.' };
  }
  if (!Number.isInteger(peso) || peso < 1 || peso > 99) {
    return { grafo, error: 'El peso debe ser un entero entre 1 y 99.' };
  }
  const id = clavePar(origenId, destinoId);
  const existe = grafo.aristas.some(a => clavePar(a.origen, a.destino) === id);
  if (existe) {
    return { grafo, error: 'Ya existe una arista entre esos dos vértices.' };
  }

  const nueva: AristaGrafo = { id, origen: origenId, destino: destinoId, peso, estado: 'normal' };
  return {
    grafo: reiniciarGrafo(congelarGrafo(grafo.vertices, [...grafo.aristas, nueva])),
  };
}

export const moduloMST = Object.freeze({
  codigo: codigoMST,
  ejecutarPrim,
  ejecutarKruskal,
  reiniciarGrafo,
  generarAleatorio: generarGrafoAleatorioMST,
  agregarVertice: agregarVerticeGrafo,
  agregarArista: agregarAristaGrafo,
});

export type { AlgoritmoMST };
