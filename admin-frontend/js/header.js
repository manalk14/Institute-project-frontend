document.addEventListener("click", function (e) {

  if (e.target && e.target.id === "logoutbtn") {
    e.preventDefault();

    console.log("Logout function called");

    // Clear storage
    localStorage.clear();
    sessionStorage.clear();

    // Close modal
    const modalEl = document.getElementById("logoutModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    // Redirect
    setTimeout(() => {
      window.location.href = "./Login.html";
    }, 150);
  }
});


document.querySelectorAll('.dropdown-submenu').forEach(function (submenu) {
    submenu.addEventListener('mouseenter', function () {
        let menu = submenu.querySelector('.dropdown-menu');
        if (menu) menu.classList.add('show');
    });

    submenu.addEventListener('mouseleave', function () {
        let menu = submenu.querySelector('.dropdown-menu');
        if (menu) menu.classList.remove('show');
    });
});