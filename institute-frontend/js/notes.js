import { API_BASE_URL } from "./config.js";
fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-condainer").innerHTML = html;

    const navbar = document.getElementById("mainNavbar");
    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    });
  });

// API URL
const STUDY_API = `${API_BASE_URL}/program/study_materials/`;

// Get file icon based on type
function getFileIcon(fileType) {
  const icons = {
    'pdf': 'bi-file-earmark-pdf',
    'doc': 'bi-file-earmark-word',
    'docx': 'bi-file-earmark-word',
    'ppt': 'bi-file-earmark-ppt',
    'pptx': 'bi-file-earmark-ppt',
    'txt': 'bi-file-earmark-text',
    'xls': 'bi-file-earmark-excel',
    'xlsx': 'bi-file-earmark-excel',
    'jpg': 'bi-file-earmark-image',
    'png': 'bi-file-earmark-image',
    'zip': 'bi-file-earmark-zip'
  };
  return icons[fileType] || 'bi-file-earmark';
}


// Fetch notes from API
async function fetchNotes() {
  try {
    const response = await fetch(STUDY_API);
    const notes = await response.json();
    renderNotesTable(notes);
  } catch (error) {
    console.error("Error fetching notes:", error);
  }
}

// Render table dynamically
function renderNotesTable(notesData) {
  const tableBody = document.getElementById('notesTableBody');
  const noNotesMessage = document.getElementById('noNotesMessage');

  tableBody.innerHTML = '';

  if (!notesData || notesData.length === 0) {
    noNotesMessage.style.display = 'block';
    return;
  }

  noNotesMessage.style.display = 'none';

  notesData.forEach(note => {
    const row = document.createElement('tr');
    console.log(note.course_detail.name)
    row.classList.add('fade-in');

    // Extract file type from URL
    const fileName = note.file.split("/").pop();
    const fileType = fileName.split('.').pop().toLowerCase();
    const fileIcon = getFileIcon(fileType);

    row.innerHTML = `
      <td>${note.id}</td>
      <td class="course-name">${note.course_detail.name}</td>
      <td class="topic-name">${note.title}</td>
      <td>
        <div class="file-info">
          <i class="bi ${fileIcon} file-icon"></i>
          <span class="file-name" title="${fileName}">${fileName}</span>
          <a href="${note.file}" target="_blank" class="btn-view">View</a>
        </div>
      </td>
      <td>
        <div class="action-buttons">
          <a href="${note.file}" download class="btn-download">
            <i class="bi bi-download"></i>
            Download
          </a>
        </div>
      </td>
    `;

    tableBody.appendChild(row);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  fetchNotes();
});
