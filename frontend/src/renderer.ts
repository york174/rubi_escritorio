interface Student { id?: number; matricula: string; nombre: string; carrera: string; promedio: number; }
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
  const studentData: Student = { matricula: matriculaInput.value.trim(), nombre: nombreInput.value.trim(), carrera: carreraInput.value, promedio: parseFloat(promedioInput.value) };
  const method = id ? 'PUT' : 'POST';
  const url = id ? `${API_URL}/${id}` : API_URL;
  submitBtn.disabled = true;
  try {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(studentData) });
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
