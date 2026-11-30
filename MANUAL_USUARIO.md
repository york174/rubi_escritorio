# Guía de creación y uso: Registro de Alumnos

Esta guía enseña a construir la aplicación desde cero en Windows. Cada estudiante debe crear su propia carpeta de proyecto y los archivos indicados; no es necesario clonar el repositorio de otra persona.

## 1. Requisitos

Instala antes de comenzar:

- Windows 10 o posterior.
- Visual Studio Code o un editor de texto.
- Ruby y Bundler.
- Node.js 22.12 o posterior, junto con npm.

Comprueba que Ruby, Bundler, Node.js y npm estén disponibles en PowerShell:

```powershell
ruby --version
bundle --version
node --version
npm --version
```

## 2. Crear la carpeta del proyecto

Abre PowerShell en la ubicación donde quieras guardar tu trabajo. Ejecuta los comandos siguientes para crear las carpetas:

```powershell
New-Item -ItemType Directory -Force -Path .\registro-alumnos-app\backend
New-Item -ItemType Directory -Force -Path .\registro-alumnos-app\frontend\src
Set-Location .\registro-alumnos-app
```

La estructura inicial será:

```text
registro-alumnos-app/
  backend/
  frontend/
    src/
```

En Visual Studio Code, abre la carpeta `registro-alumnos-app`. Crea los archivos de las secciones siguientes en las ubicaciones indicadas y copia en cada uno su contenido.

## 3. Crear el backend Ruby

El backend expone una API HTTP con Sinatra. Sequel conecta con SQLite y crea la base de datos cuando se inicia la aplicación.

### 3.1 Crear `backend/Gemfile`

```ruby
source 'https://rubygems.org'
gem 'sinatra'
gem 'sinatra-contrib'
gem 'rack-cors'
gem 'rackup'
gem 'sequel'
gem 'sqlite3'
gem 'puma'
```

### 3.2 Crear `backend/database.rb`

```ruby
require 'sequel'

DB = Sequel.sqlite('alumnos.db')

DB.create_table? :students do
  primary_key :id
  String :matricula, null: false, unique: true
  String :nombre, null: false
  String :carrera, null: false
  Float :promedio, default: 0.0
end

class Student < Sequel::Model
  def to_json(*_args)
    { id: id, matricula: matricula, nombre: nombre, carrera: carrera, promedio: promedio }.to_json
  end
end
```

### 3.3 Crear `backend/app.rb`

```ruby
require 'sinatra'
require 'json'
require 'rack/cors'
require_relative 'database'

use Rack::Cors do
  allow do
    origins 'null'
    resource '*', headers: :any, methods: [:get, :post, :put, :delete, :options]
  end
end

set :port, 4567
set :bind, '127.0.0.1'
set :protection, except: :json_csrf

get '/students' do
  content_type :json
  Student.all.map(&:values).to_json
end

post '/students' do
  content_type :json
  data = JSON.parse(request.body.read)
  begin
    student = Student.create(
      matricula: data['matricula'],
      nombre: data['nombre'],
      carrera: data['carrera'],
      promedio: data['promedio'].to_f
    )
    status 201
    student.to_json
  rescue Sequel::UniqueConstraintViolation
    status 400
    { error: 'La matricula ya esta registrada' }.to_json
  end
end

put '/students/:id' do
  content_type :json
  student = Student[params[:id]]
  halt 404, { error: 'Alumno no encontrado' }.to_json unless student

  data = JSON.parse(request.body.read)
  student.update(
    matricula: data['matricula'] || student.matricula,
    nombre: data['nombre'] || student.nombre,
    carrera: data['carrera'] || student.carrera,
    promedio: data.key?('promedio') ? data['promedio'].to_f : student.promedio
  )
  student.to_json
end

delete '/students/:id' do
  student = Student[params[:id]]
  halt 404, { error: 'Alumno no encontrado' }.to_json unless student

  student.destroy
  status 204
end
```

### 3.4 Instalar las dependencias Ruby

En PowerShell, desde la raíz del proyecto:

```powershell
Set-Location .\backend
bundle install
Set-Location ..
```

Bundler crea `backend/Gemfile.lock` e instala las bibliotecas. No crees `alumnos.db` manualmente: la aplicación la genera junto al backend cuando se inicia.

## 4. Crear el frontend Electron y TypeScript

### 4.1 Crear `frontend/package.json`

```json
{
  "name": "registro-alumnos",
  "version": "1.0.0",
  "description": "Aplicacion de escritorio para administrar alumnos",
  "main": "dist/main.js",
  "scripts": {
    "build": "tsc",
    "start": "npm run build && electron ."
  },
  "license": "ISC",
  "type": "commonjs",
  "devDependencies": {
    "@types/node": "^26.6.11",
    "electron": "^45.5.0",
    "typescript": "^7.0.2"
  }
}
```

### 4.2 Crear `frontend/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true
  },
  "include": ["src/**/*"]
}
```

### 4.3 Crear `frontend/src/main.ts`

Este archivo inicia el servidor Ruby, espera a que responda y luego abre la ventana Electron.

```typescript
import { app, BrowserWindow, dialog } from 'electron';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';

let rubyServer: ChildProcess;

function startRubyBackend() {
  const backendPath = path.join(__dirname, '../../backend');
  rubyServer = spawn('bundle', ['exec', 'ruby', 'app.rb'], {
    cwd: backendPath,
    shell: true,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  rubyServer.stdout?.on('data', (data: Buffer) => console.log(`[backend] ${data.toString().trim()}`));
  rubyServer.stderr?.on('data', (data: Buffer) => console.error(`[backend] ${data.toString().trim()}`));
  rubyServer.on('error', (error) => console.error('No se pudo iniciar el backend:', error));
}

function waitForBackend(): Promise<void> {
  const deadline = Date.now() + 15000;
  return new Promise((resolve, reject) => {
    const check = () => {
      const request = http.get('http://127.0.0.1:4567/students', (response) => {
        response.resume();
        if (response.statusCode === 200) {
          resolve();
        } else {
          retry(new Error(`El backend respondió con HTTP ${response.statusCode}`));
        }
      });
      request.setTimeout(1000, () => request.destroy(new Error('Tiempo de espera agotado')));
      request.on('error', retry);
    };
    const retry = (error: Error) => {
      if (Date.now() >= deadline) {
        reject(new Error(`El backend no estuvo disponible: ${error.message}`));
        return;
      }
      setTimeout(check, 300);
    };
    check();
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 980,
    height: 650,
    webPreferences: { nodeIntegration: true, contextIsolation: false }
  });
  win.loadFile(path.join(__dirname, '../index.html'));
}

app.whenReady().then(async () => {
  startRubyBackend();
  try {
    await waitForBackend();
    createWindow();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    dialog.showErrorBox('Error al iniciar', message);
    app.quit();
  }
});

app.on('will-quit', () => {
  if (!rubyServer) return;
  if (process.platform === 'win32' && rubyServer.pid) {
    spawn('taskkill', ['/pid', String(rubyServer.pid), '/t', '/f'], { windowsHide: true });
  } else {
    rubyServer.kill();
  }
});
```

### 4.4 Crear `frontend/src/renderer.ts`

Este archivo obtiene y muestra los registros, y conecta los botones del formulario con la API.

```typescript
interface Student {
  id?: number;
  matricula: string;
  nombre: string;
  carrera: string;
  promedio: number;
}

const API_URL = 'http://127.0.0.1:4567/students';
const form = document.getElementById('studentForm') as HTMLFormElement;
const studentIdInput = document.getElementById('studentId') as HTMLInputElement;
const matriculaInput = document.getElementById('matricula') as HTMLInputElement;
const nombreInput = document.getElementById('nombre') as HTMLInputElement;
const carreraInput = document.getElementById('carrera') as HTMLInputElement;
const promedioInput = document.getElementById('promedio') as HTMLInputElement;
const submitBtn = document.getElementById('submitBtn') as HTMLButtonElement;
const cancelBtn = document.getElementById('cancelBtn') as HTMLButtonElement;
const tableBody = document.getElementById('studentsTableBody') as HTMLTableSectionElement;
const studentDialog = document.getElementById('studentDialog') as HTMLDialogElement;
const viewDialog = document.getElementById('viewDialog') as HTMLDialogElement;
const dialogTitle = document.getElementById('dialogTitle') as HTMLHeadingElement;
const newStudentBtn = document.getElementById('newStudentBtn') as HTMLButtonElement;
const closeDialog = document.getElementById('closeDialog') as HTMLButtonElement;
const closeViewDialog = document.getElementById('closeViewDialog') as HTMLButtonElement;
const studentDetails = document.getElementById('studentDetails') as HTMLDivElement;

async function loadStudents() {
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error(`El servidor respondió con HTTP ${res.status}`);
  const students: Student[] = await res.json();
  renderTable(students);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = studentIdInput.value;
  const studentData: Student = {
    matricula: matriculaInput.value.trim(),
    nombre: nombreInput.value.trim(),
    carrera: carreraInput.value,
    promedio: parseFloat(promedioInput.value)
  };
  const method = id ? 'PUT' : 'POST';
  const url = id ? `${API_URL}/${id}` : API_URL;
  submitBtn.disabled = true;
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(studentData)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || `El servidor respondió con HTTP ${res.status}`);
    }
    resetForm();
    await loadStudents();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    alert(`No se pudo guardar el alumno: ${message}`);
  } finally {
    submitBtn.disabled = false;
  }
});

function editStudent(s: Student) {
  studentIdInput.value = String(s.id);
  matriculaInput.value = s.matricula;
  nombreInput.value = s.nombre;
  carreraInput.value = s.carrera;
  promedioInput.value = String(s.promedio);
  dialogTitle.textContent = 'Editar Alumno';
  submitBtn.textContent = 'Actualizar Alumno';
  studentDialog.showModal();
}

function viewStudent(s: Student) {
  studentDetails.innerHTML =
    `<strong>Nombre:</strong> ${s.nombre}<br>` +
    `<strong>Apellido:</strong> ${s.carrera}<br>` +
    `<strong>Edad:</strong> ${s.promedio}<br>` +
    `<strong>Correo:</strong> ${s.matricula}`;
  viewDialog.showModal();
}

async function deleteStudent(id: number) {
  if (!confirm('Eliminar este registro?')) return;
  await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  loadStudents();
}

function resetForm() {
  form.reset();
  studentIdInput.value = '';
  dialogTitle.textContent = 'Nuevo Alumno';
  submitBtn.textContent = 'Registrar Alumno';
  studentDialog.close();
}

function renderTable(students: Student[]) {
  tableBody.innerHTML = '';
  students.forEach((s) => {
    const row = document.createElement('tr');
    row.innerHTML =
      `<td><button class="action-btn btn-view">View</button><button class="action-btn btn-edit">Edit</button><button class="action-btn btn-del">Delete</button></td>` +
      `<td>${s.nombre}</td><td>${s.carrera}</td><td>${Number.isInteger(s.promedio) ? s.promedio : s.promedio.toFixed(1)}</td><td>${s.matricula}</td>`;
    row.querySelector('.btn-view')?.addEventListener('click', () => viewStudent(s));
    row.querySelector('.btn-edit')?.addEventListener('click', () => editStudent(s));
    row.querySelector('.btn-del')?.addEventListener('click', () => deleteStudent(s.id!));
    tableBody.appendChild(row);
  });
}

cancelBtn.addEventListener('click', resetForm);
newStudentBtn.addEventListener('click', () => {
  resetForm();
  studentDialog.showModal();
});
closeDialog.addEventListener('click', () => studentDialog.close());
closeViewDialog.addEventListener('click', () => viewDialog.close());

window.addEventListener('DOMContentLoaded', () => {
  loadStudents().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    alert(`No se pudo cargar la lista de alumnos: ${message}`);
  });
});
```

### 4.5 Crear `frontend/index.html`

Los identificadores del HTML deben coincidir con los que consulta `renderer.ts`.

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Registro de Alumnos</title>
  <style>
    body { margin: 0; padding: 38px 12px; background: #f5f5f5; color: #111827; font-family: Arial, sans-serif; }
    .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 30px; }
    button { border: 0; border-radius: 4px; padding: 8px 12px; cursor: pointer; font-weight: bold; }
    #newStudentBtn, #submitBtn { background: #087bd2; color: white; }
    table { width: 100%; border-collapse: collapse; background: white; }
    th { padding: 10px; background: #1f1f1f; color: white; text-align: left; }
    td { padding: 10px; border-bottom: 1px solid #ddd; }
    dialog { width: min(520px, calc(100vw - 32px)); border: 0; border-radius: 6px; padding: 16px; }
    dialog::backdrop { background: rgba(0, 0, 0, 0.32); }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 16px 0; }
    label { display: block; margin-bottom: 5px; font-weight: bold; }
    input { width: 100%; height: 34px; box-sizing: border-box; padding: 7px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }
    .btn-view { background: #7bb9ef; }
    .btn-edit { background: #ffc107; }
    .btn-del, #cancelBtn { background: #ef9999; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Lista de Alumnos</h1>
    <button type="button" id="newStudentBtn">Nuevo Alumno</button>
  </div>
  <table>
    <thead>
      <tr><th>Acciones</th><th>Nombre</th><th>Apellido</th><th>Edad</th><th>Correo</th></tr>
    </thead>
    <tbody id="studentsTableBody"></tbody>
  </table>

  <dialog id="studentDialog">
    <h2 id="dialogTitle">Nuevo Alumno</h2>
    <form id="studentForm">
      <input type="hidden" id="studentId">
      <div class="form-grid">
        <div><label for="nombre">Nombre</label><input id="nombre" required></div>
        <div><label for="carrera">Apellido</label><input id="carrera" required></div>
        <div><label for="promedio">Edad</label><input type="number" id="promedio" min="1" max="100" required></div>
        <div><label for="matricula">Correo</label><input type="email" id="matricula" required></div>
      </div>
      <div class="form-actions">
        <button type="button" id="cancelBtn">Cancelar</button>
        <button type="submit" id="submitBtn">Registrar Alumno</button>
        <button type="button" id="closeDialog" aria-label="Cerrar">Cerrar</button>
      </div>
    </form>
  </dialog>

  <dialog id="viewDialog">
    <h2>Detalles del alumno</h2>
    <div id="studentDetails"></div>
    <button type="button" id="closeViewDialog">Cerrar</button>
  </dialog>
  <script src="./dist/renderer.js"></script>
</body>
</html>
```

### 4.6 Instalar dependencias del frontend

Desde la raíz del proyecto:

```powershell
Set-Location .\frontend
npm install
Set-Location ..
```

`npm install` crea `frontend/package-lock.json` e instala Electron, TypeScript y los tipos de Node.js.

## 5. Iniciar y comprobar el proyecto

Desde PowerShell, entra en `frontend` e inicia la aplicación:

```powershell
Set-Location .\frontend
npm start
```

El comando compila TypeScript, inicia el backend Ruby y abre la ventana de Electron. En el primer inicio se crea `backend/alumnos.db` y la tabla `students`. No hace falta abrir una terminal adicional para el backend.

Para comprobarlo, agrega un alumno desde **Nuevo Alumno** y verifica que aparezca en la tabla. Cierra y vuelve a abrir la aplicación; los datos deben conservarse.

## 6. Conocer la pantalla principal

La pantalla principal muestra una tabla con las columnas **Acciones**, **Nombre**, **Apellido**, **Edad** y **Correo**. En **Acciones** aparecen los botones `View`, `Edit` y `Delete`.

Si todavía no hay registros, la tabla aparece vacía. Usa **Nuevo Alumno** para agregar el primero.

## 7. Registrar un alumno

1. Selecciona **Nuevo Alumno**.
2. Completa todos los campos:
   - **Nombre:** nombre del alumno.
   - **Apellido:** apellido del alumno.
   - **Edad:** número entre 1 y 100.
   - **Correo:** dirección de correo válida.
3. Selecciona **Registrar Alumno**.
4. Comprueba que el alumno aparezca en la tabla.

El correo se guarda en el campo `matricula` y debe ser único. Si ya está registrado, la aplicación mostrará un error.

Para cerrar el formulario sin guardar, selecciona **Cancelar** o **Cerrar**. Los datos no guardados se perderán.

## 8. Consultar los datos de un alumno

1. Busca el registro correspondiente en la tabla.
2. Selecciona **View**.
3. Revisa los datos mostrados y selecciona **Cerrar**.

## 9. Editar un alumno

1. Busca el alumno en la tabla y selecciona **Edit**.
2. Modifica los campos que necesites.
3. Comprueba que todos estén completos y que la edad esté entre 1 y 100.
4. Selecciona **Actualizar Alumno**.
5. Comprueba que los cambios aparezcan en la tabla.

## 10. Eliminar un alumno

1. Busca el registro y selecciona **Delete**.
2. Acepta el mensaje de confirmación para eliminarlo o cancela para conservarlo.
3. Comprueba que el alumno ya no aparezca en la tabla.

La eliminación no se puede deshacer desde la aplicación.

## 11. Guardado y cuidado de los datos

Los registros se almacenan localmente en `backend/alumnos.db`; no se sincronizan entre computadoras. No compartas ni publiques este archivo, porque puede contener datos personales.

Para hacer una copia de seguridad, cierra la aplicación y copia `backend/alumnos.db` a una ubicación segura. Para restaurarla, cierra la aplicación y coloca la copia en esa misma ruta.

## 12. Solución de problemas

### `bundle` no se reconoce

Comprueba que Ruby y Bundler estén instalados y disponibles en PowerShell. Cierra y vuelve a abrir PowerShell después de instalarlos.

### `npm` no se reconoce o falla la instalación

Comprueba que Node.js esté instalado. Revisa las versiones con `node --version` y `npm --version`.

### La aplicación no abre o el backend no está disponible

1. Comprueba que `bundle install` haya terminado correctamente dentro de `backend`.
2. Cierra la aplicación e inténtalo de nuevo con `npm start` desde `frontend`.
3. Comprueba que el puerto local `4567` no esté siendo utilizado por otra aplicación.

### La tabla está vacía

Significa que todavía no hay alumnos guardados en la base de datos local. Selecciona **Nuevo Alumno** para registrar uno.

## 13. Cierre

Cierra la ventana de la aplicación cuando termines. El backend se inicia junto con Electron y se detiene al cerrar la aplicación. Los registros guardados permanecen en la base de datos local.
