import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import {
  crearReproductor,
  duracionPaso,
  reducirReproductor,
  type Velocidad,
} from './reproductor';

export interface OpcionesReproductor<T> {
  readonly debePausar?: (pasos: readonly T[], indice: number) => boolean;
}

export function useReproductor<T>(opciones?: OpcionesReproductor<T>) {
  const [estado, enviar] = useReducer(reducirReproductor<T>, undefined, crearReproductor<T>);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  const debePausarActual = Boolean(
    estado.reproduciendo && opciones?.debePausar?.(estado.pasos, estado.indice),
  );

  useLayoutEffect(() => {
    if (debePausarActual) {
      enviar({ tipo: 'pausar' });
    }
  }, [debePausarActual]);

  useEffect(() => {
    if (!estado.reproduciendo || debePausarActual) return;
    const temporizador = window.setTimeout(
      () => enviar({ tipo: 'pulso', origen: estado }),
      duracionPaso(estado.velocidad),
    );
    return () => window.clearTimeout(temporizador);
  }, [estado, debePausarActual]);

  const cargar = useCallback((pasos: readonly T[]) => enviar({ tipo: 'cargar', pasos }), []);
  const reproducir = useCallback(() => enviar({ tipo: 'reproducir' }), []);
  const pausar = useCallback(() => enviar({ tipo: 'pausar' }), []);
  const alternar = useCallback(() => enviar({ tipo: 'alternar' }), []);
  const anterior = useCallback(() => enviar({ tipo: 'anterior' }), []);
  const siguiente = useCallback(() => enviar({ tipo: 'siguiente' }), []);
  const ir = useCallback((indice: number) => enviar({ tipo: 'ir', indice }), []);
  const cambiarVelocidad = useCallback((velocidad: Velocidad) => enviar({ tipo: 'velocidad', velocidad }), []);
  const avanzarYReanudar = useCallback(() => {
    const actual = estadoRef.current;
    const destino = actual.indice + 1;
    if (destino >= actual.pasos.length) return;
    enviar({ tipo: 'ir', indice: destino });
    if (destino < actual.pasos.length - 1) {
      enviar({ tipo: 'reproducir' });
    }
  }, []);

  return {
    ...estado,
    pasoActual: estado.pasos[estado.indice] ?? null,
    cargar,
    reproducir,
    pausar,
    alternar,
    anterior,
    siguiente,
    ir,
    cambiarVelocidad,
    avanzarYReanudar,
  };
}
