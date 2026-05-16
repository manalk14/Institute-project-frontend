import { API_BASE_URL } from "./config.js";


fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    const navbar = document.getElementById("mainNavbar");

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    });
  });

// =========================
// CONFIGURATION
// =========================
const API_URL = `${API_BASE_URL}/program/study_materials/`;
const COURSES_API_URL = `${API_BASE_URL}/program/courses/`;

// DOM ELEMENTS
const noteForm = document.getElementById("noteForm");
const courseSelect = document.getElementById("course");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const fileInput = document.getElementById("file");
const notesTableBody = document.getElementById("notesTableBody");
const loadingRow = document.getElementById("loadingRow");
const searchInput = document.getElementById("searchInput");
const noteCountEl = document.getElementById("noteCount");
const alertPlaceholder = document.getElementById("alertPlaceholder");
const modalTitle = document.getElementById("modalTitle");
const saveBtnText = document.getElementById("saveBtnText");
const saveBtn = document.getElementById("saveBtn");
const formLoader = document.getElementById("formLoader");

// STATE
let notes = [];
let filteredNotes = [];
let editingNoteId = null;

// Bootstrap modal
let noteModal;

// INITIALIZE
document.addEventListener('DOMContentLoaded', () => {
  noteModal = new bootstrap.Modal(document.getElementById('noteModal'));

  loadCourses();
  loadNotes();

  noteForm.addEventListener('submit', handleFormSubmit);
  searchInput.addEventListener('input', handleSearch);

  document.getElementById('noteModal').addEventListener('hidden.bs.modal', resetForm);
});

// =========================
// ALERT
function showAlert(message, type = 'success') {
  const alertHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
  alertPlaceholder.innerHTML = alertHTML;
  setTimeout(() => alertPlaceholder.innerHTML = '', 5000);
}

// =========================
// LOAD COURSES

async function loadCourses() {
  try {
    const res = await fetch(COURSES_API_URL);
    const courses = await res.json();
    courseSelect.innerHTML = '<option value="">-- Select course --</option>';
    courses.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      courseSelect.appendChild(opt);
    });
  } catch {
    showAlert('Failed to load courses', 'danger');
  }
}

// =========================
// LOAD NOTES
async function loadNotes() {
  notesTableBody.innerHTML = '<tr><td colspan="3" class="text-center py-4">Loading...</td></tr>';
  try {
    const res = await fetch(API_URL);
    notes = await res.json();
    filteredNotes = [...notes];
    renderNotes();
  } catch {
    notesTableBody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-4">Failed to load notes</td></tr>';
  }
}

// =========================
// RENDER NOTES
function renderNotes() {
  notesTableBody.innerHTML = '';

  if (!filteredNotes.length) {
    notesTableBody.innerHTML = `<tr><td colspan="3" class="text-center py-5">No notes found</td></tr>`;
    noteCountEl.textContent = '0 notes found';
    return;
  }

  filteredNotes.forEach(note => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="fw-bold">${escapeHtml(note.title)}</div>
        <small class="text-muted">${escapeHtml(note.description)}</small>
      </td>
      <td>
        <span class="badge bg-primary">${escapeHtml(note.course_detail.name)}</span>
        <div class="small text-muted">${note.course_detail.duration_months} months</div>
      </td>
      <td class="text-center">
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-secondary" onclick="viewFile('${note.file}')">
            <i class="bi bi-eye"></i>
          </button>
          <button class="btn btn-outline-primary" onclick="editNote(${note.id})">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-outline-danger" onclick="deleteNote(${note.id})">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </td>
    `;
    notesTableBody.appendChild(row);
  });

  noteCountEl.textContent = `${filteredNotes.length} note${filteredNotes.length !== 1 ? 's' : ''} found`;
}

// =========================
// VIEW FILE
function viewFile(url) {
  if (!url) {
    showAlert('No file found for this note', 'danger');
    return;
  }
  window.open(url, "_blank");
}

window.viewFile = viewFile;

// =========================
// FORM SUBMIT
async function handleFormSubmit(e) {
  e.preventDefault();

  const course = courseSelect.value;
  const title = titleInput.value;
  const description = descriptionInput.value;
  const file = fileInput.files[0];

  if (!course || !title || !file) return showAlert('Fill all required fields', 'danger');

  saveBtn.disabled = true;
  formLoader.classList.remove('d-none');

  const formData = new FormData();
  formData.append('course', course);
  formData.append('title', title);
  formData.append('description', description);
  formData.append('file', file);

  try {
    let res;

    if (editingNoteId) {
      res = await fetch(`${API_URL}${editingNoteId}/`, {
        method: 'PUT',
        body: formData
      });
    } else {
      res = await fetch(API_URL, {
        method: 'POST',
        body: formData
      });
    }

    if (!res.ok) throw new Error('Failed to save note');

    showAlert(editingNoteId ? 'Note updated!' : 'Note added!', 'success');
    noteModal.hide();
    resetForm();
    await loadNotes();

  } catch (err) {
    showAlert(err.message || 'Failed to save note', 'danger');
  } finally {
    saveBtn.disabled = false;
    formLoader.classList.add('d-none');
  }
}

// =========================
// EDIT NOTE
function editNote(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return showAlert('Note not found', 'danger');

  editingNoteId = id;
  modalTitle.textContent = 'Edit Note';
  saveBtnText.textContent = 'Update Note';

  courseSelect.value = note.course;
  titleInput.value = note.title;
  descriptionInput.value = note.description;

  noteModal.show();
}

window.editNote = editNote;

// =========================
// DELETE NOTE
async function deleteNote(id) {
  if (!confirm('Are you sure you want to delete this note?')) return;

  try {
    const res = await fetch(`${API_URL}${id}/`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete note');

    showAlert('Note deleted!', 'success');
    await loadNotes();

  } catch (err) {
    showAlert(err.message || 'Failed to delete note', 'danger');
  }
}

window.deleteNote = deleteNote;

// =========================
// SEARCH
function handleSearch(e) {
  const term = e.target.value.toLowerCase();

  filteredNotes = notes.filter(n =>
    n.title.toLowerCase().includes(term) ||
    n.description.toLowerCase().includes(term) ||
    n.course_detail.name.toLowerCase().includes(term)
  );

  renderNotes();
}

// =========================
// RESET FORM
function resetForm() {
  noteForm.reset();
  editingNoteId = null;
  modalTitle.textContent = 'Add New Note';
  saveBtnText.textContent = 'Save Note';
}

// =========================
// UTILS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
