# Arquitectura y Convenciones - SEDA-Algo

## Estructura Real del Proyecto
- `src/motores/tipos.ts`: Contratos y tipos base de nodos, aristas, pasos de animación y estados visuales.
- `src/motores/layout.ts`: Cálculo de coordenadas `(x, y)` para renderizado en la pizarra.
- `src/motores/codigo/`: Bloques de pseudocódigo en Python que se muestran en el panel derecho.
- `src/motores/abb.ts`, `avl.ts`, `ejemplos.ts`: Lógica pura de estructuras de datos (sin dependencias de React).
- `src/reproductor/reproductor.ts` y `useReproductor.ts`: Motor de reproducción paso a paso (play, pausa, velocidad, historial).
- `src/ui/Aplicacion.tsx`, `Pizarra.tsx`, `Paneles.tsx`: Interfaz principal, canvas SVG con cuadrícula de puntos y paneles laterales/inferiores.

## Reglas Obligatorias para Nuevos Módulos
1. Mantener el idioma español en nombres de archivos, tipos, variables, comentarios, explicaciones de pasos y etiquetas de UI.
2. Seguir estrictamente la estética oscura actual, el panel derecho con pseudocódigo en **Python** resaltado línea por línea y la barra inferior dividida en `OPERAR`, controles centrales y `REPRODUCIR`.
3. Reutilizar `useReproductor.ts` y `useCamara.ts` en todas las vistas nuevas.

## Reglas Críticas Heredadas de DECISIONES.md (No Romper)
1. **Preservación de IDs para animación SVG:** En Árboles B, al hacer Split, el nodo izquierdo conserva el `id` original y solo se crea un `id` nuevo para el hermano derecho (y la nueva raíz si aplica), para que las transiciones SVG interpolen posiciones suavemente.
2. **Aislamiento de estado por módulo:** Cada vista (ABB, AVL, Árbol B, Prim, Kruskal) conserva su propio estado independiente durante la sesión. Si el usuario lanza una acción viendo un paso intermedio, se ejecuta sobre el último estado completo.
3. **Pizarra SVG única:** Renderizar nodos multiclave (Árbol B) y grafos ponderados (Prim/Kruskal) usando el mismo SVG, reloj de animación, soporte de `prefers-reduced-motion` y sistema de cámara (`useCamara.ts`) existente. Prohibido instalar librerías externas de grafos.
4. **Lazy loading de código Python:** Cargar los snippets de `src/motores/codigo/` dinámicamente al seleccionar el módulo, igual que AVL.
5. **Regresión cero:** Tras cada cambio en `tipos.ts`, `layout.ts` o `Aplicacion.tsx`, ejecutar la suite de pruebas existente (`npm test` o el script en `package.json`) para confirmar que las 39 pruebas de V1.0 siguen pasando.

- **Presupuesto de rendimiento en extras:** Ninguna funcionalidad pedagógica nueva puede forzar un recálculo de layout (`layout.ts`) ni re-renderizar nodos quietos del SVG por cuadro. Todo indicador nuevo debe resolverse con texto, pastillas CSS, overlays SVG estáticos o estado local en `Paneles.tsx`.
