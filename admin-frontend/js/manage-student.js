document.addEventListener("DOMContentLoaded", () => {

  // ==============================
  // LOAD NAVBAR
  // ==============================
  fetch("../frontend/Header.html")
    .then(response => response.text())
    .then(html => {
      document.getElementById("nav-container").innerHTML = html;
      const navbar = document.getElementById("mainNavbar");
      window.addEventListener("scroll", () => {
        if (window.scrollY > 50) navbar.classList.add("navbar-scrolled");
        else navbar.classList.remove("navbar-scrolled");
      });
    });

  // ==============================
  // GLOBAL VARIABLES
  // ==============================
  let statesData = [];
  let currentStudentData = [];
  let selectedStudentForEdit = null;
  let editSelectedPhotoFile = null;
  let editSelectedDocumentFile = null;
  let editCameraStream = null;

  // Pagination & search state
  let allUsersData = [];
  let currentPage = 1;
  const PAGE_SIZE = 10;

  // DOM ELEMENTS
  const tableBody = document.getElementById("courseTableBody");

  // Edit Modal Elements
  const editState = document.getElementById("editState");
  const editDistrict = document.getElementById("editDistrict");
  const editCourseSelect = document.getElementById("editCourse");
  const editBatchSelect = document.getElementById("editBatch");
  const editStartCameraBtn = document.getElementById("editStartCameraBtn");
  const editUploadPhotoBtn = document.getElementById("editUploadPhotoBtn");
  const editUploadPhotoInput = document.getElementById("editUploadPhoto");
  const editVideo = document.getElementById("editCameraStream");
  const editPhotoPreview = document.getElementById("editPhotoPreview");
  const editUploadDocumentInput = document.getElementById("editUploadDocument");
  const editUploadDocumentBtn = document.getElementById("editUploadDocumentBtn");
  const editDocumentLabel = document.getElementById("editDocumentName");

  // Create Modal Elements
  const createState = document.getElementById("createState");
  const createDistrict = document.getElementById("createDistrict");
  const createUploadPhotoBtn = document.getElementById("createUploadPhotoBtn");
  const createUploadPhotoInput = document.getElementById("createUploadPhoto");
  const createPhotoPreview = document.getElementById("createPhotoPreview");
  const createUploadDocumentBtn = document.getElementById("createUploadDocumentBtn");
  const createUploadDocumentInput = document.getElementById("createUploadDocument");
  const createDocumentLabel = document.getElementById("createDocumentName");

  // FIX #5: Consistent default photo path
  const DEFAULT_PHOTO = "../assets/img/default-user.png";
  if (editPhotoPreview) editPhotoPreview.src = DEFAULT_PHOTO;
  if (createPhotoPreview) createPhotoPreview.src = DEFAULT_PHOTO;

  // ==============================
  // LOAD ALL USERS
  // ==============================
  function loadAllUsers() {
    fetch("http://127.0.0.1:5000/student/user-view/")
      .then(res => res.json())
      .then(data => {
        if (!Array.isArray(data)) {
          allUsersData = [];
        } else {
          allUsersData = data;
        }
        currentPage = 1;
        renderTable();
        renderPagination();
      })
      .catch(err => {
        console.error("Error loading users:", err);
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Error loading users</td></tr>`;
      });
  }
  loadAllUsers();

  // ==============================
  // RENDER TABLE (with pagination support)
  // ==============================
  function renderTable(filtered) {
    const source = filtered !== undefined ? filtered : allUsersData;
    const total = source.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageData = source.slice(start, start + PAGE_SIZE);

    tableBody.innerHTML = "";

    if (pageData.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No users found</td></tr>`;
      document.getElementById("pageInfo").textContent = "";
      return;
    }

    document.getElementById("pageInfo").textContent =
      `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, total)} of ${total} students`;

    pageData.forEach((user, index) => {
      let buttons = "";

      if (user.completion.percentage === 0) {
        buttons = `
          <button class="btn btn-sm btn-primary edit-btn" data-id="${user.id}">Add Student</button>
          <button class="btn btn-sm btn-warning delete-btn" data-id="${user.id}">Delete</button>
        `;
      } else if (user.completion.percentage > 0 && user.completion.percentage < 100) {
        buttons = `
          <button class="btn btn-sm btn-success edit-btn" data-id="${user.id}">Complete Registration</button>
          <button class="btn btn-sm btn-info view-btn" data-id="${user.id}">View</button>
          <button class="btn btn-sm btn-warning delete-btn" data-id="${user.id}">Delete</button>
        `;
      } else if (user.completion.percentage === 100) {
        buttons = `
          <button class="btn btn-sm btn-secondary edit-btn" data-id="${user.id}">Completed</button>
          <button class="btn btn-sm btn-info view-btn" data-id="${user.id}">View</button>
          <button class="btn btn-sm btn-warning delete-btn" data-id="${user.id}">Delete</button>
        `;
      }

      tableBody.innerHTML += `
        <tr>
          <td>${start + index + 1}</td>
          <td style="text-align:left;">${user.first_name} ${user.last_name}</td>
          <td>${user.email}</td>
          <td><span class="badge bg-info text-dark">${user.completion.percentage}% Completed</span></td>
          <td>${buttons}</td>
        </tr>
      `;
    });

    attachViewButtonListeners();
    attachEditButtonListeners();
    attachDeleteButtonListeners();
    renderPagination(source);
  }

  // ==============================
  // FIX #10: PAGINATION
  // ==============================
  function renderPagination(filtered) {
    const source = filtered !== undefined ? filtered : allUsersData;
    const totalPages = Math.max(1, Math.ceil(source.length / PAGE_SIZE));
    const container = document.getElementById("paginationContainer");
    container.innerHTML = "";

    if (totalPages <= 1) return;

    const ul = document.createElement("ul");
    ul.className = "pagination justify-content-center";

    const addPage = (label, page, disabled, active) => {
      const li = document.createElement("li");
      li.className = `page-item${disabled ? " disabled" : ""}${active ? " active" : ""}`;
      const a = document.createElement("a");
      a.className = "page-link";
      a.href = "#";
      a.innerHTML = label;
      if (!disabled) {
        a.addEventListener("click", e => {
          e.preventDefault();
          currentPage = page;
          renderTable(filtered);
        });
      }
      li.appendChild(a);
      ul.appendChild(li);
    };

    addPage("&laquo;", currentPage - 1, currentPage === 1);
    for (let i = 1; i <= totalPages; i++) {
      addPage(i, i, false, i === currentPage);
    }
    addPage("&raquo;", currentPage + 1, currentPage === totalPages);

    container.appendChild(ul);
  }

  // ==============================
  // FIX #9: SEARCH FUNCTIONALITY
  // ==============================
  document.getElementById("searchBtn").addEventListener("click", function (e) {
    e.preventDefault();
    const nameQuery = document.getElementById("studentName").value.trim().toLowerCase();
    const emailQuery = document.getElementById("studentEmail").value.trim().toLowerCase();

    const filtered = allUsersData.filter(user => {
      const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
      const email = user.email.toLowerCase();
      return fullName.includes(nameQuery) && email.includes(emailQuery);
    });

    currentPage = 1;
    renderTable(filtered);
  });
  // ==============================
  // FIX #10: EXCEL EXPORT
  // ==============================
  document.getElementById("excelBtn").addEventListener("click", () => {
    const rows = [["Sl No", "Name", "Email", "Status"]];
    allUsersData.forEach((user, i) => {
      rows.push([
        i + 1,
        `${user.first_name} ${user.last_name}`,
        user.email,
        `${user.completion.percentage}% Completed`
      ]);
    });
 
    let csvContent = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  // FIX #10: PRINT
  document.getElementById("printBtn").addEventListener("click", () => {
    window.print();
  });

  // =========================
  // BASE64 CONVERSION
  // =========================
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  // =========================
  // FIX #1: LOAD STATES & DISTRICTS FOR BOTH MODALS
  // =========================
  function populateStates(selectEl) {
    if (!selectEl) return;
    statesData.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.state;
      opt.textContent = s.state;
      selectEl.appendChild(opt);
    });
  }

  function bindStateDistrict(stateEl, districtEl) {
    if (!stateEl || !districtEl) return;
    stateEl.addEventListener("change", () => {
      const selected = statesData.find(s => s.state === stateEl.value);
      districtEl.innerHTML = '<option value="">Select District</option>';
      selected?.districts?.forEach(d => {
        const opt = document.createElement("option");
        opt.value = d;
        opt.textContent = d;
        districtEl.appendChild(opt);
      });
    });
  }

  fetch("../JS/states-and-districts.json")
    .then(res => res.json())
    .then(data => {
      statesData = data;
      populateStates(editState);
      populateStates(createState);        // FIX #1: also populate create modal
      bindStateDistrict(editState, editDistrict);
      bindStateDistrict(createState, createDistrict); // FIX #1: bind create modal
    });

  // =========================
  // LOAD COURSES
  // =========================
  if (editCourseSelect) {
    fetch("http://127.0.0.1:5000/program/courses/")
      .then(res => res.json())
      .then(data => {
        data.forEach(c => {
          const opt = document.createElement("option");
          opt.value = c.id;
          opt.textContent = c.name;
          editCourseSelect.appendChild(opt);
        });
      });
  }

  // =========================
  // LOAD BATCHES
  // =========================
  if (editBatchSelect) {
    fetch("http://127.0.0.1:5000/program/batches/")
      .then(res => res.json())
      .then(data => {
        data.forEach(b => {
          const opt = document.createElement("option");
          opt.value = b.id;
          opt.textContent = `${b.name} (${b.start_date} to ${b.end_date})`;
          editBatchSelect.appendChild(opt);
        });
      });
  }

  // =========================
  // PHOTO HANDLING - EDIT MODAL
  // =========================
  function stopEditCamera() {
    if (editCameraStream) {
      editCameraStream.getTracks().forEach(track => track.stop());
      editCameraStream = null;
    }
    if (editVideo) editVideo.style.display = "none";
    if (editStartCameraBtn) {
      const btn = editStartCameraBtn.querySelector(".btn-text");
      if (btn) btn.textContent = "Take a Photo";
    }
  }

  if (editUploadPhotoBtn && editUploadPhotoInput) {
    editUploadPhotoBtn.addEventListener("click", () => editUploadPhotoInput.click());
    editUploadPhotoInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      editSelectedPhotoFile = file;
      editPhotoPreview.src = URL.createObjectURL(file);
      stopEditCamera();
    });
  }

  // FIX #6: Camera button wired up safely (button optional in HTML)
  if (editStartCameraBtn) {
    editStartCameraBtn.addEventListener("click", async () => {
      if (!editCameraStream) {
        try {
          editCameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
          editVideo.srcObject = editCameraStream;
          editVideo.style.display = "block";
          editStartCameraBtn.querySelector(".btn-text").textContent = "Capture Photo";
        } catch {
          alert("Camera permission denied");
        }
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = editVideo.videoWidth;
        canvas.height = editVideo.videoHeight;
        canvas.getContext("2d").drawImage(editVideo, 0, 0);
        canvas.toBlob(blob => {
          editSelectedPhotoFile = new File([blob], "camera-photo.png", { type: "image/png" });
          editPhotoPreview.src = URL.createObjectURL(editSelectedPhotoFile);
          stopEditCamera();
        });
      }
    });
  }

  // =========================
  // DOCUMENT UPLOAD - EDIT MODAL
  // =========================
  if (editUploadDocumentBtn && editUploadDocumentInput) {
    editUploadDocumentBtn.addEventListener("click", () => editUploadDocumentInput.click());
    editUploadDocumentInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      editSelectedDocumentFile = file;
      editDocumentLabel.textContent = file.name;
    });
  }

  // =========================
  // FIX #2: PHOTO & DOCUMENT HANDLING - CREATE MODAL
  // =========================
  if (createUploadPhotoBtn && createUploadPhotoInput) {
    createUploadPhotoBtn.addEventListener("click", () => createUploadPhotoInput.click());
    createUploadPhotoInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      if (createPhotoPreview) createPhotoPreview.src = URL.createObjectURL(file);
    });
  }

  if (createUploadDocumentBtn && createUploadDocumentInput) {
    createUploadDocumentBtn.addEventListener("click", () => createUploadDocumentInput.click());
    createUploadDocumentInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      if (createDocumentLabel) createDocumentLabel.textContent = file.name;
    });
  }

  // ==============================
  // VIEW BUTTON LISTENERS
  // ==============================
  function attachViewButtonListeners() {
    document.querySelectorAll(".view-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        const studentId = this.getAttribute("data-id");

        fetch(`http://127.0.0.1:5000/studentid/${studentId}/`)
          .then(res => {
            if (!res.ok) throw new Error("Student ID lookup failed");
            return res.json();
          })
          .then(student => {
            if (!student.student_id) throw new Error("No student_id in response");
            return fetch(`http://127.0.0.1:5000/student/student-info/${student.student_id}`);
          })
          .then(res => {
            if (!res.ok) throw new Error("Student info fetch failed");
            return res.json();
          })
          .then(data => {
            document.getElementById("modalAdmission").textContent = data.admission_number || "N/A";
            document.getElementById("modalName").textContent =
              `${data.user.first_name} ${data.user.last_name}`;
            document.getElementById("modalCourse").textContent = data.course?.name || "N/A";
            document.getElementById("modalPhone").textContent = data.phone || "N/A";
            document.getElementById("modalEmail").textContent = data.user.email || "N/A";
            document.getElementById("modalAddress").textContent = data.address || "N/A";

            new bootstrap.Modal(document.getElementById("studentModal")).show();
          })
          .catch(err => {
            console.error("Error loading student:", err);
            alert("Error loading student details: " + err.message);
          });
      });
    });
  }


  function openCreateModal(userId) {
    document.getElementById("createUserId").value = userId;

    // Reset create form
    document.getElementById("createStudentForm").reset();
    if (createPhotoPreview) createPhotoPreview.src = DEFAULT_PHOTO;
    if (createDocumentLabel) createDocumentLabel.textContent = "No file chosen";

    new bootstrap.Modal(document.getElementById("createStudentModal")).show();
  }


  
  // =========================
  // CREATE STUDENT FORM SUBMIT
  // =========================
  document.getElementById("createStudentForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
      const payload = {
        user_id: document.getElementById("createUserId").value,
        phone: document.getElementById("createPhone").value,
        address: document.getElementById("createAddress").value,
        dob: document.getElementById("createDob").value,
        gender: document.querySelector("input[name='createGender']:checked")?.value || null,
        state: document.getElementById("createState").value,
        district: document.getElementById("createDistrict").value,
        attendance_id: null,
        photo: null,
        document: null
      };
      const docFile = createUploadDocumentInput?.files[0];
      const photoFile = createUploadPhotoInput?.files[0];
      if (docFile) payload.document = await fileToBase64(docFile);
      if (photoFile) payload.photo = await fileToBase64(photoFile);

      const res = await fetch("http://127.0.0.1:5000/student/student-info/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      // FIX #8: handle errors on create
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Server error: ${res.status}`);
      }

      bootstrap.Modal.getInstance(document.getElementById("createStudentModal")).hide();
      loadAllUsers();
      showToast("Student created successfully!", "success");
    } catch (err) {
      console.error("Create error:", err);
      alert("Failed to create student: " + err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Student";
    }
  });

  // =========================
  // EDIT BUTTON
  // =========================
  function attachEditButtonListeners() {
    document.querySelectorAll(".edit-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        const userId = this.getAttribute("data-id");

        fetch(`http://127.0.0.1:5000/studentid/${userId}/`)
          .then(res => {
            if (res.status === 404) {
              openCreateModal(userId);
              return null;
            }
            if (!res.ok) throw new Error("Failed to fetch student ID");
            return res.json();
          })
          .then(result => {
            if (!result) return;
            openEditModal(result.student_id, userId);
          })
          .catch(err => console.error("Edit button error:", err));
      });
    });
  }

  function openEditModal(studentId, userId) {
    document.getElementById("updateStudentId").value = studentId;
    document.getElementById("updateUserId").value = userId;

    console.log(studentId)
    
    console.log(document.getElementById("updateUserId").value)
    fetch(`http://127.0.0.1:5000/student/student-info/${studentId}`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to load student info");
        return res.json();
      })
      .then(data => {
        selectedStudentForEdit = data;
        editSelectedPhotoFile = null;
        editSelectedDocumentFile = null;

        document.getElementById("editAdmission").value = data.admission_number || "";
        document.getElementById("editPhone").value = data.phone || "";
        document.getElementById("editAddress").value = data.address || "";
        document.getElementById("editDob").value = data.dob || "";
        document.getElementById("editDocumentName").textContent = "No file chosen";

        if (data.gender) {
          document.querySelectorAll('input[name="editGender"]').forEach(r => {
            r.checked = r.value.toLowerCase() === data.gender.toLowerCase();
          });
        }

        editState.value = data.state || "";
        editState.dispatchEvent(new Event("change"));

        setTimeout(() => {
          editDistrict.value = data.district || "";
        }, 150);

        editCourseSelect.value = data.course?.id || "";
        editBatchSelect.value = data.batch?.id || "";

        // FIX #5: consistent default photo path
        editPhotoPreview.src = data.photo || DEFAULT_PHOTO;

        new bootstrap.Modal(document.getElementById("editStudentModal")).show();
      })
      .catch(err => {
        console.error("openEditModal error:", err);
        alert("Failed to load student details.");
      });
  }


  // =========================
  // UPDATE STUDENT (EDIT FORM SUBMIT)
  // =========================
  const editForm = document.getElementById("editStudentForm");

  if (editForm) {
    editForm.addEventListener("submit", async e => {
      e.preventDefault();

      if (!selectedStudentForEdit) {
        alert("No student selected");
        return;
      }
      const submitBtn = e.target.querySelector('[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Saving...";

      try {
        let photoBase64 = null;
        let documentBase64 = null;

        if (editSelectedPhotoFile) photoBase64 = await fileToBase64(editSelectedPhotoFile);
        if (editSelectedDocumentFile) documentBase64 = await fileToBase64(editSelectedDocumentFile);
        studentId = document.getElementById("updateStudentId").value
        userId = document.getElementById("updateUserId").value

        // console.log('id', document.getElementById("updateUserId").value)
        const payload = {
          user_id: userId,
          phone: document.getElementById("editPhone").value,
          address: document.getElementById("editAddress").value,
          dob: document.getElementById("editDob").value,
          state: document.getElementById("editState").value,
          district: document.getElementById("editDistrict").value,
          gender: document.querySelector('input[name="editGender"]:checked')?.value || null,
          course: document.getElementById("editCourse").value,
          batch: document.getElementById("editBatch").value,
          photo: photoBase64,
          document: documentBase64
        };

        console.log("payload of update", payload)
        
        // FIX #3: use student_id consistently for the PUT endpoint
        const res = await fetch(`http://127.0.0.1:5000/student/student-info/${studentId}/`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }); 
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Server error: ${res.status}`);
        }

        bootstrap.Modal.getInstance(document.getElementById("editStudentModal")).hide();
        loadAllUsers();
        showToast("Student updated successfully!", "success");
      } catch (err) {
        console.error("Update error:", err);
        alert("Failed to update student: " + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Save Changes";
      }
    });
  }


  // =========================
  // FIX #7: DELETE USING MODAL (not confirm())
  // =========================
  let pendingDeleteId = null;

  function attachDeleteButtonListeners() {
    document.querySelectorAll(".delete-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        pendingDeleteId = this.getAttribute("data-id");
        const row = this.closest("tr");
        const name = row ? row.querySelector("td:nth-child(2)")?.textContent : "this student";
        document.getElementById("deleteStudentName").textContent = name;
        new bootstrap.Modal(document.getElementById("deleteModal")).show();
      });
    });
  }
  document.getElementById("confirmDeleteBtn").addEventListener("click", () => {
    if (!pendingDeleteId) return;

    fetch(`http://127.0.0.1:5000/student/user-view/${pendingDeleteId}/`, {
      method: "DELETE"
    })
      .then(res => {
        if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
        bootstrap.Modal.getInstance(document.getElementById("deleteModal")).hide();
        pendingDeleteId = null;
        loadAllUsers();
        showToast("Student deleted successfully.", "danger");
      })
      .catch(err => {
        console.error("Delete error:", err);
        alert("Failed to delete student: " + err.message);
      });
  });



  // =========================
  // TOAST HELPER
  // =========================
  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast align-items-center text-bg-${type} border-0 show`;
    toast.setAttribute("role", "alert");
    toast.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

});