import { API_BASE_URL } from "./config.js";


// ========================= 
// LOGGER UTILITY
// =========================

const logger = {
  log: (section, message, data = null) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] [${section}] ${message}`;
    console.log(logMessage, data || '');
  },
  error: (section, message, error = null) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] [${section}] ${message}`;
    console.error(logMessage, error || '');
  },
  warn: (section, message, data = null) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] [${section}]  ${message}`;
    console.warn(logMessage, data || '');
  }
};
// =========================
// LOAD HEADER
// =========================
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

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =========================
// PHOTO & CAMERA HANDLING
// =========================
const startCameraBtn = document.getElementById("startCameraBtn");
const uploadPhotoBtn = document.getElementById("uploadPhotoBtn");
const uploadPhotoInput = document.getElementById("uploadPhoto");
const video = document.getElementById("cameraStream");
const photoPreview = document.getElementById("photoPreview");

let cameraStream = null;
let selectedPhotoFile = null;

// Default placeholder image
photoPreview.src = "../assets/img/default-user.png";

// =========================
// DOCUMENT UPLOAD HANDLING
// =========================
const uploadDocumentInput = document.getElementById("uploadDocument");
const uploadDocumentBtn = document.getElementById("uploadDocumentBtn");
const documentLabel = document.getElementById("documentName");
let selectedDocumentFile = null;

uploadDocumentBtn.addEventListener("click", () => uploadDocumentInput.click());

uploadDocumentInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  selectedDocumentFile = file;
  documentLabel.textContent = file.name;

  showToast("Document selected");
});

// =========================
// CAMERA LOGIC
// =========================
function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
  video.style.display = "none";
  startCameraBtn.querySelector(".btn-text").textContent = "Take a Photo";
}

uploadPhotoBtn.addEventListener("click", () => uploadPhotoInput.click());

uploadPhotoInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  selectedPhotoFile = file;
  photoPreview.src = URL.createObjectURL(file);

  stopCamera();
  showToast("Photo selected successfully");
});

startCameraBtn.addEventListener("click", async () => {
  if (!cameraStream) {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
      video.srcObject = cameraStream;
      video.style.display = "block";
      startCameraBtn.querySelector(".btn-text").textContent = "Capture Photo";
    } catch {
      showToast("Camera permission denied", "danger");
    }
  } else {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      selectedPhotoFile = new File([blob], "camera-photo.png", { type: "image/png" });
      photoPreview.src = URL.createObjectURL(selectedPhotoFile);
      stopCamera();
      showToast("Photo captured successfully");
    }, "image/png");
  }
});

// =========================
// API URL
// =========================
const API_URL = `${API_BASE_URL}/student/student-info/`;

// =========================
// SUBMIT FORM
// =========================
document.getElementById("studentForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {

    let student = document.getElementById("user").value.trim();
    let address = document.getElementById("addrass").value.trim();
    let phone = parseInt(document.getElementById("phoneNumber").value.trim());

    let dob = document.getElementById("dob").value;
    if (dob.includes("/")) {
      const [d, m, y] = dob.split("/");
      dob = `${y}-${m}-${d}`;
    }

    let gender = document.querySelector('input[name="gender"]:checked');
    gender = gender ? gender.value.toLowerCase() : null;

    let state = document.getElementById("state").value;
    let district = document.getElementById("district").value;

    let course = parseInt(document.getElementById("course").value);
    let batch = parseInt(document.getElementById("batch").value);

    const photoBase64 = selectedPhotoFile ? await fileToBase64(selectedPhotoFile) : null;
    const docBase64 = selectedDocumentFile ? await fileToBase64(selectedDocumentFile) : null;

    const userData = {
      document: docBase64,
      photo: photoBase64,
      address,
      phone,
      dob,
      gender,
      state,
      district,
      user_id: parseInt(student),
      course,
      batch
    };
    console.log(userData)

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(userData)
    });

    logger.log('FORM', `API Response received`, { status: res.status, statusText: res.statusText });

    const data = await res.json();
    logger.log('FORM', 'API response body', data);

    if (!res.ok) {
      const firstError = Object.values(data)[0]?.[0] || "Failed to add student";
      logger.error('FORM', `API returned error: ${firstError}`, { fullResponse: data });
      showToast(firstError, "danger");
      return;
    }

    showToast("Student added successfully");
    document.getElementById("studentForm").reset();
    photoPreview.src = "../assets/img/default-user.png";
    documentLabel.textContent = "No file chosen";

  } catch (err) {
    logger.error('FORM', 'Submission error occurred', err);
    showToast("Server error", "danger");
  }
});


// =========================
// STATES & DISTRICTS
// =========================
const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");
let statesData = [];

fetch("../JS/states-and-districts.json")
  .then((res) => res.json())
  .then((data) => {
    statesData = data;
    data.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.state;
      opt.textContent = s.state;
      stateSelect.appendChild(opt);
    });
  });

stateSelect.addEventListener("change", () => {
  const selected = statesData.find((s) => s.state === stateSelect.value);
  districtSelect.innerHTML = '<option value="">Select District</option>';
  selected?.districts?.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    districtSelect.appendChild(opt);
  });
});


// =========================
// LOAD Users
// =========================
const userSelect = document.getElementById("user");

fetch(`${API_BASE_URL}/student/user-view/`)
  .then((res) => res.json())
  .then((data) => {
    data.forEach((c) => {

      const opt = document.createElement("option");
      const fullName = `${c.first_name || ""} ${c.last_name || ""}`.trim() || "No Name";
      opt.value = c.id;
      opt.textContent = `${fullName} (${c.username})`;
      userSelect.appendChild(opt);
    });
  });

// =========================
// LOAD COURSES
// =========================
const courseSelect = document.getElementById("course");

fetch(`${API_BASE_URL}/program/courses/`)
  .then((res) => res.json())
  .then((data) => {
    data.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      courseSelect.appendChild(opt);
    });
  });

// =========================
// LOAD BATCHES
// =========================
const batchSelect = document.getElementById("batch");

fetch(`${API_BASE_URL}/program/batches/`)
  .then((res) => res.json())
  .then((data) => {
    data.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = `${b.name} (${b.start_date} to ${b.end_date})`;
      batchSelect.appendChild(opt);
    });
  });

// =========================
// TOAST MESSAGE
// =========================
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;

  toast.style.background =
    type === "danger" ? "#dc3545" :
      type === "warning" ? "#ffc107" :
        "#28a745";

  toast.style.display = "block";

  setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

// =========================
// DATE PICKER
// =========================
$(document).ready(function () {
  $('#dob').datepicker({
    format: 'dd/mm/yyyy',
    autoclose: true,
    todayHighlight: true,
    orientation: "bottom",
    endDate: new Date()
  });
});
