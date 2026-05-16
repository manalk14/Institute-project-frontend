// Load Navbar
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

// Load all students
const studentSelect = document.getElementById("studentSelect");

fetch(`${API_BASE_URL}/student/student-info/`)
  .then(res => res.json())
  .then(data => {
    data.forEach(student => {
      const opt = document.createElement("option");
      opt.value = student.id;
      opt.textContent = `${student.user.first_name} ${student.user.last_name} (${student.admission_number})`;
      opt.dataset.attendanceId = student.attendance_id;
      studentSelect.appendChild(opt);
    });
  })
  .catch(err => console.error("Error loading students:", err));

// When student is selected, populate attendance ID
studentSelect.addEventListener("change", function() {
  const selectedOption = this.options[this.selectedIndex];
  const attendanceId = selectedOption.dataset.attendanceId;
  
  if (attendanceId) {
    document.getElementById("attendanceId").value = attendanceId;
  } else {
    document.getElementById("attendanceId").value = "";
  }
});

// Form submission
document.getElementById("attendanceForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const studentId = document.getElementById("studentSelect").value;
  const attendanceId = document.getElementById("attendanceId").value;

  // Clear previous errors
  document.getElementById("studentError").textContent = "";
  document.getElementById("attendanceError").textContent = "";

  // Validate
  if (!studentId) {
    document.getElementById("studentError").textContent = "Please select a student";
    return;
  }

  if (!attendanceId) {
    document.getElementById("attendanceError").textContent = "Please enter attendance ID";
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/student/student-info/${studentId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        attendance_id: parseInt(attendanceId)
      })
    });

    const data = await res.json();

    if (!res.ok) {
      showAlert("Error: " + JSON.stringify(data), "danger");
      return;
    }

    showAlert("Attendance ID updated successfully!", "success");
    document.getElementById("attendanceForm").reset();
    
  } catch (error) {
    showAlert("Error: " + error.message, "danger");
  }
});

// Show alert message
function showAlert(message, type) {
  const alertDiv = document.getElementById("alertMessage");
  alertDiv.className = `alert alert-${type}`;
  alertDiv.innerHTML = message;
  alertDiv.style.display = "block";

  // Auto-hide after 5 seconds
  setTimeout(() => {
    alertDiv.style.display = "none";
  }, 5000);
}