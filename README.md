# Registro de Alumnos

Aplicacion de escritorio con Electron y TypeScript para administrar alumnos. El backend usa Ruby, Sinatra y SQLite; la base de datos se crea localmente al iniciar el backend.

Consulta el [Manual de usuario](./MANUAL_USUARIO.md) para ver los pasos de instalación y uso.

## Requisitos

- Node.js 22.12 o posterior y npm
- Ruby y Bundler

## Instalacion

Desde la carpeta del proyecto, instala las dependencias del backend y del frontend:

```powershell
cd backend
bundle install
cd ..\frontend
npm ci
```

## Ejecucion

Desde `frontend`, ejecuta:

```powershell
npm start
```

El comando compila TypeScript, inicia el backend Ruby y abre la aplicacion Electron. No es necesario iniciar el backend por separado.

## Datos locales

SQLite guarda los registros en `backend/alumnos.db`. Este archivo se genera localmente y esta excluido de Git para evitar publicar datos personales. Cada instalacion mantiene su propia base de datos.

## Publicar en GitHub

Despues de crear un repositorio vacio en GitHub, desde la raiz del proyecto:

```powershell
git add .
git commit -m "Initial project setup"
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

Reemplaza `USUARIO/REPOSITORIO` con la ruta de tu repositorio.
