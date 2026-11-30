# Manual de usuario: Registro de Alumnos

## 1. Objetivo

Este manual explica cómo instalar, iniciar y utilizar la aplicación de escritorio Registro de Alumnos. La aplicación permite registrar alumnos y consultar, editar o eliminar sus datos.

## 2. Requisitos

Antes de comenzar, instala:

- Windows 10 o posterior.
- Node.js 22.12 o posterior, junto con npm.
- Ruby y Bundler.
- Una copia del proyecto descargada desde GitHub.

Se necesita conexión a Internet durante la instalación de las dependencias.

## 3. Instalación inicial

Abre PowerShell en la carpeta del proyecto y ejecuta estos comandos para instalar las dependencias del backend Ruby:

```powershell
Set-Location .\backend
bundle install
```

Después instala las dependencias de Electron y TypeScript:

```powershell
Set-Location ..\frontend
npm ci
```

La instalación se realiza una sola vez, salvo que cambien las dependencias del proyecto.

## 4. Iniciar la aplicación

Desde la carpeta `frontend`, ejecuta:

```powershell
npm start
```

El comando compila el código TypeScript, inicia el backend local y abre la ventana de la aplicación. No abras otra terminal para iniciar el backend.

Al iniciar por primera vez, el backend crea la base de datos SQLite local y la tabla donde se guardan los registros.

### Crear la base de datos desde la consola

La creación es automática al iniciar la aplicación. Si quieres crear la base de datos manualmente, abre PowerShell en la carpeta raíz del proyecto y ejecuta:

```powershell
cd .\backend
bundle exec ruby -e "require './database'; puts 'Base de datos y tabla listas'"
```

El comando crea `backend\alumnos.db` y la tabla `students` si todavía no existen. No elimina los datos que ya estén guardados.

## 5. Conocer la pantalla principal

La pantalla principal muestra la lista de alumnos en una tabla con las columnas:

- **Acciones:** botones `View`, `Edit` y `Delete` para cada registro.
- **Nombre**
- **Apellido**
- **Edad**
- **Correo**

Si todavía no hay registros, la tabla aparece vacía. Usa **Nuevo Alumno** para agregar el primero.

## 6. Registrar un alumno

1. Selecciona **Nuevo Alumno**.
2. Completa todos los campos del formulario:
   - **Nombre:** nombre del alumno.
   - **Apellido:** apellido del alumno.
   - **Edad:** número entre 1 y 100.
   - **Correo:** dirección de correo válida.
3. Selecciona **Registrar Alumno**.
4. Comprueba que el alumno aparezca en la tabla.

Todos los campos son obligatorios. El correo debe tener formato válido y no puede repetirse. Si el correo ya está registrado, la aplicación mostrará un mensaje de error.

Para cerrar el formulario sin guardar, selecciona **Cancelar** o el botón **X**. Los datos que no se hayan guardado se perderán.

## 7. Consultar los datos de un alumno

1. Busca el registro correspondiente en la tabla.
2. Selecciona **View** en la columna **Acciones**.
3. Revisa los datos mostrados en la ventana de detalles.
4. Selecciona **X** para cerrar los detalles.

## 8. Editar un alumno

1. Busca el alumno en la tabla y selecciona **Edit**.
2. Modifica los campos que necesites. El formulario muestra los datos actuales.
3. Verifica que todos los campos sigan completos, que la edad esté entre 1 y 100 y que el correo sea válido.
4. Selecciona **Actualizar Alumno**.
5. Comprueba que los cambios aparezcan en la tabla.

Si decides no guardar, selecciona **Cancelar**.

## 9. Eliminar un alumno

1. Busca el registro y selecciona **Delete**.
2. En el mensaje de confirmación, acepta para eliminar el registro o cancela para conservarlo.
3. Si confirmas, verifica que el alumno ya no aparezca en la tabla.

La eliminación no se puede deshacer desde la aplicación.

## 10. Guardado y cuidado de los datos

Los registros se almacenan localmente en `backend/alumnos.db`; no se guardan en GitHub ni se sincronizan entre computadoras. Cerrar y volver a abrir la aplicación conserva los registros en esa computadora.

El archivo de base de datos puede contener datos personales. No lo compartas ni lo publiques. Para hacer una copia de seguridad, cierra primero la aplicación y luego copia `backend/alumnos.db` a una ubicación segura. Para restaurarla, cierra la aplicación y coloca la copia en esa misma ruta.

## 11. Solución de problemas

### `bundle install` no se reconoce

Comprueba que Ruby y Bundler estén instalados y disponibles en PowerShell. Cierra y vuelve a abrir PowerShell después de instalarlos, y ejecuta otra vez `bundle install` desde `backend`.

### `npm ci` falla

Comprueba que Node.js 22.12 o posterior esté instalado. Verifica las versiones con:

```powershell
node --version
npm --version
```

Luego vuelve a ejecutar `npm ci` desde `frontend`.

### La aplicación no abre o indica que el backend no está disponible

1. Comprueba que `bundle install` haya terminado correctamente dentro de `backend`.
2. Cierra la aplicación y vuelve a iniciarla con `npm start` desde `frontend`.
3. Si el problema continúa, verifica que el puerto local `4567` no esté siendo utilizado por otra aplicación.

### La tabla está vacía

Una tabla vacía significa que aún no hay alumnos guardados en la base de datos local. Selecciona **Nuevo Alumno** para registrar uno.

## 12. Cierre

Cierra la ventana de la aplicación cuando termines. El backend se inicia junto con la aplicación y se detiene al cerrarla. Los registros guardados permanecen en la base de datos local.
