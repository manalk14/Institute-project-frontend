fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    // IMPORTANT: navbar exists ONLY after this
    const navbar = document.getElementById("mainNavbar");

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    });
  });

  $(document).ready(function () {
  // Initialize datepicker
  $('#attendanceDate').datepicker({
    format: 'dd/mm/yyyy',
    autoclose: true,
    todayHighlight: true,
    orientation: "bottom",
    endDate: new Date()
  });

  // Add any other jQuery-dependent code here
  // For example:
  
  // Handle form submission
  $('#searchForm').on('submit', function(e) {
    e.preventDefault();
    // Your search logic here
  });

  // Your other attendance.js code goes here...
});