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
  readonly rotacion?: 'LL' | 'RR' | 'LR' | 'RL';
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
}

export type PasoB = Paso<ArbolB>;
export type PasoMST = Paso<Grafo>;
