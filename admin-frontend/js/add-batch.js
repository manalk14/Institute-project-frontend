import { API_BASE_URL } from "./config.js";

fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    const navbar = document.getElementById("mainNavbar");
    if (navbar) {
      window.addEventListener("scroll", () => {
        if (window.scrollY > 50) {
          navbar.classList.add("navbar-scrolled");
        } else {
          navbar.classList.remove("navbar-scrolled");
        }
      });
    }
  });

// =========================
// CONFIGURATION
// =========================
const API_URL = `${API_BASE_URL}/program/batches/`;
const COURSES_API_URL = `${API_BASE_URL}/program/courses/`;

// =========================
// DOM ELEMENTS
// =========================
const batchForm = document.getElementById("batchForm");
const courseSelect = document.getElementById("course");
const startDateInput = document.getElementById("datepicker");
const endDateInput = document.getElementById("endDatePicker");
const batchesTableBody = document.getElementById("batchesTableBody");
const loadingRow = document.getElementById("loadingRow");
const searchInput = document.getElementById("searchInput");
const batchCountEl = document.getElementById("batchCount");
const alertPlaceholder = document.getElementById("alertPlaceholder");
const modalTitle = document.getElementById("modalTitle");
const saveBtnText = document.getElementById("saveBtnText");
const saveBtn = document.getElementById("saveBtn");
const formLoader = document.getElementById("formLoader");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const deleteBatchCodeEl = document.getElementById("deleteBatchCode");
const deleteLoader = document.getElementById("deleteLoader");

// =========================
// STATE
// =========================
let batches = [];
let filteredBatches = [];
let editingBatchId = null;
let deletingBatchId = null;

// Bootstrap modal instances
let batchModal;
let deleteModal;

// =========================
// INITIALIZE
// =========================
document.addEventListener('DOMContentLoaded', () => {
  batchModal = new bootstrap.Modal(document.getElementById('batchModal'));
  deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
  
  loadCourses();
  loadBatches();
  
  // Event listeners
  batchForm.addEventListener('submit', handleFormSubmit);
  searchInput.addEventListener('input', handleSearch);
  confirmDeleteBtn.addEventListener('click', handleDeleteConfirm);
  
  // Reset form when modal is closed
  document.getElementById('batchModal').addEventListener('hidden.bs.modal', resetForm);
});

// =========================
// ALERT SYSTEM
// =========================
function showAlert(message, type = 'success') {
  const alertHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
  alertPlaceholder.innerHTML = alertHTML;
  
  // Auto dismiss after 5 seconds
  setTimeout(() => {
    const alert = alertPlaceholder.querySelector('.alert');
    if (alert) {
      alert.classList.remove('show');
      setTimeout(() => alertPlaceholder.innerHTML = '', 150);
    }
  }, 5000);
}

// =========================
// LOAD COURSES
// =========================
async function loadCourses() {
  try {
    const response = await fetch(COURSES_API_URL);
    if (!response.ok) throw new Error('Failed to load courses');
    
    const courses = await response.json();
    courseSelect.innerHTML = '<option value="">-- Select course --</option>';
    
    courses.forEach(course => {
      const option = document.createElement("option");
      option.value = course.id;
      option.textContent = course.name;
      courseSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading courses:', error);
    showAlert('Failed to load courses', 'danger');
  }
}

// =========================
// LOAD BATCHES
// =========================
async function loadBatches() {
  try {
    loadingRow.classList.remove('d-none');
    batchesTableBody.innerHTML = '<tr id="loadingRow"><td colspan="3" class="text-center py-4"><div class="d-flex justify-content-center align-items-center"><div class="spinner-border spinner-border-sm me-2" role="status"></div><span>Loading batches...</span></div></td></tr>';
    
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Failed to load batches');
    
    batches = await response.json();
    filteredBatches = [...batches];
    
    renderBatches();
  } catch (error) {
    console.error('Error loading batches:', error);
    showAlert('Failed to load batches', 'danger');
    batchesTableBody.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-danger">Failed to load batches</td></tr>';
  }
}

// =========================
// RENDER BATCHES
// =========================
function renderBatches() {
  batchesTableBody.innerHTML = '';
  
  if (filteredBatches.length === 0) {
    batchesTableBody.innerHTML = `
      <tr>
        <td colspan="3" class="text-center py-5">
          <i class="bi bi-inbox display-4 text-muted"></i>
          <p class="mt-3 mb-0 text-muted">No batches found</p>
        </td>
      </tr>
    `;
    batchCountEl.textContent = '0 batches found';
    return;
  }
  
  filteredBatches.forEach(batch => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="fw-bold">${escapeHtml(batch.name)}</div>
        <small class="text-muted">
          ${formatDate(batch.start_date)} - ${formatDate(batch.end_date)}
        </small>
      </td>
      <td>
        <span class="badge bg-primary">${escapeHtml(batch.course_detail.name)}</span>
        <div class="small text-muted mt-1">${batch.course_detail.duration_months} months</div>
      </td>
      <td class="text-center">
        <div class="btn-group btn-group-sm" role="group">
          <button class="btn btn-outline-primary" onclick="editBatch(${batch.id})" title="Edit">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-outline-danger" onclick="deleteBatch(${batch.id})" title="Delete">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </td>
    `;
    batchesTableBody.appendChild(row);
  });
  
  batchCountEl.textContent = `${filteredBatches.length} batch${filteredBatches.length !== 1 ? 'es' : ''} found`;
}

// =========================
// FORM SUBMIT
// =========================
async function handleFormSubmit(e) {
  e.preventDefault();
  
  const courseId = courseSelect.value;
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;
  
  if (!courseId || !startDate || !endDate) {
    showAlert('Please fill in all required fields', 'danger');
    return;
  }
  
  if (new Date(endDate) <= new Date(startDate)) {
    showAlert('End date must be after start date', 'danger');
    return;
  }
  
  // Disable form and show loader
  saveBtn.disabled = true;
  formLoader.classList.remove('d-none');
  
  // Generate batch name from dates (e.g., "Batch 2026-A")
  const year = new Date(startDate).getFullYear();
  const month = new Date(startDate).getMonth();
  const batchLetter = String.fromCharCode(65 + month); // A for Jan, B for Feb, etc.
  const batchName = `Batch ${year}-${batchLetter}`;
  
  const payload = {
    name: batchName,
    course: courseId, // Django expects 'course', not 'course_id'
    start_date: startDate,
    end_date: endDate
  };
  
  console.log('Sending payload:', payload);
  
  try {
    let response;
    if (editingBatchId) {
      // Update existing batch
      response = await fetch(`${API_URL}${editingBatchId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      // Create new batch
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }
    
    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);
      let errorMessage = 'Failed to save batch';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
      } catch (e) {
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    
    const result = await response.json();
    console.log('Save result:', result);
    
    showAlert(
      editingBatchId ? 'Batch updated successfully!' : 'Batch created successfully!',
      'success'
    );
    
    batchModal.hide();
    resetForm();
    await loadBatches();
    
  } catch (error) {
    console.error('Error saving batch:', error);
    showAlert(error.message || 'Failed to save batch', 'danger');
  } finally {
    saveBtn.disabled = false;
    formLoader.classList.add('d-none');
  }
}

// =========================
// EDIT BATCH
// =========================
function editBatch(id) {
  const batch = batches.find(b => b.id === id);
  if (!batch) {
    showAlert('Batch not found', 'danger');
    return;
  }
  
  editingBatchId = id;
  modalTitle.textContent = 'Edit Batch';
  saveBtnText.textContent = 'Update Batch';
  
  courseSelect.value = batch.course.id;
  startDateInput.value = batch.start_date;
  endDateInput.value = batch.end_date;
  
  batchModal.show();
}

// =========================
// DELETE BATCH
// =========================
function deleteBatch(id) {
  const batch = batches.find(b => b.id === id);
  if (!batch) {
    showAlert('Batch not found', 'danger');
    return;
  }
  
  deletingBatchId = id;
  deleteBatchCodeEl.textContent = batch.name;
  deleteModal.show();
}

async function handleDeleteConfirm() {
  if (!deletingBatchId) return;
  
  confirmDeleteBtn.disabled = true;
  deleteLoader.classList.remove('d-none');
  
  try {
    const response = await fetch(`${API_URL}${deletingBatchId}/`, {
      method: 'DELETE'
    });
    
    if (!response.ok) throw new Error('Failed to delete batch');
    
    showAlert('Batch deleted successfully!', 'success');
    deleteModal.hide();
    deletingBatchId = null;
    await loadBatches();
    
  } catch (error) {
    console.error('Error deleting batch:', error);
    showAlert('Failed to delete batch', 'danger');
  } finally {
    confirmDeleteBtn.disabled = false;
    deleteLoader.classList.add('d-none');
  }
}

// =========================
// SEARCH
// =========================
function handleSearch(e) {
  const searchTerm = e.target.value.toLowerCase().trim();
  
  if (!searchTerm) {
    filteredBatches = [...batches];
  } else {
    filteredBatches = batches.filter(batch => 
      batch.name.toLowerCase().includes(searchTerm) ||
      batch.course.name.toLowerCase().includes(searchTerm)
    );
  }
  
  renderBatches();
}

// =========================
// RESET FORM
// =========================
function resetForm() {
  batchForm.reset();
  editingBatchId = null;
  modalTitle.textContent = 'Add New Batch';
  saveBtnText.textContent = 'Save Batch';
}

// =========================
// UTILITY FUNCTIONS
// =========================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// Make functions globally available for onclick handlers
window.editBatch = editBatch;
window.deleteBatch = deleteBatch;