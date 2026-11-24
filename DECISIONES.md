# Decisiones y verificación

## Alcance y uso

- SEDA-Algo V1.0 cubre ABB y AVL. Ambos permiten insertar, buscar, eliminar y recorrer. El AVL rebalancea tras insertar o eliminar y muestra las rotaciones LL, RR, LR y RL.
- Se conservan árboles separados durante la sesión. Si se inicia una operación mientras se inspecciona un paso anterior, la nueva operación parte del último resultado completo.
- La altura cuenta nodos. Un árbol vacío tiene altura 0. El factor de equilibrio resta la altura izquierda a la derecha.
- Al eliminar un nodo con dos hijos, el valor del sucesor se copia y su nodo original se quita en el mismo estado. El nodo que recibe el valor conserva su identificador.
- La distribución conserva el orden inorden y asigna una fila por profundidad. Los estados comparten ramas intactas. El historial pagina en bloques de 100 pasos y la pila, cola y salida se materializan al consultar cada paso.
- El encuadre de ajuste automático equivale al 100 % de zoom. La cámara manual admite de 40 % a 200 % y respeta la vista al cambiar el árbol. **Centrar** recupera el ajuste automático. Mover manualmente la cámara desactiva el seguimiento del nodo.
- La pizarra usa SVG. La cámara mueve una capa y comparte el reloj de animación con la geometría. Las conexiones que permanecen quietas se dibujan por separado. Con movimiento reducido, la inclinación se desactiva y los cambios se aplican sin interpolación. Con más de 63 nodos, se aplica el modo ligero.
- La compilación usa rutas relativas y carga el código AVL al abrir ese módulo. El proyecto se entrega localmente. La ruta elegida está dentro de OneDrive y su sincronización depende de la configuración del equipo.

## Pruebas

Pasaron 39 pruebas automatizadas y la compilación de producción. La revisión en Chrome incluyó la rotación doble, las marcas AVL, el movimiento reducido, búsqueda y eliminación, la cámara, el pellizco, los atajos, el cambio de tema y el aviso para pantallas estrechas.

## Rendimiento medido

Se probó la compilación estática en Chrome local, con una ventana de 1280 × 800, 63 nodos y limitación de CPU a 4×. Para repetir la prueba, abre la versión de `npm.cmd run preview`, activa la limitación de CPU 4× en el panel de rendimiento, inserta 1 a 63 en AVL y registra la rotación del último paso. En otra grabación mueve la cámara y cambia el zoom.


| Medida | Resultado |
| --- | --- |
| Respuesta a una inserción hasta actualizar el panel | 44 ms |
| Carga inicial local hasta `DOMContentLoaded` | 327 ms |
| JavaScript inicial comprimido con gzip | 83,17 kB |
| Movimiento y zoom de cámara | 48 fps; tareas largas de 82 ms y 103 ms |
| Rotación AVL | 45 fps; tarea larga de 61 ms |

La respuesta y el tamaño del JavaScript quedaron dentro de los presupuestos. La carga solo se midió en local. Los resultados de fluidez variaron entre ejecuciones y no confirmaron la meta de unos 60 fps ni el presupuesto de 50 ms por tarea con CPU limitada.
