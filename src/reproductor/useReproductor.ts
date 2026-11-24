import { useEffect, useReducer } from 'react';
import {
  crearReproductor,
  duracionPaso,
  reducirReproductor,
  type Velocidad,
} from './reproductor';

export function useReproductor<T>() {
  const [estado, enviar] = useReducer(reducirReproductor<T>, undefined, crearReproductor<T>);

  useEffect(() => {
    if (!estado.reproduciendo) return;
    const temporizador = window.setTimeout(
      () => enviar({ tipo: 'pulso', origen: estado }),
      duracionPaso(estado.velocidad),
    );
    return () => window.clearTimeout(temporizador);
  }, [estado]);

  return {
    ...estado,
    pasoActual: estado.pasos[estado.indice] ?? null,
    cargar: (pasos: readonly T[]) => enviar({ tipo: 'cargar', pasos }),
    reproducir: () => enviar({ tipo: 'reproducir' }),
    pausar: () => enviar({ tipo: 'pausar' }),
    alternar: () => enviar({ tipo: 'alternar' }),
    anterior: () => enviar({ tipo: 'anterior' }),
    siguiente: () => enviar({ tipo: 'siguiente' }),
    ir: (indice: number) => enviar({ tipo: 'ir', indice }),
    cambiarVelocidad: (velocidad: Velocidad) => enviar({ tipo: 'velocidad', velocidad }),
  };
}
