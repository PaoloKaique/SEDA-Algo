import { memo, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { EjemploGrafoMST } from '../motores/ejemplos';
import { buscarDefinicionGlosario, PATRON_GLOSARIO } from '../motores/glosario';
import {
  esGrafo, esNodoB, type AlgoritmoMST, type Arbol, type ArbolB, type ArbolVisual,
  type EvaluacionPrediccion, type Nodo, type NodoB, type OrdenArbolB, type Paso,
  type PuntoDecision, type RespuestaPrediccion, type TipoRotacionAVL, type VerticeGrafo,
} from '../motores/tipos';

const tokensPython = /\b(def|while|if|else|elif|return|for|in|is|not|and|or|continue|break|lambda|None|True|False)\b|([A-Za-z_]\w*)(?=\()|(\b\d+\b)/g;

function colorear(linea: string) {
  const partes = [];
  let inicio = 0;
  for (const coincidencia of linea.matchAll(tokensPython)) {
    const indice = coincidencia.index;
    partes.push(linea.slice(inicio, indice));
    const clase = coincidencia[1] ? 'palabra' : coincidencia[2] ? 'funcion' : 'numero';
    partes.push(<span className={`sintaxis-${clase}`} key={indice}>{coincidencia[0]}</span>);
    inicio = indice + coincidencia[0].length;
  }
  partes.push(linea.slice(inicio) || ' ');
  return partes;
}

const LineaCodigo = memo(function LineaCodigo({ linea, numero, activa }: {
  linea: string; numero: number; activa: boolean;
}) {
  return <div className="linea-codigo" data-activa={activa} aria-current={activa ? 'step' : undefined}>
    <span className="numero-linea" aria-hidden="true">{numero}</span><code>{colorear(linea)}</code>
  </div>;
});

export function PanelCodigo({ codigo, titulo, linea }: {
  codigo: readonly string[]; titulo: string; linea?: number;
}) {
  const listado = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = listado.current;
    const activa = el?.querySelector<HTMLElement>('[data-activa="true"]');
    if (!el || !activa) return;
    const margen = 8;
    const arriba = activa.offsetTop;
    const abajo = arriba + activa.offsetHeight;
    if (arriba < el.scrollTop + margen) el.scrollTop = arriba - margen;
    else if (abajo > el.scrollTop + el.clientHeight - margen) el.scrollTop = abajo - el.clientHeight + margen;
  }, [codigo, linea]);

  return <section className="panel panel-codigo" aria-labelledby="titulo-codigo">
    <header className="cabecera-panel">
      <div><p className="rotulo">EN EJECUCIÓN</p><h2 id="titulo-codigo">{titulo || 'Código'}</h2></div>
      <span className="chip">Python</span>
    </header>
    {codigo.length > 0 ? <div className="listado-codigo" ref={listado} tabIndex={0} aria-label="Código Python">
      {codigo.map((texto, i) => <LineaCodigo key={i} linea={texto} numero={i + 1} activa={i + 1 === linea} />)}
    </div> : <p className="panel-vacio">Elige una operación para seguir su código línea por línea.</p>}
  </section>;
}

const TAMANO_BLOQUE = 100;

export function contarComparaciones(pasos: readonly Paso<ArbolVisual>[], indice: number): number {
  if (indice < 0 || pasos.length === 0) return 0;
  let total = 0;
  const limite = Math.min(indice, pasos.length - 1);
  for (let i = 0; i <= limite; i += 1) {
    if (pasos[i].tipo === 'comparar') total += 1;
  }
  return total;
}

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

function extraerVariables(
  paso: Paso<ArbolVisual> | undefined,
  pasos: readonly Paso<ArbolVisual>[],
  indice: number,
  orden?: OrdenArbolB,
): readonly { readonly nombre: string; readonly valor: string }[] {
  if (!paso) return [];
  const filas: { nombre: string; valor: string }[] = [];
  const { arbol, resaltados, auxiliarMST, tipo } = paso;

  if (esGrafo(arbol) || auxiliarMST) {
    if (auxiliarMST) {
      filas.push({ nombre: 'algoritmo', valor: auxiliarMST.algoritmo === 'prim' ? 'Prim' : 'Kruskal' });
      filas.push({ nombre: 'peso_acumulado', valor: String(auxiliarMST.costoTotal) });
    }
    if (esGrafo(arbol) && resaltados.aristaEnfoque) {
      const arista = arbol.aristas.find(a => a.id === resaltados.aristaEnfoque);
      if (arista) {
        const u = arbol.vertices.find(v => v.id === arista.origen)?.etiqueta ?? String(arista.origen);
        const v = arbol.vertices.find(v => v.id === arista.destino)?.etiqueta ?? String(arista.destino);
        filas.push({ nombre: 'arista', valor: `${u} − ${v} (w=${arista.peso})` });
      }
    }
    if (esGrafo(arbol) && resaltados.activo !== undefined) {
      const vertice = arbol.vertices.find(v => v.id === resaltados.activo);
      if (vertice) filas.push({ nombre: 'vertice', valor: vertice.etiqueta });
    }
    if (auxiliarMST?.algoritmo === 'prim') {
      filas.push({ nombre: 'heap_tam', valor: String(auxiliarMST.colaPrioridad?.length ?? 0) });
    } else if (auxiliarMST?.algoritmo === 'kruskal') {
      filas.push({ nombre: 'conjuntos_dsu', valor: String(auxiliarMST.conjuntos?.length ?? 0) });
    }
    filas.push({ nombre: 'accion', valor: tipo });
    return filas;
  }

  if (esNodoB(arbol)) {
    if (orden !== undefined) filas.push({ nombre: 'orden_m', valor: String(orden) });
    const idObjetivo = resaltados.desbalanceado
      ?? resaltados.encontrado
      ?? resaltados.pivote
      ?? resaltados.activo
      ?? resaltados.claveActiva?.[0]
      ?? resaltados.claveMediana?.[0];
    const nodoB = idObjetivo !== undefined ? buscarNodoB(arbol, idObjetivo) : null;
    if (nodoB) {
      filas.push({ nombre: 'nodo', valor: `[${nodoB.claves.join(', ')}]` });
      filas.push({ nombre: 'claves_nodo', valor: String(nodoB.claves.length) });
      filas.push({ nombre: 'altura_nodo', valor: String(nodoB.altura) });
    }
    if (resaltados.claveActiva) {
      const idx = resaltados.claveActiva[1];
      filas.push({ nombre: 'indice', valor: String(idx) });
      if (nodoB && nodoB.claves[idx] !== undefined) {
        filas.push({ nombre: 'clave', valor: String(nodoB.claves[idx]) });
      }
    }
    if (resaltados.clavePromovida !== undefined) {
      filas.push({ nombre: 'mediana_sube', valor: String(resaltados.clavePromovida) });
    }
    filas.push({ nombre: 'altura_arbol', valor: String(arbol.altura) });
    filas.push({ nombre: 'comparaciones', valor: String(contarComparaciones(pasos, indice)) });
    filas.push({ nombre: 'accion', valor: tipo });
    return filas;
  }

  const idObjetivo = resaltados.encontrado
    ?? resaltados.desbalanceado
    ?? resaltados.pivote
    ?? resaltados.activo
    ?? resaltados.aEliminar
    ?? resaltados.sucesor;
  const nodo = idObjetivo !== undefined ? buscarNodoBinario(arbol, idObjetivo) : null;
  if (nodo) {
    filas.push({ nombre: 'nodo', valor: String(nodo.valor) });
    filas.push({ nombre: 'altura', valor: String(nodo.altura) });
    filas.push({ nombre: 'fe', valor: `${nodo.factorEquilibrio > 0 ? '+' : ''}${nodo.factorEquilibrio}` });
  } else if (arbol) {
    filas.push({ nombre: 'raiz', valor: String(arbol.valor) });
    filas.push({ nombre: 'altura_arbol', valor: String(arbol.altura) });
  } else {
    filas.push({ nombre: 'nodo', valor: 'None' });
  }
  if (resaltados.rotacion) filas.push({ nombre: 'rotacion', valor: resaltados.rotacion });
  filas.push({ nombre: 'comparaciones', valor: String(contarComparaciones(pasos, indice)) });
  if (paso.pila.length > 0) filas.push({ nombre: 'pila_tam', valor: String(paso.pila.length) });
  filas.push({ nombre: 'accion', valor: tipo });
  return filas;
}

function TerminoGlosario({ termino, definicion }: { termino: string; definicion: string }) {
  const [coords, fijarCoords] = useState<{ x: number; y: number; abajo: boolean } | null>(null);

  function mostrar(el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    const abajo = rect.top < 96;
    const x = Math.min(window.innerWidth - 150, Math.max(150, rect.left + rect.width / 2));
    const y = abajo ? rect.bottom + 8 : rect.top - 8;
    fijarCoords({ x, y, abajo });
  }

  return (
    <span
      className="termino-glosario"
      tabIndex={0}
      onMouseEnter={e => mostrar(e.currentTarget)}
      onMouseLeave={() => fijarCoords(null)}
      onFocus={e => mostrar(e.currentTarget)}
      onBlur={() => fijarCoords(null)}
      style={{
        borderBottom: '1px dotted currentColor',
        cursor: 'help',
        color: '#7dd3fc',
      }}
    >
      {termino}
      {coords && (
        <span
          role="tooltip"
          style={{
            position: 'fixed',
            left: coords.x,
            top: coords.y,
            transform: coords.abajo ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
            zIndex: 1000,
            width: 'max-content',
            maxWidth: '280px',
            padding: '8px 10px',
            borderRadius: '8px',
            backgroundColor: '#0f172a',
            border: '1px solid rgba(125, 211, 252, 0.35)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
            color: '#e2e8f0',
            fontSize: '0.78rem',
            lineHeight: 1.4,
            fontWeight: 400,
            pointerEvents: 'none',
            textAlign: 'left',
            whiteSpace: 'normal',
          }}
        >
          <strong style={{ display: 'block', color: '#7dd3fc', marginBottom: '2px', fontSize: '0.75rem' }}>
            {termino}
          </strong>
          {definicion}
        </span>
      )}
    </span>
  );
}

function resaltarGlosario(texto: string): ReactNode {
  const partes: ReactNode[] = [];
  let inicio = 0;
  for (const coincidencia of texto.matchAll(PATRON_GLOSARIO)) {
    const indice = coincidencia.index ?? 0;
    if (indice > inicio) partes.push(texto.slice(inicio, indice));
    const termino = coincidencia[0];
    const definicion = buscarDefinicionGlosario(termino);
    if (definicion) {
      partes.push(<TerminoGlosario key={`${indice}-${termino}`} termino={termino} definicion={definicion} />);
    } else {
      partes.push(termino);
    }
    inicio = indice + termino.length;
  }
  if (inicio < texto.length) partes.push(texto.slice(inicio));
  return partes.length > 0 ? partes : texto;
}

export function PanelExplicacion({ pasos, indice, alSaltar, mensajeVacio, orden }: {
  pasos: readonly Paso<ArbolVisual>[]; indice: number; alSaltar: (indice: number) => void;
  mensajeVacio?: string; orden?: OrdenArbolB;
}) {
  const [vista, fijarVista] = useState<'explicacion' | 'historial' | 'variables'>('explicacion');
  const [paginaManual, fijarPagina] = useState<{ pasos: readonly Paso<ArbolVisual>[]; bloque: number } | null>(null);
  const paso = pasos[indice];
  const historial = vista === 'historial';
  const bloqueActivo = Math.max(0, Math.floor(indice / TAMANO_BLOQUE));
  const totalBloques = Math.max(1, Math.ceil(pasos.length / TAMANO_BLOQUE));
  const bloque = paginaManual?.pasos === pasos ? paginaManual.bloque : bloqueActivo;
  const inicio = bloque * TAMANO_BLOQUE;
  const lista = useRef<HTMLOListElement>(null);
  const variables = useMemo(
    () => (vista === 'variables' ? extraerVariables(paso, pasos, indice, orden) : []),
    [vista, paso, pasos, indice, orden],
  );

  useLayoutEffect(() => {
    const el = lista.current;
    const activo = el?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!el || !activo) return;
    const arriba = activo.offsetTop;
    if (arriba < el.scrollTop || arriba + activo.offsetHeight > el.scrollTop + el.clientHeight) {
      el.scrollTop = arriba - el.clientHeight / 3;
    }
  }, [historial, indice, pasos, bloque]);

  return <section className="panel panel-explicacion" aria-label="Explicación, historial y variables">
    <div className="pestanas" role="group" aria-label="Vista del panel">
      <button type="button" aria-pressed={vista === 'explicacion'} onClick={() => fijarVista('explicacion')}>Explicación</button>
      <button type="button" aria-pressed={vista === 'historial'} onClick={() => { fijarPagina(null); fijarVista('historial'); }}>Historial</button>
      <button type="button" aria-pressed={vista === 'variables'} onClick={() => fijarVista('variables')}>Variables</button>
    </div>
    {vista === 'variables' ? (
      variables.length > 0 ? <div className="variables-envoltura">
        <table className="tabla-variables" aria-label="Variables del paso actual">
          <thead><tr><th scope="col">Variable</th><th scope="col">Valor</th></tr></thead>
          <tbody>
            {variables.map(({ nombre, valor }) => <tr key={nombre}><td><code>{nombre}</code></td><td>{valor}</td></tr>)}
          </tbody>
        </table>
      </div> : <p className="panel-vacio">Ejecuta una operación para inspeccionar sus variables paso a paso.</p>
    ) : historial && pasos.length > 0 ? <>
      {totalBloques > 1 && <div className="paginas-historial">
        <button onClick={() => fijarPagina({ pasos, bloque: bloque - 1 })} disabled={bloque === 0} aria-label="Página anterior del historial">‹</button>
        <span>{inicio + 1}–{Math.min(inicio + TAMANO_BLOQUE, pasos.length)} de {pasos.length}</span>
        <button onClick={() => fijarPagina({ pasos, bloque: bloque + 1 })} disabled={bloque + 1 === totalBloques} aria-label="Página siguiente del historial">›</button>
      </div>}
      <ol className="historial" ref={lista}>
        {pasos.slice(inicio, inicio + TAMANO_BLOQUE).map((entrada, i) => <li key={inicio + i}>
          <button aria-current={inicio + i === indice ? 'step' : undefined} onClick={() => {
            alSaltar(inicio + i);
            fijarPagina(null);
          }}>
            <span>{inicio + i + 1}</span>{entrada.mensaje}
          </button>
        </li>)}
      </ol>
    </> : <div className="explicacion">
      {paso && !historial && <p className="rotulo">PASO {indice + 1} DE {pasos.length}</p>}
      <p aria-live="polite">{historial
        ? 'Todavía no hay pasos en el historial.'
        : resaltarGlosario(paso?.mensaje ?? mensajeVacio ?? 'Inserta, busca o elimina un valor. Aquí podrás leer lo que ocurre en cada paso.')}</p>
    </div>}
  </section>;
}

export function PilaLlamadas({ paso, esCola }: { paso: Paso<ArbolVisual>; esCola: boolean }) {
  const marcos = paso.pila;
  const salida = paso.salida ?? [];
  return <aside className="recorrido-flotante" aria-label={esCola ? 'Cola y salida del recorrido' : 'Pila y salida del recorrido'}>
    <p className="rotulo">{esCola ? 'COLA' : 'PILA DE LLAMADAS'}</p>
    <div className="fichas" aria-label={esCola ? 'Frente de la cola primero' : 'Cima de la pila primero'}>
      {marcos.length === 0 ? <span className="sin-fichas">Vacía</span> : marcos.map(({ id, valor }, i) =>
        <span className="ficha" key={id} data-primero={i === 0}>{valor}</span>)}
    </div>
    <p className="rotulo salida-rotulo">SALIDA</p>
    <div className="fichas salida-fichas" aria-label="Valores emitidos">
      {salida.length === 0 ? <span className="sin-fichas">Aún sin valores</span> : salida.map(valor =>
        <span className="ficha ficha-salida" key={valor}>{valor}</span>)}
    </div>
  </aside>;
}

const ordenesB: readonly OrdenArbolB[] = [3, 4, 5];

export function ControlesOperarArbolB({
  orden,
  entrada,
  error,
  reproduciendo,
  estadoPasado,
  puedeLimpiar,
  puedeCompartir,
  alCambiarOrden,
  alCambiarEntrada,
  alInsertar,
  alBuscar,
  alEjemplo,
  alLimpiar,
  alCompartir,
}: {
  orden: OrdenArbolB;
  entrada: string;
  error: string;
  reproduciendo: boolean;
  estadoPasado: boolean;
  puedeLimpiar: boolean;
  puedeCompartir?: boolean;
  alCambiarOrden: (orden: OrdenArbolB) => void;
  alCambiarEntrada: (valor: string) => void;
  alInsertar: () => void;
  alBuscar: () => void;
  alEjemplo: () => void;
  alLimpiar: () => void;
  alCompartir?: () => void;
}) {
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    alInsertar();
  }

  return <section className="grupo-control">
    <div className="titulo-grupo"><span className="rotulo">OPERAR</span>
      {estadoPasado && <span className="paso-previo" title="La próxima operación parte del resultado final.">Vista de un paso anterior</span>}
    </div>
    <form className="fila-control" onSubmit={enviar} noValidate>
      <select aria-label="Orden m del Árbol B" title="Orden m del Árbol B (reinicia el árbol al cambiar)"
        value={orden} onChange={evento => alCambiarOrden(Number(evento.target.value) as OrdenArbolB)}>
        {ordenesB.map(m => <option key={m} value={m}>m = {m}</option>)}
      </select>
      <input aria-label="Valor entero" aria-invalid={!!error} aria-describedby={error ? 'error-valor' : undefined}
        value={entrada} onChange={evento => alCambiarEntrada(evento.target.value)}
        placeholder="Valor" inputMode="text" autoComplete="off" maxLength={12} />
      <button type="submit" className={reproduciendo ? '' : 'principal'}>Insertar</button>
      <button type="button" onClick={alBuscar}>Buscar</button>
    </form>
    <div className="fila-secundaria">
      {error ? <span id="error-valor" className="error" role="alert">{error}</span> : <>
        <button type="button" onClick={alEjemplo} title="Carga un Árbol B de ejemplo para el orden seleccionado">Ejemplo</button>
        <button type="button" onClick={alLimpiar} disabled={!puedeLimpiar}>Limpiar</button>
        {alCompartir && (
          <button type="button" onClick={alCompartir} disabled={!puedeCompartir} title="Copia un enlace con el módulo y los valores actuales">
            Compartir
          </button>
        )}
      </>}
    </div>
  </section>;
}

export function PanelPropiedadesArbolB({ orden }: { orden: OrdenArbolB }) {
  const maxClaves = orden - 1;
  const minClaves = Math.ceil(orden / 2) - 1;
  return <section className="grupo-control grupo-recorrer" aria-label="Propiedades del Árbol B">
    <p className="rotulo">PROPIEDADES (ORDEN m = {orden})</p>
    <div className="propiedades-b">
      <span>Máx. claves: {maxClaves}</span>
      <span>Mín. claves: {minClaves}</span>
      <span>Máx. hijos: {orden}</span>
      <span>Split: {orden} claves</span>
    </div>
  </section>;
}

export function ControlesOperarMST({
  algoritmo,
  ejemplos,
  ejemploId,
  vertices,
  inicioId,
  error,
  reproduciendo,
  estadoPasado,
  puedeReiniciar,
  alSeleccionarEjemplo,
  alAleatorio,
  alCambiarInicio,
  alEjecutar,
  alAgregarVertice,
  alLimpiarMarcas,
}: {
  algoritmo: AlgoritmoMST;
  ejemplos: readonly EjemploGrafoMST[];
  ejemploId: string;
  vertices: readonly VerticeGrafo[];
  inicioId: number;
  error: string;
  reproduciendo: boolean;
  estadoPasado: boolean;
  puedeReiniciar: boolean;
  alSeleccionarEjemplo: (id: string) => void;
  alAleatorio: () => void;
  alCambiarInicio: (id: number) => void;
  alEjecutar: () => void;
  alAgregarVertice: () => void;
  alLimpiarMarcas: () => void;
}) {
  const esPredefinido = ejemplos.some(e => e.id === ejemploId);
  return <section className="grupo-control">
    <div className="titulo-grupo"><span className="rotulo">OPERAR</span>
      {estadoPasado && <span className="paso-previo" title="La próxima operación parte del grafo actual.">Vista de un paso anterior</span>}
    </div>
    <div className="fila-control">
      <select className="select-ejemplo" aria-label="Grafo predefinido"
        value={esPredefinido ? ejemploId : 'personalizado'}
        onChange={evento => alSeleccionarEjemplo(evento.target.value)}>
        {ejemplos.map(ejemplo => <option key={ejemplo.id} value={ejemplo.id}>{ejemplo.nombre}</option>)}
        {!esPredefinido && <option value="personalizado" disabled>Personalizado</option>}
      </select>
      <button type="button" onClick={alAleatorio} title="Generar grafo conexo aleatorio">Aleatorio</button>
      {algoritmo === 'prim' && (
        <select aria-label="Vértice inicial" title="Vértice inicial para Prim"
          value={vertices.some(v => v.id === inicioId) ? inicioId : (vertices[0]?.id ?? '')}
          onChange={evento => alCambiarInicio(Number(evento.target.value))}
          disabled={vertices.length === 0}>
          {vertices.map(v => <option key={v.id} value={v.id}>Inicio: {v.etiqueta}</option>)}
        </select>
      )}
      <button type="button" className={reproduciendo ? '' : 'principal'} onClick={alEjecutar}
        disabled={vertices.length === 0}>
        Ejecutar {algoritmo === 'prim' ? 'Prim' : 'Kruskal'}
      </button>
    </div>
    <div className="fila-secundaria">
      {error ? <span id="error-valor" className="error" role="alert">{error}</span> : <>
        <button type="button" onClick={alAgregarVertice} title="Añadir un nuevo vértice al grafo">+ Nodo</button>
        <button type="button" onClick={alLimpiarMarcas} disabled={!puedeReiniciar}>Reiniciar</button>
      </>}
    </div>
  </section>;
}

export function PanelEditarAristaMST({
  vertices,
  errorArista,
  alLimpiarError,
  alAgregarArista,
}: {
  vertices: readonly VerticeGrafo[];
  errorArista: string;
  alLimpiarError: () => void;
  alAgregarArista: (origenId: number, destinoId: number, pesoTexto: string) => boolean;
}) {
  const [origen, fijarOrigen] = useState<number>(() => vertices[0]?.id ?? 1);
  const [destino, fijarDestino] = useState<number>(() => vertices[1]?.id ?? vertices[0]?.id ?? 2);
  const [peso, fijarPeso] = useState('');

  const origenValido = vertices.some(v => v.id === origen) ? origen : (vertices[0]?.id ?? 0);
  const destinoValido = vertices.some(v => v.id === destino)
    ? destino
    : (vertices.find(v => v.id !== origenValido)?.id ?? vertices[0]?.id ?? 0);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (vertices.length < 2) return;
    if (alAgregarArista(origenValido, destinoValido, peso)) {
      fijarPeso('');
    }
  }

  return <section className="grupo-control grupo-recorrer" aria-label="Añadir arista ponderada">
    <p className="rotulo">AÑADIR ARISTA</p>
    <form className="fila-control fila-arista" onSubmit={enviar} noValidate>
      <select aria-label="Vértice origen" value={origenValido || ''} disabled={vertices.length < 2}
        onChange={evento => { fijarOrigen(Number(evento.target.value)); alLimpiarError(); }}>
        {vertices.map(v => <option key={v.id} value={v.id}>{v.etiqueta}</option>)}
      </select>
      <select aria-label="Vértice destino" value={destinoValido || ''} disabled={vertices.length < 2}
        onChange={evento => { fijarDestino(Number(evento.target.value)); alLimpiarError(); }}>
        {vertices.map(v => <option key={v.id} value={v.id}>{v.etiqueta}</option>)}
      </select>
      <input aria-label="Peso de la arista" aria-invalid={!!errorArista}
        aria-describedby={errorArista ? 'error-arista' : undefined}
        value={peso} onChange={evento => { fijarPeso(evento.target.value); alLimpiarError(); }}
        placeholder="Peso" inputMode="numeric" autoComplete="off" maxLength={3}
        disabled={vertices.length < 2} />
      <button type="submit" disabled={vertices.length < 2}>+ Arista</button>
    </form>
    <div className="fila-secundaria">
      {errorArista
        ? <span id="error-arista" className="error" role="alert">{errorArista}</span>
        : <span className="ayuda-mst">Peso entero entre 1 y 99</span>}
    </div>
  </section>;
}

const OPCIONES_ROTACION: readonly { readonly id: TipoRotacionAVL; readonly titulo: string }[] = [
  { id: 'LL', titulo: 'Rotación simple derecha (LL)' },
  { id: 'RR', titulo: 'Rotación simple izquierda (RR)' },
  { id: 'LR', titulo: 'Rotación doble izquierda-derecha (LR)' },
  { id: 'RL', titulo: 'Rotación doble derecha-izquierda (RL)' },
];

const OPCIONES_ARISTA_KRUSKAL: readonly { readonly id: 'aceptar' | 'descartar'; readonly etiqueta: string; readonly titulo: string }[] = [
  { id: 'aceptar', etiqueta: '✓ Aceptar (MST)', titulo: 'Añadir esta arista al árbol de expansión mínima' },
  { id: 'descartar', etiqueta: '✕ Descartar (ciclo)', titulo: 'Descartar esta arista porque cierra un ciclo' },
];

function estadoOpcionPrediccion(
  evaluacion: EvaluacionPrediccion | null,
  esCorrecta: boolean,
  fueElegida: boolean,
): 'correcto' | 'incorrecto' | undefined {
  if (!evaluacion) return undefined;
  if (esCorrecta) return 'correcto';
  if (fueElegida) return 'incorrecto';
  return undefined;
}

export function BannerPrediccion({
  decision,
  respuesta,
  evaluacion,
  alResponder,
  alContinuar,
}: {
  decision: PuntoDecision;
  respuesta: RespuestaPrediccion | null;
  evaluacion: EvaluacionPrediccion | null;
  alResponder: (respuesta: RespuestaPrediccion) => void;
  alContinuar: () => void;
}) {
  const resultado = evaluacion ? (evaluacion.correcta ? 'correcto' : 'incorrecto') : 'pendiente';
  const etiquetaEstado = evaluacion ? (evaluacion.correcta ? '✓ Acierto' : '✕ Error') : 'MODO PREDECIR';

  let pregunta: string;
  if (decision.clase === 'rotacion') {
    const feTexto = decision.fe > 0 ? `+${decision.fe}` : decision.fe < 0 ? `−${Math.abs(decision.fe)}` : '0';
    pregunta = `¿Qué rotación necesita el nodo ${decision.valorNodo} (FE = ${feTexto})?`;
  } else if (decision.clase === 'aristaKruskal') {
    pregunta = `Evaluando ${decision.origen} − ${decision.destino} (peso ${decision.peso}): ¿se acepta en el MST o se descarta por ciclo?`;
  } else if (decision.clase === 'aristaPrim') {
    pregunta = `Extraída ${decision.origen} − ${decision.destino} (peso ${decision.peso}): ¿se acepta en el MST o se descarta por ciclo?`;
  } else if (decision.clase === 'descensoB') {
    const sujeto = decision.valorBuscado !== null
      ? `Buscando ${decision.valorBuscado} en [${decision.clavesNodo.join(', ')}]`
      : `En el nodo [${decision.clavesNodo.join(', ')}]`;
    pregunta = `${sujeto}: haz clic en el subárbol hijo al que bajará o elige:`;
  } else if (decision.clase === 'divisionB') {
    pregunta = `Desbordamiento en [${decision.claves.join(', ')}] (${decision.claves.length} claves): ¿qué clave mediana sube ${decision.esRaiz ? 'como nueva raíz' : 'al padre'} al dividir?`;
  } else {
    const tieneHijos = decision.hijoIzqId !== undefined || decision.hijoDerId !== undefined;
    const sujeto = decision.valorBuscado !== null
      ? `Comparando ${decision.valorBuscado} con ${decision.valorNodo}`
      : `En el nodo ${decision.valorNodo}`;
    pregunta = tieneHijos
      ? `${sujeto}: haz clic en el siguiente nodo al que bajará o elige:`
      : `${sujeto}: ¿por qué lado continúa?`;
  }

  return (
    <div
      className="banner-predecir"
      role="region"
      aria-label="Modo Predecir"
      data-resultado={resultado}
      data-clase={decision.clase}
      onPointerDown={evento => evento.stopPropagation()}
    >
      <div className="banner-predecir__cabecera">
        <span className="banner-predecir__etiqueta">{etiquetaEstado}</span>
        <p className="banner-predecir__pregunta">{pregunta}</p>
      </div>
      <div className="banner-predecir__opciones">
        {decision.clase === 'rotacion'
          ? OPCIONES_ROTACION.map(opcion => {
              const elegida = respuesta?.clase === 'rotacion' && respuesta.rotacion === opcion.id;
              return (
                <button
                  key={opcion.id}
                  type="button"
                  title={opcion.titulo}
                  disabled={evaluacion !== null}
                  data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === opcion.id, elegida)}
                  onClick={() => alResponder({ clase: 'rotacion', rotacion: opcion.id })}
                >
                  {opcion.id}
                </button>
              );
            })
          : decision.clase === 'aristaKruskal'
            ? OPCIONES_ARISTA_KRUSKAL.map(opcion => {
                const elegida = respuesta?.clase === 'aristaKruskal' && respuesta.decision === opcion.id;
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    title={opcion.titulo}
                    disabled={evaluacion !== null}
                    data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === opcion.id, elegida)}
                    onClick={() => alResponder({ clase: 'aristaKruskal', decision: opcion.id })}
                  >
                    {opcion.etiqueta}
                  </button>
                );
              })
            : decision.clase === 'aristaPrim'
              ? ([
                  {
                    id: 'aceptar' as const,
                    etiqueta: `✓ Aceptar (conectar ${decision.destino})`,
                    titulo: `Añadir ${decision.origen} − ${decision.destino} al MST`,
                  },
                  {
                    id: 'descartar' as const,
                    etiqueta: `✕ Descartar (${decision.destino} ya visitado)`,
                    titulo: `Descartar ${decision.origen} − ${decision.destino} porque ${decision.destino} ya pertenece al MST`,
                  },
                ]).map(opcion => {
                  const elegida = respuesta?.clase === 'aristaPrim' && respuesta.decision === opcion.id;
                  return (
                    <button
                      key={opcion.id}
                      type="button"
                      title={opcion.titulo}
                      disabled={evaluacion !== null}
                      data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === opcion.id, elegida)}
                      onClick={() => alResponder({ clase: 'aristaPrim', decision: opcion.id })}
                    >
                      {opcion.etiqueta}
                    </button>
                  );
                })
              : decision.clase === 'descensoB'
                ? decision.hijos.map(opcion => {
                    const elegida = respuesta?.clase === 'descensoB' && respuesta.indiceHijo === opcion.indice;
                    return (
                      <button
                        key={opcion.nodoId}
                        type="button"
                        title={`Subárbol hijo #${opcion.indice + 1}: [${opcion.claves.join(', ')}]`}
                        disabled={evaluacion !== null}
                        data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === opcion.indice, elegida)}
                        onClick={() => alResponder({ clase: 'descensoB', indiceHijo: opcion.indice })}
                      >
                        {opcion.rango} · [{opcion.claves.join(', ')}]
                      </button>
                    );
                  })
                : decision.clase === 'divisionB'
                  ? decision.claves.map(clave => {
                      const elegida = respuesta?.clase === 'divisionB' && respuesta.claveMediana === clave;
                      return (
                        <button
                          key={clave}
                          type="button"
                          title={`Promover la clave ${clave} al dividir el nodo`}
                          disabled={evaluacion !== null}
                          data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === clave, elegida)}
                          onClick={() => alResponder({ clase: 'divisionB', claveMediana: clave })}
                        >
                          ↑ {clave}
                        </button>
                      );
                    })
                  : ([
                { direccion: 'izq' as const, etiqueta: `← Izquierda (${decision.hijoIzqValor ?? 'vacío'})` },
                { direccion: 'der' as const, etiqueta: `Derecha (${decision.hijoDerValor ?? 'vacío'}) →` },
              ]).map(opcion => {
                const elegida = respuesta?.clase === 'descenso' && respuesta.direccion === opcion.direccion;
                return (
                  <button
                    key={opcion.direccion}
                    type="button"
                    disabled={evaluacion !== null}
                    data-estado-opcion={estadoOpcionPrediccion(evaluacion, decision.correcto === opcion.direccion, elegida)}
                    onClick={() => alResponder({ clase: 'descenso', direccion: opcion.direccion })}
                  >
                    {opcion.etiqueta}
                  </button>
                );
              })}
      </div>
      {evaluacion && (
        <div className="banner-predecir__pie">
          <p className="banner-predecir__feedback" aria-live="polite">{evaluacion.explicacion}</p>
          <button type="button" className="banner-predecir__continuar" onClick={alContinuar}>
            Continuar →
          </button>
        </div>
      )}
    </div>
  );
}
