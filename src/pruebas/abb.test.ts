import { describe, expect, it } from 'vitest';
import { buscarABB, crearABB, eliminarABB, insertarABB, type ResultadoABB } from '../motores/abb';
import { codigoABB } from '../motores/codigo/abb';
import type { Arbol } from '../motores/tipos';

function construir(...valores: number[]) {
  return valores.reduce((estado, valor) => insertarABB(estado, valor).estado, crearABB());
}

function inorden(arbol: Arbol): number[] {
  if (!arbol) return [];
  return [...inorden(arbol.izq), arbol.valor, ...inorden(arbol.der)];
}

function verificarMetadatos(arbol: Arbol): number {
  if (!arbol) return 0;
  const izq = verificarMetadatos(arbol.izq);
  const der = verificarMetadatos(arbol.der);
  const altura = 1 + Math.max(izq, der);
  expect(arbol.altura).toBe(altura);
  expect(arbol.factorEquilibrio).toBe(der - izq);
  return altura;
}

function verificarPasos(resultado: ResultadoABB, codigo: readonly string[]) {
  expect(resultado.pasos.length).toBeGreaterThan(0);
  for (const paso of resultado.pasos) {
    expect(codigo[paso.lineaCodigo - 1]?.trim()).toBeTruthy();
    expect(paso.mensaje.trim()).not.toBe('');
  }
  expect(resultado.pasos.at(-1)?.arbol).toBe(resultado.estado.arbol);
}

describe('Motor de árbol binario de búsqueda', () => {
  it('inserta en un árbol vacío y rechaza duplicados sin cambiar el estado', () => {
    const insercion = insertarABB(crearABB(), 0);
    const duplicado = insertarABB(insercion.estado, 0);
    expect(insercion.estado.arbol?.valor).toBe(0);
    expect(duplicado.estado).toBe(insercion.estado);
    expect(duplicado.pasos.at(-1)?.tipo).toBe('duplicado');
    verificarPasos(insercion, codigoABB.insertar);
    verificarPasos(duplicado, codigoABB.insertar);
  });

  it('muestra el camino hasta el nodo encontrado o una posición vacía', () => {
    const estado = construir(20, 10, 30, 15);
    const encontrado = buscarABB(estado, 15);
    const ausente = buscarABB(estado, 17);
    const vacio = buscarABB(crearABB(), 17);
    expect(encontrado.pasos.filter(p => p.tipo === 'comparar').map(p => p.resaltados.activo))
      .toEqual([estado.arbol?.id, estado.arbol?.izq?.id, estado.arbol?.izq?.der?.id]);
    expect(encontrado.pasos.at(-1)?.resaltados.encontrado).toBe(estado.arbol?.izq?.der?.id);
    expect(ausente.pasos.at(-1)?.tipo).toBe('ausente');
    expect(vacio.pasos.at(-1)?.tipo).toBe('ausente');
    expect(ausente.estado).toBe(estado);
    verificarPasos(encontrado, codigoABB.buscar);
    verificarPasos(ausente, codigoABB.buscar);
    verificarPasos(vacio, codigoABB.buscar);
  });

  it('elimina una hoja y admite eliminar la única raíz', () => {
    const estado = construir(20, 10, 30);
    const resultado = eliminarABB(estado, 10);
    expect(inorden(resultado.estado.arbol)).toEqual([20, 30]);
    expect(resultado.estado.arbol?.der).toBe(estado.arbol?.der);
    expect(eliminarABB(construir(20), 20).estado.arbol).toBeNull();
    verificarPasos(resultado, codigoABB.eliminar);
  });

  it.each([10, 30])('promueve al único hijo %i conservando su identidad', valor => {
    const estado = construir(20, valor);
    const hijo = estado.arbol?.izq ?? estado.arbol?.der;
    const resultado = eliminarABB(estado, 20);
    expect(resultado.estado.arbol).toBe(hijo);
    verificarPasos(resultado, codigoABB.eliminar);
  });

  it('usa el sucesor inmediato cuando el hijo derecho es el mínimo', () => {
    const estado = construir(20, 10, 30, 40);
    const resultado = eliminarABB(estado, 20);
    expect(inorden(resultado.estado.arbol)).toEqual([10, 30, 40]);
    expect(resultado.estado.arbol?.id).toBe(estado.arbol?.id);
    expect(resultado.estado.arbol?.der).toBe(estado.arbol?.der?.der);
    verificarPasos(resultado, codigoABB.eliminar);
  });

  it('usa el sucesor profundo, conserva su hijo derecho y comparte las ramas intactas', () => {
    const estado = construir(50, 20, 70, 60, 55, 57, 80);
    const resultado = eliminarABB(estado, 50);
    expect(inorden(resultado.estado.arbol)).toEqual([20, 55, 57, 60, 70, 80]);
    expect(resultado.estado.arbol?.valor).toBe(55);
    expect(resultado.estado.arbol?.id).toBe(estado.arbol?.id);
    expect(resultado.estado.arbol?.izq).toBe(estado.arbol?.izq);
    expect(resultado.estado.arbol?.der?.izq?.izq).toBe(estado.arbol?.der?.izq?.izq?.der);
    expect(resultado.estado.arbol?.der?.der).toBe(estado.arbol?.der?.der);
    expect(resultado.pasos.at(-2)?.arbol).toBe(estado.arbol);
    verificarPasos(resultado, codigoABB.eliminar);
  });

  it('informa si el valor a eliminar no está presente', () => {
    const estado = construir(20, 10, 30);
    const resultado = eliminarABB(estado, 25);
    expect(resultado.estado).toBe(estado);
    expect(resultado.pasos.at(-1)?.tipo).toBe('ausente');
    verificarPasos(resultado, codigoABB.eliminar);
  });

  it('conserva pasos, ramas compartidas y el identificador de cada nodo al avanzar o retroceder', () => {
    const inicial = construir(20, 10, 30);
    const operacion = insertarABB(inicial, 15);
    const fotos = operacion.pasos.map(paso => inorden(paso.arbol));
    const final = eliminarABB(operacion.estado, 10).estado;
    const reinsertado = insertarABB(final, 10).estado;
    expect(reinsertado.arbol?.izq?.izq?.id).toBeGreaterThan(operacion.estado.arbol!.izq!.der!.id);
    expect(operacion.estado.arbol?.der).toBe(inicial.arbol?.der);
    expect(operacion.estado.arbol?.izq?.id).toBe(inicial.arbol?.izq?.id);
    for (let i = fotos.length - 1; i >= 0; i--) {
      expect(inorden(operacion.pasos[i].arbol)).toEqual(fotos[i]);
    }
    expect(inorden(inicial.arbol)).toEqual([10, 20, 30]);
    expect(inorden(operacion.estado.arbol)).toEqual([10, 15, 20, 30]);
    expect(Object.isFrozen(operacion.pasos)).toBe(true);
    expect(Object.isFrozen(operacion.estado.arbol)).toBe(true);
  });

  it('mantiene orden, altura y equilibrio calculado tras 300 operaciones variadas', () => {
    const presentes = new Set<number>();
    let estado = crearABB();
    let semilla = 1234;
    const siguiente = () => {
      semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
      return semilla >>> 8;
    };
    for (let i = 0; i < 300; i++) {
      const valor = (siguiente() % 81) - 40;
      if (siguiente() % 2 === 0) {
        estado = insertarABB(estado, valor).estado;
        presentes.add(valor);
      } else {
        estado = eliminarABB(estado, valor).estado;
        presentes.delete(valor);
      }
      expect(inorden(estado.arbol)).toEqual([...presentes].sort((a, b) => a - b));
      verificarMetadatos(estado.arbol);
    }
  });

  it.each([NaN, Infinity, 1.5])('rechaza el valor no entero %s antes de modificar el árbol', valor => {
    const estado = construir(20);
    expect(() => insertarABB(estado, valor)).toThrow(RangeError);
    expect(() => buscarABB(estado, valor)).toThrow(RangeError);
    expect(() => eliminarABB(estado, valor)).toThrow(RangeError);
    expect(inorden(estado.arbol)).toEqual([20]);
  });
});
