export const VELOCIDADES = Object.freeze([0.25, 0.5, 1, 2, 3] as const);
export type Velocidad = (typeof VELOCIDADES)[number];

const DURACION_PASO_MS = 850;

export interface EstadoReproductor<T> {
  readonly pasos: readonly T[];
  readonly indice: number;
  readonly reproduciendo: boolean;
  readonly velocidad: Velocidad;
}

export type AccionReproductor<T> =
  | { readonly tipo: 'cargar'; readonly pasos: readonly T[] }
  | { readonly tipo: 'reproducir' | 'pausar' | 'alternar' | 'anterior' | 'siguiente' }
  | { readonly tipo: 'ir'; readonly indice: number }
  | { readonly tipo: 'velocidad'; readonly velocidad: Velocidad }
  | { readonly tipo: 'pulso'; readonly origen: EstadoReproductor<T> };

export function crearReproductor<T>(): EstadoReproductor<T> {
  return { pasos: [], indice: -1, reproduciendo: false, velocidad: 1 };
}

export function duracionPaso(velocidad: Velocidad): number {
  return DURACION_PASO_MS / velocidad;
}

function reproducir<T>(estado: EstadoReproductor<T>): EstadoReproductor<T> {
  const ultimo = estado.pasos.length - 1;
  if (ultimo < 1 || estado.reproduciendo) return estado;
  const indice = estado.indice === ultimo ? 0 : estado.indice;
  return { ...estado, indice, reproduciendo: true };
}

function pausar<T>(estado: EstadoReproductor<T>): EstadoReproductor<T> {
  return estado.reproduciendo ? { ...estado, reproduciendo: false } : estado;
}

function mover<T>(estado: EstadoReproductor<T>, destino: number, automatico = false): EstadoReproductor<T> {
  if (estado.pasos.length === 0 || !Number.isSafeInteger(destino)) return estado;
  const ultimo = estado.pasos.length - 1;
  const indice = Math.min(ultimo, Math.max(0, destino));
  const reproduciendo = automatico && indice < ultimo;
  if (indice === estado.indice && reproduciendo === estado.reproduciendo) return estado;
  return { ...estado, indice, reproduciendo };
}

export function reducirReproductor<T>(estado: EstadoReproductor<T>, accion: AccionReproductor<T>): EstadoReproductor<T> {
  switch (accion.tipo) {
    case 'cargar':
      return {
        ...estado,
        pasos: Object.freeze([...accion.pasos]),
        indice: accion.pasos.length > 0 ? 0 : -1,
        reproduciendo: false,
      };
    case 'reproducir':
      return reproducir(estado);
    case 'pausar':
      return pausar(estado);
    case 'alternar':
      return estado.reproduciendo ? pausar(estado) : reproducir(estado);
    case 'anterior':
      return mover(estado, estado.indice - 1);
    case 'siguiente':
      return mover(estado, estado.indice + 1);
    case 'ir':
      return mover(estado, accion.indice);
    case 'velocidad':
      if (!VELOCIDADES.includes(accion.velocidad) || accion.velocidad === estado.velocidad) return estado;
      return { ...estado, velocidad: accion.velocidad };
    case 'pulso':
      // Ignorar temporizadores anteriores a una pausa, carga o cambio de velocidad.
      if (accion.origen !== estado || !estado.reproduciendo) return estado;
      return mover(estado, estado.indice + 1, true);
  }
}
