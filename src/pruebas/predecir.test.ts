import { describe, expect, it } from 'vitest';
import { buscarABB, crearABB, eliminarABB, insertarABB } from '../motores/abb';
import { cargarEjemploArbolB, insertarArbolB } from '../motores/arbolB';
import { eliminarAVL, insertarAVL } from '../motores/avl';
import { grafosEjemploMST } from '../motores/ejemplos';
import { ejecutarKruskal, ejecutarPrim } from '../motores/mst';
import { recorrer } from '../motores/recorridos';
import { detectarPuntoDecision, evaluarPrediccion } from '../motores/tipos';

function construirABB(valores: readonly number[]) {
  return valores.reduce((estado, valor) => insertarABB(estado, valor).estado, crearABB());
}

function construirAVL(valores: readonly number[]) {
  return valores.reduce((estado, valor) => insertarAVL(estado, valor).estado, crearABB());
}

describe('Modo Predecir: detección y evaluación de puntos de decisión', () => {
  it('detecta descensos con hijo existente en búsqueda ABB y evalúa acierto y error', () => {
    const estado = construirABB([40, 20, 60, 10, 30]);
    const { pasos } = buscarABB(estado, 30);

    const decisionRaiz = detectarPuntoDecision(pasos, 0);
    expect(decisionRaiz).not.toBeNull();
    expect(decisionRaiz?.clase).toBe('descenso');
    if (decisionRaiz?.clase === 'descenso') {
      expect(decisionRaiz.valorNodo).toBe(40);
      expect(decisionRaiz.valorBuscado).toBe(30);
      expect(decisionRaiz.correcto).toBe('izq');
      expect(decisionRaiz.hijoIzqValor).toBe(20);
      expect(decisionRaiz.hijoDerValor).toBe(60);
      expect(decisionRaiz.siguienteNodoId).toBe(estado.arbol?.izq?.id);
    }

    const acierto = evaluarPrediccion(decisionRaiz!, { clase: 'descenso', direccion: 'izq' });
    expect(acierto.correcta).toBe(true);
    expect(acierto.explicacion).toContain('30 < 40');
    expect(acierto.explicacion).toContain('izquierda');

    const error = evaluarPrediccion(decisionRaiz!, { clase: 'descenso', direccion: 'der' });
    expect(error.correcta).toBe(false);
    expect(error.explicacion).toContain('izquierda');
  });

  it('detecta descenso hacia una rama vacía al insertar en ABB', () => {
    const estado = construirABB([40, 20, 60]);
    const { pasos } = insertarABB(estado, 25);

    const indiceComparar20 = pasos.findIndex(
      (p, i) => p.tipo === 'comparar' && pasos[i + 1]?.tipo === 'descender' && p.mensaje.includes('con 20'),
    );
    expect(indiceComparar20).toBeGreaterThan(0);

    const decision = detectarPuntoDecision(pasos, indiceComparar20);
    expect(decision?.clase).toBe('descenso');
    if (decision?.clase === 'descenso') {
      expect(decision.valorNodo).toBe(20);
      expect(decision.valorBuscado).toBe(25);
      expect(decision.correcto).toBe('der');
      expect(decision.hijoDerId).toBeUndefined();
      expect(decision.siguienteNodoId).toBeUndefined();
    }

    const evalOk = evaluarPrediccion(decision!, { clase: 'descenso', direccion: 'der' });
    expect(evalOk.correcta).toBe(true);
    expect(evalOk.explicacion).toContain('rama vacía');
  });

  it('no dispara puntos de decisión en encontrar, duplicado, seleccionar ni sucesor inorden', () => {
    const estado = construirABB([40, 20, 60, 10, 30, 50, 70]);

    const pasosBuscar = buscarABB(estado, 40).pasos;
    expect(pasosBuscar.map((_, i) => detectarPuntoDecision(pasosBuscar, i)).every(d => d === null)).toBe(true);

    const pasosDuplicado = insertarABB(estado, 20).pasos;
    const tiposDisparadosDup = pasosDuplicado
      .filter((_, i) => detectarPuntoDecision(pasosDuplicado, i) !== null)
      .map(p => p.tipo);
    expect(tiposDisparadosDup).toEqual(['comparar']);

    const pasosEliminar = eliminarABB(estado, 40).pasos;
    expect(pasosEliminar.map((_, i) => detectarPuntoDecision(pasosEliminar, i)).every(d => d === null)).toBe(true);
  });

  it.each([
    ['LL', [30, 20], 10],
    ['RR', [10, 20], 30],
    ['LR', [30, 10], 20],
    ['RL', [10, 30], 20],
  ] as const)('detecta y evalúa la rotación AVL %s al detectar |FE| > 1', (casoEsperado, iniciales, nuevo) => {
    const estado = construirAVL(iniciales);
    const { pasos } = insertarAVL(estado, nuevo);

    const indicesRotacion = pasos
      .map((p, i) => ({ p, i, decision: detectarPuntoDecision(pasos, i) }))
      .filter(x => x.decision?.clase === 'rotacion');

    expect(indicesRotacion).toHaveLength(1);
    const decision = indicesRotacion[0].decision!;
    expect(decision.clase).toBe('rotacion');
    if (decision.clase === 'rotacion') {
      expect(decision.correcto).toBe(casoEsperado);
      expect(Math.abs(decision.fe)).toBeGreaterThan(1);
    }

    expect(evaluarPrediccion(decision, { clase: 'rotacion', rotacion: casoEsperado }).correcta).toBe(true);
    const equivocada = casoEsperado === 'LL' ? 'RR' : 'LL';
    const evalErr = evaluarPrediccion(decision, { clase: 'rotacion', rotacion: equivocada });
    expect(evalErr.correcta).toBe(false);
    expect(evalErr.explicacion).toContain(casoEsperado);
  });

  it('detecta rotación al eliminar en AVL y no dispara cuando |FE| <= 1 ni en pasos rotar', () => {
    const estado = construirAVL([4, 2, 5, 1, 3]);
    const { pasos } = eliminarAVL(estado, 5);

    const decisiones = pasos.map((p, i) => ({ tipo: p.tipo, decision: detectarPuntoDecision(pasos, i) }));
    const rotaciones = decisiones.filter(d => d.decision?.clase === 'rotacion');
    expect(rotaciones).toHaveLength(1);
    expect(rotaciones[0].tipo).toBe('recalcular');
    if (rotaciones[0].decision?.clase === 'rotacion') {
      expect(rotaciones[0].decision.correcto).toBe('LL');
    }

    expect(decisiones.filter(d => d.tipo === 'desbalancear' || d.tipo === 'rotar').every(d => d.decision === null)).toBe(true);

    const sinDesbalance = insertarAVL(construirAVL([20, 10]), 30).pasos;
    expect(sinDesbalance.every((_, i) => detectarPuntoDecision(sinDesbalance, i)?.clase !== 'rotacion')).toBe(true);
  });

  it('detecta y evalúa aristas aceptadas y descartadas por ciclo en Kruskal', () => {
    const grafo = grafosEjemploMST[0].grafo;
    const { pasos } = ejecutarKruskal(grafo);

    const detectados = pasos
      .map((p, i) => ({ paso: p, indice: i, decision: detectarPuntoDecision(pasos, i) }))
      .filter(x => x.decision !== null);

    expect(detectados.length).toBeGreaterThan(0);
    expect(detectados.every(x => x.paso.tipo === 'comparar')).toBe(true);
    expect(detectados.every(x => x.decision?.clase === 'aristaKruskal')).toBe(true);

    const noComparar = pasos
      .map((p, i) => ({ tipo: p.tipo, decision: detectarPuntoDecision(pasos, i) }))
      .filter(x => x.tipo !== 'comparar');
    expect(noComparar.every(x => x.decision === null)).toBe(true);

    const aceptada = detectados.find(x => x.decision?.clase === 'aristaKruskal' && x.decision.correcto === 'aceptar');
    const descartada = detectados.find(x => x.decision?.clase === 'aristaKruskal' && x.decision.correcto === 'descartar');
    expect(aceptada).toBeDefined();
    expect(descartada).toBeDefined();

    if (aceptada?.decision?.clase === 'aristaKruskal') {
      expect(aceptada.decision.conjuntoOrigen).toBeDefined();
      expect(aceptada.decision.conjuntoDestino).toBeDefined();
      const ok = evaluarPrediccion(aceptada.decision, { clase: 'aristaKruskal', decision: 'aceptar' });
      expect(ok.correcta).toBe(true);
      expect(ok.explicacion).toContain('conjuntos disjuntos');
      const err = evaluarPrediccion(aceptada.decision, { clase: 'aristaKruskal', decision: 'descartar' });
      expect(err.correcta).toBe(false);
      expect(err.explicacion).toContain('aceptarse');
    }

    if (descartada?.decision?.clase === 'aristaKruskal') {
      expect(descartada.decision.conjuntoOrigen).toBeDefined();
      const ok = evaluarPrediccion(descartada.decision, { clase: 'aristaKruskal', decision: 'descartar' });
      expect(ok.correcta).toBe(true);
      expect(ok.explicacion).toContain('mismo conjunto');
      expect(ok.explicacion).toContain('ciclo');
      const err = evaluarPrediccion(descartada.decision, { clase: 'aristaKruskal', decision: 'aceptar' });
      expect(err.correcta).toBe(false);
      expect(err.explicacion).toContain('descartarse');
    }

    const pasosVacio = ejecutarKruskal({ vertices: [], aristas: [] }).pasos;
    expect(pasosVacio.every((_, i) => detectarPuntoDecision(pasosVacio, i) === null)).toBe(true);
  });

  it('no dispara puntos de decisión en recorridos, Árbol B ni Prim y conserva intactos los estados del historial', () => {
    const estado = construirABB([40, 20, 60, 10, 30]);
    const arbolOriginal = estado.arbol;
    const pasosRecorrido = recorrer(arbolOriginal, 'inorden');
    expect(pasosRecorrido.every((_, i) => detectarPuntoDecision(pasosRecorrido, i) === null)).toBe(true);

    const pasosB = insertarArbolB(cargarEjemploArbolB(3, 1), 99).pasos;
    expect(pasosB.every((_, i) => detectarPuntoDecision(pasosB, i) === null)).toBe(true);

    const grafo = grafosEjemploMST[0].grafo;
    const pasosPrim = ejecutarPrim(grafo, grafo.vertices[0].id).pasos;
    expect(pasosPrim.every((_, i) => detectarPuntoDecision(pasosPrim, i) === null)).toBe(true);

    const pasosKruskal = ejecutarKruskal(grafo).pasos;
    const refsKruskal = pasosKruskal.map(p => p.arbol);
    pasosKruskal.forEach((_, i) => {
      const d = detectarPuntoDecision(pasosKruskal, i);
      if (d?.clase === 'aristaKruskal') {
        evaluarPrediccion(d, { clase: 'aristaKruskal', decision: d.correcto });
      }
    });
    expect(pasosKruskal.map(p => p.arbol)).toEqual(refsKruskal);

    const pasosAVL = insertarAVL(construirAVL([30, 20]), 10).pasos;
    const refsAntes = pasosAVL.map(p => p.arbol);
    pasosAVL.forEach((_, i) => {
      const d = detectarPuntoDecision(pasosAVL, i);
      if (d) {
        evaluarPrediccion(
          d,
          d.clase === 'descenso' ? { clase: 'descenso', direccion: 'izq' } : { clase: 'rotacion', rotacion: 'LL' },
        );
      }
    });
    expect(pasosAVL.map(p => p.arbol)).toEqual(refsAntes);
  });
});
