import { describe, expect, it } from 'vitest';
import { crearABB } from '../motores/abb';
import { buscarAVL, codigoAVL, compararAVL, eliminarAVL, insertarAVL } from '../motores/avl';
import type { Arbol } from '../motores/tipos';

function construir(valores: number[]) {
  return valores.reduce((estado, valor) => insertarAVL(estado, valor).estado, crearABB());
}

function verificar(arbol: Arbol, min = -Infinity, max = Infinity): number[] {
  if (!arbol) return [];
  if (!(arbol.valor > min && arbol.valor < max)) {
    throw new Error(`Valor ${arbol.valor} fuera de (${min}, ${max})`);
  }
  const izquierda = verificar(arbol.izq, min, arbol.valor);
  const derecha = verificar(arbol.der, arbol.valor, max);
  const hi = arbol.izq?.altura ?? 0;
  const hd = arbol.der?.altura ?? 0;
  if (arbol.altura !== 1 + Math.max(hi, hd) || arbol.factorEquilibrio !== hd - hi || Math.abs(hd - hi) > 1) {
    throw new Error(`Altura o equilibrio incorrectos en ${arbol.valor}, con ramas de altura ${hi} y ${hd}`);
  }
  return [...izquierda, arbol.valor, ...derecha];
}

describe('AVL', () => {
  it.each([
    ['LL', [30, 20, 10], 1],
    ['RR', [10, 20, 30], 1],
    ['LR', [30, 10, 20], 2],
    ['RL', [10, 30, 20], 2],
  ] as const)('muestra la rotación %s en el número de giros correcto', (caso, [a, b, c], giros) => {
    const anterior = construir([a, b]);
    const { estado, pasos } = insertarAVL(anterior, c);
    expect(verificar(estado.arbol)).toEqual([10, 20, 30]);
    expect(estado.arbol?.valor).toBe(20);
    expect(pasos.find(p => p.tipo === 'desbalancear')?.resaltados.rotacion).toBe(caso);
    expect(pasos.filter(p => p.tipo === 'rotar')).toHaveLength(giros);
    expect(pasos.filter(p => p.tipo === 'rotar').every(p => p.resaltados.rotacion === caso)).toBe(true);
    expect(pasos.every(p => codigoAVL.insertar[p.lineaCodigo - 1])).toBe(true);
    expect(pasos[0].arbol).toBe(anterior.arbol);
    expect(pasos.at(-1)?.arbol).toBe(estado.arbol);
  });

  it('encuentra valores y conserva el árbol cuando no hay cambios', () => {
    const estado = construir([10, 20, 30, 5]);
    expect(buscarAVL(estado, 5).pasos.at(-1)?.tipo).toBe('encontrar');
    expect(buscarAVL(estado, 6).pasos.at(-1)?.tipo).toBe('ausente');
    expect(eliminarAVL(estado, 6).estado).toBe(estado);
    expect(insertarAVL(estado, 10).estado).toBe(estado);
  });

  it('elimina un nodo con dos hijos y conserva su identidad al copiar el sucesor', () => {
    const estado = construir([40, 20, 60, 10, 30, 50, 70]);
    const resultado = eliminarAVL(estado, 40);
    expect(verificar(resultado.estado.arbol)).toEqual([10, 20, 30, 50, 60, 70]);
    expect(resultado.estado.arbol?.id).toBe(estado.arbol?.id);
    expect(resultado.estado.arbol?.izq).toBe(estado.arbol?.izq);
    expect(resultado.pasos.every(p => codigoAVL.eliminar[p.lineaCodigo - 1])).toBe(true);
  });

  it('rebalancea al eliminar cuando el hijo pesado tiene factor cero', () => {
    const estado = construir([4, 2, 5, 1, 3]);
    const resultado = eliminarAVL(estado, 5);
    expect(resultado.pasos.filter(p => p.tipo === 'rotar').map(p => p.resaltados.rotacion)).toEqual(['LL']);
    expect(verificar(resultado.estado.arbol)).toEqual([1, 2, 3, 4]);
    expect(resultado.estado.arbol?.valor).toBe(2);
  });

  it('mantiene el orden, la altura y el equilibrio después de cientos de inserciones y eliminaciones', () => {
    let semilla = 8701;
    function azar() {
      semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
      return semilla >>> 8;
    }
    let estado = crearABB();
    const esperados = new Set<number>();
    for (let i = 0; i < 550; i++) {
      const valor = azar() % 135;
      if (i < 130 || azar() % 2 === 0) {
        estado = insertarAVL(estado, valor).estado;
        esperados.add(valor);
      } else {
        estado = eliminarAVL(estado, valor).estado;
        esperados.delete(valor);
      }
      expect(verificar(estado.arbol)).toEqual([...esperados].sort((a, b) => a - b));
    }
    for (const valor of esperados) {
      estado = eliminarAVL(estado, valor).estado;
      expect(verificar(estado.arbol)).not.toContain(valor);
    }
    expect(estado.arbol).toBeNull();
  });

  it('compara siete valores ascendentes con el ABB degenerado', () => {
    const { estado, pasos } = compararAVL(1);
    expect(verificar(estado.arbol)).toEqual([10, 20, 30, 40, 50, 60, 70]);
    expect(estado.arbol?.altura).toBe(3);
    expect(pasos.at(-1)?.mensaje).toContain('ABB tendría altura 7 y el AVL tiene altura 3');
  });
});
