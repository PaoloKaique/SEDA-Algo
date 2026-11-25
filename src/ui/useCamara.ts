import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent as Puntero } from 'react';
import type { LimitesArbol, Punto } from '../motores/layout';
import { acercar, transformacionCamara, centroArbol, encuadrar, limitar, limitarCamara, ZOOM_MAX, ZOOM_MIN, type Camara, type Tamano } from './camara';

type Cuadro = (ahora: number) => boolean;
type Transicion = { origen: Camara; destino: Camara; inicio: number | null };

function curva(t: number) { return t * t * (3 - 2 * t); }

export function useCamara(limites: LimitesArbol | null, activo?: Punto, ancla?: Punto) {
  const superficie = useRef<HTMLDivElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const posicionSvg = useRef({ x: 0, y: 0 });
  const ultimaTransformacion = useRef('');
  const porcentaje = useRef<HTMLOutputElement>(null);
  const tamano = useRef<Tamano>({ ancho: 430, alto: 310 });
  const camara = useRef<Camara>(encuadrar(tamano.current, limites));
  const referencia = useRef(camara.current.escala);
  const objetivo = useRef({ limites, activo, ancla });
  const vistaManual = useRef(false);
  const sigueNodo = useRef(false);
  const movimientoReducido = useRef<MediaQueryList | null>(null);
  const transicion = useRef<Transicion | null>(null);
  const geometria = useRef<Cuadro | null>(null);
  const cuadro = useRef(0);
  const punteros = useRef(new Map<number, Punto>());
  const [manual, fijarManual] = useState(false);
  const [seguir, fijarSeguir] = useState(false);

  const pintarCamara = useCallback(() => {
    const transformacion = transformacionCamara(camara.current, tamano.current);
    if (ultimaTransformacion.current !== transformacion) {
      if (escena.current) escena.current.style.transform = transformacion;
      ultimaTransformacion.current = transformacion;
    }
    if (porcentaje.current) {
      const texto = `${Math.round(100 * camara.current.escala / referencia.current)} %`;
      if (porcentaje.current.textContent !== texto) porcentaje.current.textContent = texto;
    }
  }, []);

  const pedirCuadro = useCallback(() => {
    if (cuadro.current) return;
    function pintar(ahora: number) {
      cuadro.current = 0;
      if (geometria.current && !geometria.current(ahora)) geometria.current = null;
      const giro = transicion.current;
      if (giro) {
        giro.inicio ??= ahora;
        const t = movimientoReducido.current?.matches ? 1 : Math.min(1, (ahora - giro.inicio) / 300);
        const interpolar = (a: number, b: number) => a + (b - a) * curva(t);
        camara.current = {
          x: interpolar(giro.origen.x, giro.destino.x),
          y: interpolar(giro.origen.y, giro.destino.y),
          escala: interpolar(giro.origen.escala, giro.destino.escala),
        };
        if (t === 1) transicion.current = null;
      }
      pintarCamara();
      if (geometria.current || transicion.current) cuadro.current = requestAnimationFrame(pintar);
    }
    cuadro.current = requestAnimationFrame(pintar);
  }, [pintarCamara]);

  const animarNodos = useCallback((tarea: Cuadro | null) => {
    geometria.current = tarea;
    if (tarea) pedirCuadro();
  }, [pedirCuadro]);

  const ajustar = useCallback((suave: boolean) => {
    const { limites, activo, ancla } = objetivo.current;
    const ideal = encuadrar(tamano.current, limites);
    if (!vistaManual.current) referencia.current = ideal.escala;
    const base = vistaManual.current ? camara.current : ideal;
    const destino = limitarCamara(sigueNodo.current && activo ? { ...base, ...activo } : base, tamano.current, ideal, ancla);
    const actual = camara.current;
    if (suave && !movimientoReducido.current?.matches
      && (actual.x !== destino.x || actual.y !== destino.y || actual.escala !== destino.escala)) {
      transicion.current = { origen: actual, destino, inicio: null };
      pedirCuadro();
    } else {
      transicion.current = null;
      camara.current = destino;
      pintarCamara();
    }
  }, [pedirCuadro, pintarCamara]);

  const moverManual = useCallback((nueva: Camara) => {
    if (!vistaManual.current) {
      // Si se interrumpe el autoajuste, la escala visible pasa a ser la referencia.
      referencia.current = camara.current.escala;
      vistaManual.current = true;
      fijarManual(true);
    }
    transicion.current = null;
    if (sigueNodo.current) {
      sigueNodo.current = false;
      fijarSeguir(false);
    }
    camara.current = limitarCamara(nueva, tamano.current, centroArbol(objetivo.current.limites), objetivo.current.ancla);
    pedirCuadro();
  }, [pedirCuadro]);

  const zoom = useCallback((factor: number, ancla?: Punto) => {
    const { ancho, alto } = tamano.current;
    const base = vistaManual.current ? referencia.current : camara.current.escala;
    const escala = limitar(camara.current.escala * factor, base * ZOOM_MIN, base * ZOOM_MAX);
    moverManual(acercar(camara.current, tamano.current, ancla ?? { x: ancho / 2, y: alto / 2 }, escala));
  }, [moverManual]);

  const pan = useCallback((dx: number, dy: number) => {
    const c = camara.current;
    moverManual({ ...c, x: c.x + dx / c.escala, y: c.y + dy / c.escala });
  }, [moverManual]);

  useLayoutEffect(() => {
    const el = superficie.current;
    if (!el) return;
    movimientoReducido.current = window.matchMedia('(prefers-reduced-motion: reduce)');
    function medir() {
      const caja = el!.getBoundingClientRect();
      if (!caja.width || !caja.height) return;
      posicionSvg.current = { x: caja.left, y: caja.top };
      const anterior = tamano.current;
      if (anterior.ancho !== caja.width || anterior.alto !== caja.height) {
        tamano.current = { ancho: caja.width, alto: caja.height };
        ajustar(false);
      }
    }
    function rueda(evento: WheelEvent) {
      if (!objetivo.current.limites || (evento.target instanceof Element && evento.target.closest('.camara, .recorrido-flotante, .banner-predecir'))) return;
      evento.preventDefault();
      const unidad = evento.deltaMode === 1 ? 16 : evento.deltaMode === 2 ? tamano.current.alto : 1;
      if (evento.ctrlKey) {
        const origen = posicionSvg.current;
        zoom(Math.exp(-evento.deltaY * unidad * 0.002), { x: evento.clientX - origen.x, y: evento.clientY - origen.y });
      } else pan(evento.deltaX * unidad, evento.deltaY * unidad);
    }
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    el.addEventListener('wheel', rueda, { passive: false });
    return () => {
      observador.disconnect();
      el.removeEventListener('wheel', rueda);
      cancelAnimationFrame(cuadro.current);
      cuadro.current = 0;
      transicion.current = null;
      geometria.current = null;
    };
  }, [ajustar, pan, zoom]);

  useLayoutEffect(() => {
    objetivo.current = { limites, activo, ancla };
    ajustar(true);
  }, [limites, activo, ancla, ajustar]);

  function iniciar(evento: Puntero<HTMLDivElement>) {
    if (!limites || evento.button !== 0 || punteros.current.size >= 2
      || (evento.target instanceof Element && evento.target.closest('button, .recorrido-flotante, .banner-predecir, [data-candidato="true"]'))) return;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    punteros.current.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
  }

  function mover(evento: Puntero<HTMLDivElement>) {
    const previo = punteros.current.get(evento.pointerId);
    if (!previo) return;
    const nuevo = { x: evento.clientX, y: evento.clientY };
    if (previo.x === nuevo.x && previo.y === nuevo.y) return;
    punteros.current.set(evento.pointerId, nuevo);
    const otro = [...punteros.current].find(([id]) => id !== evento.pointerId)?.[1];
    if (!otro) {
      pan(previo.x - nuevo.x, previo.y - nuevo.y);
      return;
    }
    const d1 = Math.hypot(otro.x - previo.x, otro.y - previo.y);
    const d2 = Math.hypot(otro.x - nuevo.x, otro.y - nuevo.y);
    const origen = posicionSvg.current;
    if (d1 > 0 && d2 > 0) zoom(d2 / d1, { x: (otro.x + previo.x) / 2 - origen.x, y: (otro.y + previo.y) / 2 - origen.y });
    pan((previo.x - nuevo.x) / 2, (previo.y - nuevo.y) / 2);
  }

  function terminar(evento: Puntero<HTMLDivElement>) {
    punteros.current.delete(evento.pointerId);
  }

  function centrar() {
    vistaManual.current = false;
    sigueNodo.current = false;
    fijarManual(false);
    fijarSeguir(false);
    ajustar(true);
  }

  function alternarSeguimiento() {
    sigueNodo.current = !sigueNodo.current;
    fijarSeguir(sigueNodo.current);
    ajustar(true);
  }

  return { superficie, escena, porcentaje, manual, seguir, animarNodos, zoom, centrar, alternarSeguimiento, iniciar, mover, terminar };
}
