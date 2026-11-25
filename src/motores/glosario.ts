export interface EntradaGlosario {
  readonly termino: string;
  readonly definicion: string;
}

export const GLOSARIO: Readonly<Record<string, string>> = {
  'factor de equilibrio': 'Diferencia entre la altura del subárbol derecho y la del izquierdo; en un AVL debe mantenerse entre −1 y +1.',
  'sucesor inorden': 'Nodo con el valor mínimo del subárbol derecho, usado para reemplazar un nodo con dos hijos al eliminarlo.',
  'rotación doble': 'Combinación de dos rotaciones simples consecutivas (izquierda-derecha o derecha-izquierda) para reequilibrar un nodo AVL.',
  'split': 'Operación que divide un nodo lleno de un Árbol B en dos hermanos y promueve su clave mediana al padre.',
  'clave mediana': 'Valor central de un nodo lleno en un Árbol B que asciende al nodo padre durante una división.',
  'min-heap': 'Cola de prioridad basada en montículo mínimo que permite extraer la arista de menor peso en tiempo logarítmico.',
  'disjoint set': 'Estructura de conjuntos disjuntos (Union-Find) que agrupa vértices conectados para detectar ciclos rápidamente.',
};

const ALIAS_GLOSARIO: Readonly<Record<string, string>> = {
  'rotacion doble': 'rotación doble',
};

export const PATRON_GLOSARIO = /\b(factor de equilibrio|sucesor inorden|rotaci[oó]n doble|split|clave mediana|min-heap|disjoint set)\b/gi;

export function buscarDefinicionGlosario(coincidencia: string): string | undefined {
  const claveNormalizada = coincidencia.toLowerCase();
  const clave = ALIAS_GLOSARIO[claveNormalizada] ?? claveNormalizada;
  return GLOSARIO[clave];
}
