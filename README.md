# SEDA-Algo V1.0

Simulador educativo de árboles binarios de búsqueda (ABB) y AVL en español. Cada operación se puede inspeccionar paso a paso con animación, código Python y una explicación. La interfaz está pensada para pantallas de escritorio de al menos 1024 píxeles de ancho.

## Ejecutar en Windows

Requiere Node.js 22.12 o superior. Abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
npm.cmd ci
npm.cmd run dev
```

Abre la dirección que indique la terminal. `npm.cmd` funciona en PowerShell aunque estén deshabilitados los scripts `.ps1`. Si ya instalaste las dependencias, puedes ejecutar directamente `npm.cmd run dev`.

## Probar el simulador

1. Pulsa **Cargar ejemplo** o escribe un entero entre −999 y 999. Usa **Insertar**, **Buscar** y **Eliminar**.
2. Cambia entre **Árbol binario de búsqueda** y **Árbol AVL** en la barra lateral. Cada módulo conserva su árbol en la sesión. Para ver una rotación doble en AVL, pulsa **Limpiar** e inserta 30, 10 y 20. El historial incluye el desbalance LR y sus dos giros.
3. Usa **Preorden**, **Inorden**, **Postorden** o **Niveles**. La pizarra muestra la pila o la cola y la secuencia de salida. En el AVL, cada nodo muestra su factor de equilibrio, calculado como altura derecha menos altura izquierda.
4. Usa **Datos ordenados** en el ABB y **Comparar con ABB** en el AVL para ver cómo cambian las alturas al insertar siete valores ascendentes. Cada demostración empieza con un árbol nuevo en su módulo.
5. Arrastra la pizarra para moverla. Usa Ctrl + rueda, el pellizco o los botones de cámara para acercar y alejar. **Centrar** restaura el encuadre y **Seguir nodo** acompaña al nodo activo.
6. Usa las flechas izquierda y derecha para cambiar de paso, espacio para reproducir o pausar y Enter dentro del campo de valor para insertar. En **Historial** puedes saltar directamente a cualquier paso.

## Verificar y compilar

- `npm.cmd test` ejecuta las pruebas de ABB, AVL, recorridos, distribución, cámara y reproducción.
- `npm.cmd run build` verifica TypeScript y compila la aplicación estática en `dist`.
- `npm.cmd run preview` abre la versión compilada en un servidor local.

Árbol B, Prim y Kruskal aparecen como próximos módulos. Consulta `DESPLIEGUE.md` para revisar la compilación local y `DECISIONES.md` para conocer las decisiones y mediciones.
