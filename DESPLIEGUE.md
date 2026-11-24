# Compilación y entrega local

El proyecto se entrega para uso local. Para revisar la misma compilación estática que se genera al finalizar el desarrollo, abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

Abre la dirección que indique la terminal. Suele ser `http://localhost:4173/`. El servidor local permite cargar correctamente los módulos JavaScript de la carpeta `dist`.

Para entregar el código como ZIP, incluye `src`, los archivos de configuración, `package.json`, `package-lock.json` y la documentación. Excluye `node_modules` y `dist`, que se recrean con los comandos anteriores. Después de descomprimir, abre PowerShell en la carpeta que contiene `package.json`.
