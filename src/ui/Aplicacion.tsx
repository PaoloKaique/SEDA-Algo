import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { buscarABB, crearABB, eliminarABB, insertarABB, type EstadoABB, type ResultadoABB } from '../motores/abb';
import type { EstadoArbolB, moduloArbolB as ModuloArbolBTipo } from '../motores/arbolB';
import { codigoABB } from '../motores/codigo/abb';
import { cargarEjemplo, codigoOrdenados, grafosEjemploMST, simularOrdenados } from '../motores/ejemplos';
import { prepararPasos, type PasoConLayout } from '../motores/layout';
import type { moduloMST as ModuloMSTTipo } from '../motores/mst';
import { codigoRecorridos, nombresRecorridos, recorrer, type Recorrido } from '../motores/recorridos';
import {
  detectarPuntoDecision, evaluarPrediccion, type AlgoritmoMST, type Arbol, type ArbolB,
  type ArbolVisual, type EvaluacionPrediccion, type Grafo, type OrdenArbolB, type RespuestaPrediccion,
} from '../motores/tipos';
import { VELOCIDADES, type Velocidad } from '../reproductor/reproductor';
import { useReproductor } from '../reproductor/useReproductor';
import {
  BannerPrediccion, contarComparaciones, ControlesOperarArbolB, ControlesOperarMST, PanelCodigo,
  PanelEditarAristaMST, PanelExplicacion, PanelPropiedadesArbolB, PilaLlamadas,
} from './Paneles';
import { Pizarra, TarjetaAuxiliarMST } from './Pizarra';

type Tema = 'claro' | 'oscuro';
type Operacion = 'insertar' | 'buscar' | 'eliminar';

type IdModuloBinario = 'abb' | 'avl';
type IdModulo = IdModuloBinario | 'arbolB' | AlgoritmoMST;
interface Modulo {
  readonly id: IdModuloBinario;
  readonly nombre: string;
  readonly codigo: Readonly<Record<Operacion, readonly string[]>>;
  readonly insertar: (estado: EstadoABB, valor: number) => ResultadoABB;
  readonly buscar: (estado: EstadoABB, valor: number) => ResultadoABB;
  readonly eliminar: (estado: EstadoABB, valor: number) => ResultadoABB;
  readonly ejemplo: (id: number) => EstadoABB;
  readonly demostracion: (id: number) => ResultadoABB;
  readonly tituloDemo: string;
}

const moduloABB: Modulo = {
  id: 'abb', nombre: 'Árbol binario de búsqueda', codigo: codigoABB,
  insertar: insertarABB, buscar: buscarABB, eliminar: eliminarABB,
  ejemplo: cargarEjemplo, demostracion: simularOrdenados, tituloDemo: 'Datos ordenados',
};

const acciones: Readonly<Record<Operacion, string>> = {
  insertar: 'Insertar', buscar: 'Buscar', eliminar: 'Eliminar',
};

const codigoVacio: readonly string[] = Object.freeze([]);

function leerTemaInicial(): Tema {
  try {
    const guardado = localStorage.getItem('bosquejo-tema');
    if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  } catch {
    // Sin acceso a localStorage; se usa el tema base claro pastel.
  }
  return 'claro';
}

function useTema() {
  const [tema, fijarTema] = useState<Tema>(leerTemaInicial);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  const alternarTema = useCallback(() => {
    fijarTema(actual => {
      const siguiente: Tema = actual === 'claro' ? 'oscuro' : 'claro';
      try {
        localStorage.setItem('bosquejo-tema', siguiente);
      } catch {
        // El tema se conserva en memoria durante la sesión.
      }
      return siguiente;
    });
  }, []);

  return { tema, alternarTema };
}

function Icono({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

const arbolIcono = <><path d="m10.3 8-4.5 6.5m7.9-6.5 4.5 6.5" /><circle cx="12" cy="6" r="2.5" />
  <circle cx="5" cy="17" r="2.5" /><circle cx="19" cy="17" r="2.5" /></>;

function IconoTema({ tema }: { tema: Tema }) {
  return tema === 'claro'
    ? <path d="M20 15.1A8 8 0 0 1 9 4a8 8 0 1 0 11 11.1Z" />
    : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>;
}

function BarraLateral({ tema, alternarTema, actual, alCambiar }: {
  tema: Tema; alternarTema: () => void; actual: IdModulo; alCambiar: (id: IdModulo) => void;
}) {
  const etiquetaTema = tema === 'claro' ? 'Activar modo oscuro índigo' : 'Activar modo claro pastel';
  return <>
    <div className="carril-lateral">
      <nav className="barra-lateral" aria-label="Módulos del simulador">
        <div className="marca-lateral"><div className="isotipo" aria-hidden="true">B</div><strong>Bosquejo</strong></div>
        <div className="barra-lateral__lista">
          <button className="modulo" aria-current={actual === 'abb' ? 'page' : undefined} aria-label="Árbol BB"
            onClick={() => alCambiar('abb')}>
            <Icono>{arbolIcono}</Icono>
            <span className="modulo__texto">Árbol BB</span>
            <span className="modulo__indice" aria-hidden="true">01</span>
          </button>
          <button className="modulo" aria-current={actual === 'avl' ? 'page' : undefined} aria-label="Árbol AVL"
            onClick={() => alCambiar('avl')}>
            <Icono><path d="M12 3v3m-8 4h16M7 10l-4 7h8l-4-7m10 0-4 7h8l-4-7M12 7v13m-4 1h8" /></Icono>
            <span className="modulo__texto">Árbol AVL</span>
            <span className="modulo__indice" aria-hidden="true">02</span>
          </button>
          <button className="modulo" aria-current={actual === 'arbolB' ? 'page' : undefined} aria-label="Árbol B"
            onClick={() => alCambiar('arbolB')}>
            <Icono><path d="M5 7h14v5H5zM3 16h6v4H3zm12 0h6v4h-6zM12 12v2H6v2m6-2h6v2" /></Icono>
            <span className="modulo__texto">Árbol B</span>
            <span className="modulo__indice" aria-hidden="true">03</span>
          </button>
          <button className="modulo" aria-current={actual === 'prim' ? 'page' : undefined} aria-label="Prim"
            onClick={() => alCambiar('prim')}>
            <Icono><path d="m5 17 7-11 7 11M5 17h14" /><circle cx="12" cy="6" r="2" /><circle cx="5" cy="17" r="2" /><circle cx="19" cy="17" r="2" /></Icono>
            <span className="modulo__texto">Prim</span>
            <span className="modulo__indice" aria-hidden="true">04</span>
          </button>
          <button className="modulo" aria-current={actual === 'kruskal' ? 'page' : undefined} aria-label="Kruskal"
            onClick={() => alCambiar('kruskal')}>
            <Icono><path d="m5 8 14 9M5 8l14-1M5 8v10" /><circle cx="5" cy="8" r="2" /><circle cx="19" cy="7" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="19" cy="17" r="2" /></Icono>
            <span className="modulo__texto">Kruskal</span>
            <span className="modulo__indice" aria-hidden="true">05</span>
          </button>
          <button type="button" className="modulo tema" onClick={alternarTema} aria-label={etiquetaTema} title={etiquetaTema}>
            <Icono><IconoTema tema={tema} /></Icono>
            <span className="modulo__texto">{tema === 'claro' ? 'Modo oscuro' : 'Modo claro'}</span>
          </button>
        </div>
      </nav>
      <div className="sombra-lateral" aria-hidden="true" />
    </div>
  </>;
}

interface EstadoVistaMST {
  readonly grafo: Grafo;
  readonly ejemploId: string;
  readonly inicioId: number;
}

function crearEstadoInicialMST(): Record<AlgoritmoMST, EstadoVistaMST> {
  const base = grafosEjemploMST[0];
  const inicial: EstadoVistaMST = {
    grafo: base.grafo,
    ejemploId: base.id,
    inicioId: base.grafo.vertices[0]?.id ?? 1,
  };
  return { prim: inicial, kruskal: inicial };
}

function extraerSecuenciaBinario(arbol: Arbol): number[] {
  if (!arbol) return [];
  const valores: number[] = [];
  const cola: NonNullable<Arbol>[] = [arbol];
  for (let i = 0; i < cola.length; i += 1) {
    const actual = cola[i];
    valores.push(actual.valor);
    if (actual.izq) cola.push(actual.izq);
    if (actual.der) cola.push(actual.der);
  }
  return valores;
}

function extraerSecuenciaArbolB(arbol: ArbolB): number[] {
  if (!arbol) return [];
  const valores: number[] = [];
  const cola: NonNullable<ArbolB>[] = [arbol];
  for (let i = 0; i < cola.length; i += 1) {
    const actual = cola[i];
    valores.push(...actual.claves);
    for (const hijo of actual.hijos) cola.push(hijo);
  }
  return valores;
}

function parsearSecuenciaURL(param: string | null): number[] {
  if (!param) return [];
  const valores: number[] = [];
  for (const parte of param.split(',')) {
    const texto = parte.trim();
    if (!/^[+-]?\d+$/.test(texto)) continue;
    const numero = Number(texto);
    if (Number.isInteger(numero) && numero >= -999 && numero <= 999) {
      valores.push(numero);
    }
  }
  return valores;
}

async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Se usa respaldo con textarea si Clipboard API falla o no está disponible.
  }
  try {
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function Aplicacion() {
  const { tema, alternarTema } = useTema();
  const [idActual, fijarIdActual] = useState<IdModulo>('abb');
  const [modulo, fijarModulo] = useState<Modulo>(moduloABB);
  const [moduloB, fijarModuloB] = useState<typeof ModuloArbolBTipo | null>(null);
  const [moduloMST, fijarModuloMST] = useState<typeof ModuloMSTTipo | null>(null);
  const [estados, fijarEstados] = useState(() => ({ abb: crearABB(), avl: crearABB() }));
  const [estadoB, fijarEstadoB] = useState<EstadoArbolB>(() => Object.freeze({ arbol: null, orden: 3, siguienteId: 1 }));
  const [estadosMST, fijarEstadosMST] = useState<Record<AlgoritmoMST, EstadoVistaMST>>(crearEstadoInicialMST);
  const [contadorAleatorio, fijarContadorAleatorio] = useState(0);
  const solicitud = useRef(0);
  const estado = estados[modulo.id];
  const [entrada, fijarEntrada] = useState('');
  const [error, fijarError] = useState('');
  const [errorArista, fijarErrorArista] = useState('');
  const [modoClase, fijarModoClase] = useState(false);
  const [avisoCompartir, fijarAvisoCompartir] = useState('');
  const temporizadorAviso = useRef<number | null>(null);
  const [contenido, fijarContenido] = useState<{ codigo: readonly string[]; titulo: string; recorrido?: Recorrido }>({
    codigo: codigoVacio, titulo: '',
  });
  const esArbolB = idActual === 'arbolB';
  const esMST = idActual === 'prim' || idActual === 'kruskal';
  const algoritmoMST: AlgoritmoMST | undefined = esMST ? idActual : undefined;
  const estadoMST = algoritmoMST ? estadosMST[algoritmoMST] : undefined;

  const [modoPredecir, fijarModoPredecir] = useState(false);
  const [prediccion, fijarPrediccion] = useState<{
    pasos: readonly PasoConLayout<ArbolVisual>[];
    indice: number;
    respuesta: RespuestaPrediccion;
    evaluacion: EvaluacionPrediccion;
  } | null>(null);
  const [resueltos, fijarResueltos] = useState<{
    pasos: readonly PasoConLayout<ArbolVisual>[];
    indices: ReadonlySet<number>;
  }>(() => ({ pasos: [], indices: new Set() }));

  const debePausar = useCallback((pasos: readonly PasoConLayout<ArbolVisual>[], indice: number) => {
    if (!modoPredecir) return false;
    if (resueltos.pasos === pasos && resueltos.indices.has(indice)) return false;
    return detectarPuntoDecision(pasos, indice) !== null;
  }, [modoPredecir, resueltos]);

  const reproductor = useReproductor<PasoConLayout<ArbolVisual>>({ debePausar });
  const paso = reproductor.pasoActual;
  const arbolActual: ArbolVisual = paso
    ? paso.arbol
    : (estadoMST ? estadoMST.grafo : esArbolB ? estadoB.arbol : estado.arbol);
  const { anterior, siguiente, alternar, avanzarYReanudar } = reproductor;

  const decisionActual = modoPredecir
    ? detectarPuntoDecision(reproductor.pasos, reproductor.indice)
    : null;
  const yaResuelto = resueltos.pasos === reproductor.pasos && resueltos.indices.has(reproductor.indice);
  const prediccionActiva = prediccion
    && prediccion.pasos === reproductor.pasos
    && prediccion.indice === reproductor.indice
    ? prediccion
    : null;
  const mostrarBannerPredecir = Boolean(decisionActual && (!yaResuelto || prediccionActiva));
  const candidatosB = useMemo(
    () => (mostrarBannerPredecir && !prediccionActiva && decisionActual?.clase === 'descensoB'
      ? decisionActual.hijos.map(hijo => hijo.nodoId)
      : undefined),
    [mostrarBannerPredecir, prediccionActiva, decisionActual],
  );

  useEffect(() => {
    fijarPrediccion(null);
  }, [reproductor.pasos, reproductor.indice, modoPredecir]);

  const continuarDespuesDePrediccion = useCallback(() => {
    fijarPrediccion(null);
    avanzarYReanudar();
  }, [avanzarYReanudar]);

  const responderPrediccion = useCallback((respuesta: RespuestaPrediccion) => {
    if (!decisionActual || prediccionActiva) return;
    const evaluacion = evaluarPrediccion(decisionActual, respuesta);
    const pasosActuales = reproductor.pasos;
    const indiceActual = reproductor.indice;

    fijarPrediccion({
      pasos: pasosActuales,
      indice: indiceActual,
      respuesta,
      evaluacion,
    });
    fijarResueltos(previo => {
      const indices = previo.pasos === pasosActuales ? new Set(previo.indices) : new Set<number>();
      indices.add(indiceActual);
      return { pasos: pasosActuales, indices };
    });
  }, [decisionActual, prediccionActiva, reproductor.pasos, reproductor.indice]);

  const decisionRef = useRef(decisionActual);
  decisionRef.current = decisionActual;
  const prediccionActivaRef = useRef(prediccionActiva);
  prediccionActivaRef.current = prediccionActiva;
  const responderRef = useRef(responderPrediccion);
  responderRef.current = responderPrediccion;

  const alElegirNodoPrediccion = useCallback((id: number) => {
    const decision = decisionRef.current;
    if (!decision || prediccionActivaRef.current) return;
    if (decision.clase === 'descenso') {
      const direccion = id === decision.hijoIzqId ? 'izq' : id === decision.hijoDerId ? 'der' : null;
      if (direccion) responderRef.current({ clase: 'descenso', direccion });
    } else if (decision.clase === 'descensoB') {
      const opcion = decision.hijos.find(hijo => hijo.nodoId === id);
      if (opcion) responderRef.current({ clase: 'descensoB', indiceHijo: opcion.indice });
    }
  }, []);

  const alternarReproduccion = useCallback(() => {
    if (mostrarBannerPredecir) return;
    if (!reproductor.reproduciendo && reproductor.pasos.length > 1 && reproductor.indice === reproductor.pasos.length - 1) {
      fijarResueltos({ pasos: [], indices: new Set() });
      fijarPrediccion(null);
    }
    alternar();
  }, [mostrarBannerPredecir, reproductor.reproduciendo, reproductor.pasos.length, reproductor.indice, alternar]);

  useEffect(() => () => {
    if (temporizadorAviso.current !== null) window.clearTimeout(temporizadorAviso.current);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modParam = params.get('mod');
    const valores = parsearSecuenciaURL(params.get('seq'));
    const ordenParam = params.get('orden');
    if (!modParam && valores.length === 0) return;

    let cancelado = false;
    async function cargarDesdeURL() {
      if (modParam === 'avl') {
        const modAVL = (await import('../motores/avl')).moduloAVL;
        if (cancelado) return;
        let acc = crearABB();
        for (const v of valores) acc = modAVL.insertar(acc, v).estado;
        fijarModulo(modAVL);
        fijarIdActual('avl');
        if (valores.length > 0) fijarEstados(prev => ({ ...prev, avl: acc }));
        return;
      }
      if (modParam === 'arbolB') {
        const modB = (await import('../motores/arbolB')).moduloArbolB;
        if (cancelado) return;
        const orden: OrdenArbolB = ordenParam === '4' ? 4 : ordenParam === '5' ? 5 : 3;
        let acc = modB.crear(orden);
        for (const v of valores) acc = modB.insertar(acc, v).estado;
        fijarModuloB(modB);
        fijarIdActual('arbolB');
        fijarEstadoB(acc);
        return;
      }
      if (modParam === 'prim' || modParam === 'kruskal') {
        const modMST = (await import('../motores/mst')).moduloMST;
        if (cancelado) return;
        fijarModuloMST(modMST);
        fijarIdActual(modParam);
        return;
      }
      if ((modParam === 'abb' || !modParam) && valores.length > 0) {
        let acc = crearABB();
        for (const v of valores) acc = insertarABB(acc, v).estado;
        fijarEstados(prev => ({ ...prev, abb: acc }));
      }
    }
    void cargarDesdeURL();
    return () => { cancelado = true; };
  }, []);

  useEffect(() => {
    function atajo(evento: KeyboardEvent) {
      if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.defaultPrevented) return;
      const destino = evento.target instanceof HTMLElement ? evento.target : null;
      if (destino?.closest('input, select, textarea, [contenteditable], [tabindex="0"]')) return;
      if ((evento.key === 'f' || evento.key === 'F') && !evento.repeat) {
        evento.preventDefault();
        fijarModoClase(prev => !prev);
        return;
      }
      const accion = evento.key === 'ArrowLeft' ? anterior
        : evento.key === 'ArrowRight' && !mostrarBannerPredecir ? siguiente
        : evento.code === 'Space' && !evento.repeat && !destino?.closest('button') && !mostrarBannerPredecir ? alternarReproduccion : null;
      if (accion) {
        evento.preventDefault();
        accion();
      }
    }
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, [anterior, siguiente, alternarReproduccion, mostrarBannerPredecir]);

  function actualizarEstado(nuevo: EstadoABB) {
    fijarEstados(previo => ({ ...previo, [modulo.id]: nuevo }));
  }

  function reiniciarPanel() {
    fijarPrediccion(null);
    fijarResueltos({ pasos: [], indices: new Set() });
    fijarError('');
    fijarErrorArista('');
    fijarContenido({ codigo: codigoVacio, titulo: '' });
    reproductor.cargar([]);
  }

  async function cambiarModulo(id: IdModulo) {
    const turno = ++solicitud.current;
    if (id === idActual) {
      return;
    }
    if (id === 'prim' || id === 'kruskal') {
      try {
        const mod = moduloMST ?? (await import('../motores/mst')).moduloMST;
        if (turno !== solicitud.current) return;
        fijarModuloMST(mod);
        fijarIdActual(id);
        fijarEntrada('');
        reiniciarPanel();
      } catch {
        // Error al cargar el módulo MST.
      }
      return;
    }
    if (id === 'arbolB') {
      try {
        const mod = moduloB ?? (await import('../motores/arbolB')).moduloArbolB;
        if (turno !== solicitud.current) return;
        fijarModuloB(mod);
        fijarIdActual('arbolB');
        fijarEntrada('');
        reiniciarPanel();
      } catch {
        // Error al cargar el Árbol B.
      }
      return;
    }

    try {
      const nuevo = id === 'abb' ? moduloABB : (await import('../motores/avl')).moduloAVL;
      if (turno !== solicitud.current) return;
      fijarModulo(nuevo);
      fijarIdActual(id);
      fijarEntrada('');
      reiniciarPanel();
    } catch {
      // Error al cargar el AVL.
    }
  }

  function leerValorEntero(): number | null {
    const texto = entrada.trim();
    const valor = Number(texto);
    if (!/^[+-]?\d+$/.test(texto) || !Number.isInteger(valor) || valor < -999 || valor > 999) {
      fijarError(texto ? 'Usa un entero entre −999 y 999.' : 'Escribe un valor para continuar.');
      return null;
    }
    return valor;
  }

  function cargarOperacion(resultado: ResultadoABB, titulo: string, codigo: readonly string[], recorrido?: Recorrido) {
    actualizarEstado(resultado.estado);
    fijarContenido({ codigo, titulo, recorrido });
    reproductor.cargar(prepararPasos(resultado.pasos));
    reproductor.reproducir();
  }

  function operar(operacion: Operacion) {
    const valor = leerValorEntero();
    if (valor === null) return;
    const resultado = modulo[operacion](estado, valor);
    const ultimo = resultado.pasos.at(-1);
    fijarError(ultimo?.tipo === 'duplicado' ? ultimo.mensaje : '');
    fijarEntrada('');
    cargarOperacion(resultado, `${acciones[operacion]} ${valor}`, modulo.codigo[operacion]);
  }

  function operarB(operacion: 'insertar' | 'buscar') {
    const valor = leerValorEntero();
    if (valor === null || !moduloB) return;
    const resultado = moduloB[operacion](estadoB, valor);
    const ultimo = resultado.pasos.at(-1);
    fijarError(ultimo?.tipo === 'duplicado' ? ultimo.mensaje : '');
    fijarEntrada('');
    fijarEstadoB(resultado.estado);
    fijarContenido({ codigo: moduloB.codigo[operacion], titulo: `${acciones[operacion]} ${valor}` });
    reproductor.cargar(prepararPasos(resultado.pasos));
    reproductor.reproducir();
  }

  function cambiarOrdenB(nuevoOrden: OrdenArbolB) {
    fijarEstadoB(previo => moduloB
      ? moduloB.crear(nuevoOrden, previo.siguienteId)
      : Object.freeze({ arbol: null, orden: nuevoOrden, siguienteId: previo.siguienteId }));
    fijarEntrada('');
    reiniciarPanel();
  }

  function restablecerB(modo: 'limpiar' | 'ejemplo') {
    if (!moduloB) return;
    fijarEstadoB(previo => modo === 'ejemplo'
      ? moduloB.ejemplo(previo.orden, previo.siguienteId)
      : moduloB.crear(previo.orden, previo.siguienteId));
    reiniciarPanel();
  }

  function iniciarRecorrido(recorrido: Recorrido) {
    fijarError('');
    cargarOperacion({ estado, pasos: recorrer(estado.arbol, recorrido) },
      nombresRecorridos[recorrido], codigoRecorridos[recorrido], recorrido);
  }

  function restablecer(modo: 'limpiar' | 'ejemplo') {
    const { siguienteId } = estado;
    actualizarEstado(modo === 'ejemplo' ? modulo.ejemplo(siguienteId) : { ...crearABB(), siguienteId });
    reiniciarPanel();
  }

  function demostrar() {
    fijarError('');
    cargarOperacion(modulo.demostracion(estado.siguienteId), modulo.tituloDemo, codigoOrdenados);
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    operar('insertar');
  }

  function actualizarEstadoMST(algoritmo: AlgoritmoMST, transformar: (previo: EstadoVistaMST) => EstadoVistaMST) {
    fijarEstadosMST(previo => ({ ...previo, [algoritmo]: transformar(previo[algoritmo]) }));
  }

  function seleccionarEjemploMST(ejemploId: string) {
    if (!algoritmoMST) return;
    const encontrado = grafosEjemploMST.find(e => e.id === ejemploId);
    if (!encontrado) return;
    actualizarEstadoMST(algoritmoMST, () => ({
      grafo: encontrado.grafo,
      ejemploId: encontrado.id,
      inicioId: encontrado.grafo.vertices[0]?.id ?? 1,
    }));
    reiniciarPanel();
  }

  function generarAleatorioMST() {
    if (!algoritmoMST || !moduloMST) return;
    const grafo = moduloMST.generarAleatorio();
    const siguiente = contadorAleatorio + 1;
    fijarContadorAleatorio(siguiente);
    actualizarEstadoMST(algoritmoMST, () => ({
      grafo,
      ejemploId: `aleatorio-${siguiente}`,
      inicioId: grafo.vertices[0]?.id ?? 1,
    }));
    reiniciarPanel();
  }

  function cambiarInicioPrim(inicioId: number) {
    if (algoritmoMST !== 'prim') return;
    actualizarEstadoMST('prim', previo => ({ ...previo, inicioId }));
    reiniciarPanel();
  }

  function agregarVerticeMST() {
    if (!algoritmoMST || !moduloMST || !estadoMST) return;
    const res = moduloMST.agregarVertice(estadoMST.grafo);
    if (res.error) {
      fijarError(res.error);
      return;
    }
    actualizarEstadoMST(algoritmoMST, previo => ({ ...previo, grafo: res.grafo }));
    reiniciarPanel();
  }

  function agregarAristaMST(origenId: number, destinoId: number, pesoTexto: string): boolean {
    if (!algoritmoMST || !moduloMST || !estadoMST) return false;
    const texto = pesoTexto.trim();
    const peso = Number(texto);
    if (!/^[+-]?\d+$/.test(texto) || !Number.isInteger(peso)) {
      fijarErrorArista(texto ? 'El peso debe ser un entero entre 1 y 99.' : 'Escribe un peso para la arista.');
      return false;
    }
    const res = moduloMST.agregarArista(estadoMST.grafo, origenId, destinoId, peso);
    if (res.error) {
      fijarErrorArista(res.error);
      return false;
    }
    actualizarEstadoMST(algoritmoMST, previo => ({ ...previo, grafo: res.grafo }));
    reiniciarPanel();
    return true;
  }

  function ejecutarAlgoritmoMST() {
    if (!algoritmoMST || !moduloMST || !estadoMST) return;
    fijarError('');
    fijarErrorArista('');
    const resultado = algoritmoMST === 'prim'
      ? moduloMST.ejecutarPrim(estadoMST.grafo, estadoMST.inicioId)
      : moduloMST.ejecutarKruskal(estadoMST.grafo);
    const etiquetaInicio = estadoMST.grafo.vertices.find(v => v.id === estadoMST.inicioId)?.etiqueta;
    const titulo = algoritmoMST === 'prim'
      ? `Prim${etiquetaInicio ? ` (desde ${etiquetaInicio})` : ''}`
      : 'Kruskal';
    fijarContenido({ codigo: moduloMST.codigo[algoritmoMST], titulo });
    reproductor.cargar(prepararPasos(resultado.pasos));
    reproductor.reproducir();
  }

  function reiniciarMST() {
    if (!algoritmoMST || !moduloMST || !estadoMST) return;
    actualizarEstadoMST(algoritmoMST, previo => ({ ...previo, grafo: moduloMST.reiniciarGrafo(previo.grafo) }));
    reiniciarPanel();
  }

  async function compartirSecuencia() {
    const valores = esArbolB
      ? extraerSecuenciaArbolB(estadoB.arbol)
      : extraerSecuenciaBinario(estado.arbol);
    const url = new URL(window.location.href);
    url.searchParams.set('mod', idActual);
    if (valores.length > 0) url.searchParams.set('seq', valores.join(','));
    else url.searchParams.delete('seq');
    if (esArbolB) url.searchParams.set('orden', String(estadoB.orden));
    else url.searchParams.delete('orden');

    const enlace = url.toString();
    window.history.replaceState(null, '', enlace);
    const copiado = await copiarAlPortapapeles(enlace);
    if (temporizadorAviso.current !== null) window.clearTimeout(temporizadorAviso.current);
    fijarAvisoCompartir(copiado ? 'Enlace copiado al portapapeles' : 'Enlace actualizado en la barra de direcciones');
    temporizadorAviso.current = window.setTimeout(() => {
      fijarAvisoCompartir('');
      temporizadorAviso.current = null;
    }, 2400);
  }

  const cantidadPasos = reproductor.pasos.length;
  const comparaciones = esMST ? undefined : contarComparaciones(reproductor.pasos, reproductor.indice);
  const estadoPasado = esMST
    ? (!!paso && reproductor.indice < cantidadPasos - 1)
    : (!!paso && paso.arbol !== (esArbolB ? estadoB.arbol : estado.arbol));
  const overlayPizarra = esMST && paso?.auxiliarMST
    ? <TarjetaAuxiliarMST auxiliar={paso.auxiliarMST} />
    : (!esMST && paso && contenido.recorrido
        ? <PilaLlamadas paso={paso} esCola={contenido.recorrido === 'niveles'} />
        : undefined);
  const overlay = mostrarBannerPredecir && decisionActual ? (
    <>
      {overlayPizarra}
      <BannerPrediccion
        decision={decisionActual}
        respuesta={prediccionActiva?.respuesta ?? null}
        evaluacion={prediccionActiva?.evaluacion ?? null}
        alResponder={responderPrediccion}
        alContinuar={continuarDespuesDePrediccion}
      />
    </>
  ) : overlayPizarra;
  return <main className={modoClase ? 'aplicacion modo-clase' : 'aplicacion'}>
    <section className="pantalla-pequena">
      <div className="isotipo" aria-hidden="true">B</div>
      <h1>Un poco más de espacio</h1>
      <p>Abre Bosquejo en una computadora o amplía la ventana a 1024 píxeles para trabajar con la pizarra completa.</p>
    </section>
    <div className="simulador">
      <BarraLateral tema={tema} alternarTema={alternarTema} actual={idActual} alCambiar={cambiarModulo} />
      <header className="cabecera">
        <div className="cabecera__marca">
          <h1>Bosquejo</h1>
          <span className="cabecera__subtitulo">Cuaderno interactivo de algoritmos</span>
        </div>
        <div className="cabecera__acciones">
          <button
            type="button"
            className="boton-modo boton-tema"
            onClick={alternarTema}
            aria-label={tema === 'claro' ? 'Activar modo oscuro índigo' : 'Activar modo claro pastel'}
            title={tema === 'claro' ? 'Cambiar a modo oscuro índigo' : 'Cambiar a modo claro pastel'}
          >
            <Icono><IconoTema tema={tema} /></Icono>
            <span>{tema === 'claro' ? 'Índigo oscuro' : 'Claro pastel'}</span>
          </button>
          <button
            type="button"
            className={`boton-modo ${modoClase ? 'principal' : ''}`}
            onClick={() => fijarModoClase(prev => !prev)}
            aria-pressed={modoClase}
            aria-label={modoClase ? 'Salir de modo clase (F)' : 'Modo clase / proyector (F)'}
            title={modoClase ? 'Salir de modo clase (F)' : 'Modo clase / proyector (F)'}
          >
            <Icono>
              <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M12 16v4m-4 0h8" />
            </Icono>
            <span>Modo Clase</span>
          </button>
          <button
            type="button"
            className={`boton-modo boton-predecir ${modoPredecir ? 'principal' : ''}`}
            onClick={() => fijarModoPredecir(prev => !prev)}
            aria-pressed={modoPredecir}
            title="Pausa automáticamente en puntos de decisión para predecir el siguiente paso"
          >
            <Icono>
              <path d="M12 3 21 12 12 21 3 12Z" /><circle cx="12" cy="12" r="2" />
            </Icono>
            <span>Modo Predecir</span>
          </button>
        </div>
      </header>
      <div className="espacio">
        <Pizarra
          key={esMST ? `${idActual}-${estadoMST!.ejemploId}` : esArbolB ? `arbolB-${estadoB.orden}` : idActual}
          titulo={esMST ? (idActual === 'prim' ? 'Algoritmo de Prim (MST)' : 'Algoritmo de Kruskal (MST)') : esArbolB ? 'Árbol B' : modulo.nombre}
          avl={idActual === 'avl'}
          orden={esArbolB ? estadoB.orden : undefined}
          algoritmoMST={algoritmoMST}
          costoMST={esMST ? paso?.auxiliarMST?.costoTotal : undefined}
          comparaciones={comparaciones}
          arbol={arbolActual} resaltados={paso?.resaltados} velocidad={reproductor.velocidad}
          candidatoIzq={mostrarBannerPredecir && !prediccionActiva && decisionActual?.clase === 'descenso' ? decisionActual.hijoIzqId : undefined}
          candidatoDer={mostrarBannerPredecir && !prediccionActiva && decisionActual?.clase === 'descenso' ? decisionActual.hijoDerId : undefined}
          candidatosB={candidatosB}
          alElegirNodo={alElegirNodoPrediccion}
          alCargar={() => esMST ? seleccionarEjemploMST(grafosEjemploMST[0].id) : esArbolB ? restablecerB('ejemplo') : restablecer('ejemplo')}
          overlay={overlay} />
        <aside className="columna" aria-label="Código y explicación">
          <PanelCodigo codigo={contenido.codigo} titulo={contenido.titulo} linea={paso?.lineaCodigo} />
          <PanelExplicacion pasos={reproductor.pasos} indice={reproductor.indice} alSaltar={reproductor.ir}
            orden={esArbolB ? estadoB.orden : undefined}
            mensajeVacio={esMST
              ? `Selecciona un grafo o edita nodos y aristas, luego pulsa Ejecutar ${idActual === 'prim' ? 'Prim' : 'Kruskal'}.`
              : esArbolB
                ? 'Inserta o busca un valor en el Árbol B. Aquí podrás leer lo que ocurre en cada paso.'
                : undefined} />
        </aside>
      </div>
      <footer className="barra-acciones" aria-label="Controles del simulador">
        <div className="barra-principal">
          {esMST && estadoMST && algoritmoMST ? <>
            <ControlesOperarMST
              algoritmo={algoritmoMST}
              ejemplos={grafosEjemploMST}
              ejemploId={estadoMST.ejemploId}
              vertices={estadoMST.grafo.vertices}
              inicioId={estadoMST.inicioId}
              reproduciendo={reproductor.reproduciendo}
              alSeleccionarEjemplo={seleccionarEjemploMST}
              alAleatorio={generarAleatorioMST}
              alCambiarInicio={cambiarInicioPrim}
              alEjecutar={ejecutarAlgoritmoMST}
            />
            <PanelEditarAristaMST
              vertices={estadoMST.grafo.vertices}
              errorArista={errorArista}
              alLimpiarError={() => fijarErrorArista('')}
              alAgregarArista={agregarAristaMST}
            />
          </> : esArbolB ? <>
            <ControlesOperarArbolB
              orden={estadoB.orden}
              entrada={entrada}
              error={error}
              reproduciendo={reproductor.reproduciendo}
              alCambiarOrden={cambiarOrdenB}
              alCambiarEntrada={valor => { fijarEntrada(valor); fijarError(''); }}
              alInsertar={() => operarB('insertar')}
              alBuscar={() => operarB('buscar')}
            />
            <PanelPropiedadesArbolB orden={estadoB.orden} />
          </> : <>
            <section className="grupo-control" aria-label="Operaciones del árbol">
              <form className="fila-control" onSubmit={enviar} noValidate>
                <input aria-label="Valor entero" aria-invalid={!!error} aria-describedby={error ? 'error-valor' : undefined}
                  value={entrada} onChange={event => { fijarEntrada(event.target.value); fijarError(''); }}
                  placeholder="Valor" inputMode="text" autoComplete="off" maxLength={12} />
                <button type="submit" className={reproductor.reproduciendo ? '' : 'principal'}>Insertar</button>
                <button type="button" onClick={() => operar('buscar')}>Buscar</button>
                <button type="button" onClick={() => operar('eliminar')}>Eliminar</button>
              </form>
            </section>
            <section className="grupo-control grupo-recorrer" aria-label="Recorridos">
              <div className="fila-control">
                {(Object.keys(nombresRecorridos) as Recorrido[]).map(recorrido =>
                  <button key={recorrido} type="button" className="boton-recorrido" onClick={() => iniciarRecorrido(recorrido)}
                    aria-pressed={contenido.recorrido === recorrido}>{nombresRecorridos[recorrido]}</button>)}
              </div>
            </section>
          </>}
          <section className="grupo-control grupo-reproductor" aria-label="Reproducción paso a paso">
            <div className="fila-control">
              <span className="conteo-pasos">{cantidadPasos ? `${reproductor.indice + 1} / ${cantidadPasos}` : 'Sin pasos'}</span>
              <button type="button" className="icono-control" onClick={reproductor.anterior} disabled={reproductor.indice <= 0} aria-label="Paso anterior">
                <Icono><path d="m14 6-6 6 6 6" /></Icono>
              </button>
              <button type="button" className={`icono-control ${reproductor.reproduciendo ? 'principal' : ''}`} onClick={alternarReproduccion}
                disabled={cantidadPasos <= 1 || mostrarBannerPredecir} aria-label={reproductor.reproduciendo ? 'Pausar' : 'Reproducir'}>
                <Icono>{reproductor.reproduciendo ? <path d="M9 6v12m6-12v12" /> : <path d="m9 5 10 7-10 7z" />}</Icono>
              </button>
              <button type="button" className="icono-control" onClick={reproductor.siguiente} disabled={reproductor.indice >= cantidadPasos - 1 || mostrarBannerPredecir} aria-label="Paso siguiente">
                <Icono><path d="m10 6 6 6-6 6" /></Icono>
              </button>
              <select aria-label="Velocidad" value={reproductor.velocidad}
                onChange={evento => reproductor.cambiarVelocidad(Number(evento.target.value) as Velocidad)}>
                {VELOCIDADES.map(velocidad => <option key={velocidad} value={velocidad}>{String(velocidad).replace('.', ',')}×</option>)}
              </select>
            </div>
          </section>
        </div>
        <div className="barra-utilidades">
          <div className="herramientas" role="toolbar" aria-label="Herramientas del módulo">
            {esMST ? <>
              <button type="button" onClick={agregarVerticeMST} title="Añadir un nuevo vértice al grafo">+ Nodo</button>
              <button type="button" onClick={reiniciarMST} disabled={cantidadPasos === 0}>Reiniciar</button>
            </> : esArbolB ? <>
              <button type="button" onClick={() => restablecerB('ejemplo')} title="Carga un Árbol B de ejemplo para el orden seleccionado">Ejemplo</button>
              <button type="button" onClick={() => restablecerB('limpiar')} disabled={!estadoB.arbol && !cantidadPasos}>Limpiar</button>
              <button type="button" onClick={compartirSecuencia} disabled={!estadoB.arbol}
                title="Copia un enlace con el módulo y los valores actuales">Compartir</button>
            </> : <>
              <button type="button" onClick={demostrar} title="Inicia un árbol nuevo con siete valores ascendentes">{modulo.tituloDemo}</button>
              <button type="button" onClick={() => restablecer('limpiar')} disabled={!estado.arbol && !cantidadPasos}>Limpiar</button>
              <button type="button" onClick={compartirSecuencia} disabled={!estado.arbol}
                title="Copia un enlace con el módulo y los valores actuales">Compartir</button>
            </>}
          </div>
          <div className="estado-barra">
            {error ? (
              <span id="error-valor" className="error" role="alert">{error}</span>
            ) : errorArista ? (
              <span id="error-arista" className="error" role="alert">{errorArista}</span>
            ) : estadoPasado ? (
              <span className="paso-previo" title="La próxima operación parte del resultado final.">Vista de un paso anterior</span>
            ) : (
              <span className="atajos-ayuda">
                {esMST ? 'Peso entero entre 1 y 99' : '←/→ paso · Espacio reproducir · F modo clase'}
              </span>
            )}
          </div>
        </div>
      </footer>
      {avisoCompartir && (
        <div className="notificacion-breve" role="status" aria-live="polite">
          {avisoCompartir}
        </div>
      )}
    </div>
  </main>;
}
