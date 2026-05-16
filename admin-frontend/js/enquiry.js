// Fetch and load header
fetch("../frontend/Header.html")
  .then(response => {
    if (!response.ok) {
      throw new Error('Header file not found');
    }
    return response.text();
  })
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    // IMPORTANT: navbar exists ONLY after this
    const navbar = document.getElementById("mainNavbar");
    
    // Add custom styles to make header fixed and change color to #4a6bff
    if (navbar) {
      // Remove any existing inline styles
      navbar.style = "";
      
      // Make header fixed
      navbar.style.position = "fixed";
      navbar.style.top = "0";
      navbar.style.width = "100%";
      navbar.style.zIndex = "1030";
      navbar.style.transition = "all 0.3s ease";
      
    navbar.style.background = `linear-gradient(135deg, #4a6bff 0%, #6a11cb 100%)`;
    navbar.style.boxShadow = "0 2px 10px rgba(74, 107, 255, 0.3)";

      // Style the brand/text
      const brand = navbar.querySelector('.navbar-brand');
      if (brand) {
        brand.style.color = "#ffffff";
        brand.style.fontWeight = "600";
      }
      
      // Style nav links
      const navLinks = navbar.querySelectorAll('.nav-link');
      navLinks.forEach(link => {
        link.style.color = "#ffffff";
        link.style.opacity = "0.9";
        link.style.transition = "opacity 0.2s ease";
        
        // Hover effect
        link.addEventListener('mouseenter', () => {
          link.style.opacity = "1";
        });
        link.addEventListener('mouseleave', () => {
          link.style.opacity = "0.9";
        });
      });
      
      // Style dropdown menus
      const dropdownMenus = navbar.querySelectorAll('.dropdown-menu');
      dropdownMenus.forEach(menu => {
        menu.style.background = "#ffffff"; // Slightly lighter shade
        menu.style.border = "1px solid #ffffff";
      });
      
      const dropdownItems = navbar.querySelectorAll('.dropdown-item');
      dropdownItems.forEach(item => {
        item.style.color = "#181515";
        item.style.transition = "background 0.2s ease";
        
        // item.addEventListener('mouseenter', () => {
        //   item.style.background = "#3a5bef"; // Darker shade for hover
        //   item.style.color = "#ffffff";
        // });
        // item.addEventListener('mouseleave', () => {
        //   item.style.background = "transparent";
        //   item.style.color = "#ffffff";
        // });
      });
      
      // Style the toggler button for mobile
      const toggler = navbar.querySelector('.navbar-toggler');
      if (toggler) {
        toggler.style.border = "1px solid rgba(255,255,255,0.5)";
      }
    }

    // Scroll effect with #4a6bff variations
    window.addEventListener("scroll", () => {
      if (!navbar) return;
      
      if (window.scrollY > 50) {
        navbar.style.background = "#3a5bef"; // Darker shade when scrolled
        navbar.style.boxShadow = "0 4px 15px rgba(74, 107, 255, 0.4)";
      } else {
        navbar.style.background = "#4a6bff"; // Original color
        navbar.style.boxShadow = "0 2px 10px rgba(74, 107, 255, 0.3)";
      }
    });
    
    // Trigger scroll event once to set initial state
    setTimeout(() => {
      window.dispatchEvent(new Event('scroll'));
    }, 100);
  })
  .catch(error => {
    console.error('Error loading header:', error);
    // Create a fallback header with #4a6bff color
    const navContainer = document.getElementById("nav-container");
    if (navContainer) {
      navContainer.innerHTML = `
        <nav id="mainNavbar" class="navbar navbar-expand-lg navbar-dark fixed-top" style="background: #4a6bff; width:100%; z-index:1030; box-shadow: 0 2px 10px rgba(74, 107, 255, 0.3);">
          <div class="container-fluid">
            <a class="navbar-brand fw-bold" href="#" style="color:#ffffff;">Admin Panel</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
              <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse justify-content-end" id="navbarNav">
              <ul class="navbar-nav gap-4">
                <li class="nav-item">
                  <a class="nav-link" href="dashboard.html" style="color:#ffffff;">Dashboard</a>
                </li>
                <li class="nav-item">
                  <a class="nav-link" href="enquiry.html" style="color:#ffffff;">Enquiries</a>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      `;
    }
  });

// Modal functions
function openModal() {
    document.getElementById('viewModal').classList.add('show');
}

function closeModal() {
    document.getElementById('viewModal').classList.remove('show');
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('viewModal');
    if (event.target === modal) {
        closeModal();
    }
}

// Capitalize first letter of each word
function capitalizeName(str) {
    if (!str) return '-';
    return str.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

// Main application
(function() {
    // Get DOM elements
    const tbody = document.getElementById('tableBody');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const totalCountSpan = document.getElementById('totalCount');
    const courseCountSpan = document.getElementById('courseCount');
    const lastUpdatedSpan = document.getElementById('lastUpdated');

    // Modal elements
    const viewFirstName = document.getElementById('viewFirstName');
    const viewLastName = document.getElementById('viewLastName');
    const viewEmail = document.getElementById('viewEmail');
    const viewPhone = document.getElementById('viewPhone');
    const viewCourse = document.getElementById('viewCourse');

    // Store current data
    let currentData = [];

    // Helper function to escape HTML
    function escapeHTML(str) {
        if (str === null || str === undefined) return '';
        return String(str).replace(/[&<>"]/g, function(m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            if (m === '"') return '&quot;';
            return m;
        });
    }

    // Get current time string
    function getTimeString() {
        return new Date().toLocaleString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            month: 'short',
            day: 'numeric'
        });
    }

    // Show loading state
    function showLoading() {
        tbody.innerHTML = `
            <tr class="loading-row">
                <td colspan="7">
                    <div class="spinner"></div>
                    Loading enquiries...
                </td>
            </tr>
        `;
    }


    // Show error state
    function showError(msg) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <i class="bi bi-exclamation-triangle" style="color: #dc3545;"></i>
                        <h4 style="color: #dc3545;">Error</h4>
                        <p>${escapeHTML(msg)}</p>
                    </div>
                </td>
            </tr>
        `;
    }

    // Render data in table
    function renderData(data) {
        // Handle different response formats
        if (Array.isArray(data)) {
            currentData = data;
        } else if (data && data.data && Array.isArray(data.data)) {
            currentData = data.data;
        } else if (data && typeof data === 'object') {
            currentData = [data];
        } else {
            currentData = [];
        }

        if (!currentData.length) {
            showEmpty();
            totalCountSpan.textContent = '0';
            courseCountSpan.textContent = '0';
            return;
        }

        let html = '';
        const programs = new Set();

        currentData.forEach((item, index) => {
            // Capitalize names
            const firstName = item.first_name ? capitalizeName(item.first_name) : '-';
            const lastName = item.last_name ? capitalizeName(item.last_name) : '-';
            const email = escapeHTML(item.email) || '-';
            const phone = escapeHTML(item.phone) || '-';
            
            // Use program_name instead of course
            const programName = item.program_name ? capitalizeName(item.program_name) : null;
            
            if (programName) programs.add(programName);

            html += `
                <tr>
                    <td><span style="color: #4a6bff; font-weight: 600;">${index + 1}</span></td>
                    <td>${firstName}</td>
                    <td>${lastName}</td>
                    <td><div class="contact-info"><i class="bi bi-envelope"></i> ${email}</div></td>
                    <td><div class="contact-info"><i class="bi bi-telephone"></i> ${phone}</div></td>
                    <td>
                        ${programName ? 
                            `<span class="course-badge">${programName}</span>` : 
                            '<span style="color: #6c757d; font-style: italic;">-</span>'}
                    </td>
                    <td>
                        <button class="view-btn" onclick="showDetails(${index})">
                            <i class="bi bi-eye"></i> View
                        </button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
        totalCountSpan.textContent = currentData.length;
        courseCountSpan.textContent = programs.size;
        lastUpdatedSpan.textContent = getTimeString();
    }

    // Show details in modal
    window.showDetails = function(index) {
        const item = currentData[index];
        if (!item) return;
        
        viewFirstName.textContent = item.first_name ? capitalizeName(item.first_name) : '-';
        viewLastName.textContent = item.last_name ? capitalizeName(item.last_name) : '-';
        viewEmail.textContent = item.email || '-';
        viewPhone.textContent = item.phone || '-';
        viewCourse.textContent = item.program_name ? capitalizeName(item.program_name) : 'Not specified';
        openModal();
    };

    // Filter data based on search input
    function filterData() {
        const term = searchInput.value.toLowerCase().trim();
        
        if (!term) {
            renderData(currentData);
            return;
        }

        const filtered = currentData.filter(item => {
            return (item.first_name && item.first_name.toLowerCase().includes(term)) ||
                   (item.last_name && item.last_name.toLowerCase().includes(term)) ||
                   (item.email && item.email.toLowerCase().includes(term)) ||
                   (item.program_name && item.program_name.toLowerCase().includes(term));
        });

        if (!filtered.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7">
                        <div class="empty-state">
                            <i class="bi bi-search"></i>
                            <h4>No Matches</h4>
                            <p>No results found for "${escapeHTML(term)}"</p>
                        </div>
                    </td>
                </tr>
            `;
            totalCountSpan.textContent = '0';
            courseCountSpan.textContent = '0';
            return;
        }

        let html = '';
        const programs = new Set();

        filtered.forEach((item, idx) => {
            if (item.program_name) programs.add(capitalizeName(item.program_name));
            
            html += `
                <tr>
                    <td><span style="color: #4a6bff; font-weight: 600;">${idx + 1}</span></td>
                    <td>${item.first_name ? capitalizeName(item.first_name) : '-'}</td>
                    <td>${item.last_name ? capitalizeName(item.last_name) : '-'}</td>
                    <td><div class="contact-info"><i class="bi bi-envelope"></i> ${escapeHTML(item.email) || '-'}</div></td>
                    <td><div class="contact-info"><i class="bi bi-telephone"></i> ${escapeHTML(item.phone) || '-'}</div></td>
                    <td>${item.program_name ? `<span class="course-badge">${capitalizeName(item.program_name)}</span>` : '<span style="color: #6c757d;">-</span>'}</td>
                    <td>
                        <button class="view-btn" onclick="showDetails(${currentData.indexOf(item)})">
                            <i class="bi bi-eye"></i> View
                        </button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
        totalCountSpan.textContent = filtered.length;
        courseCountSpan.textContent = programs.size;
    }

    // GET operation - Fetch data from API
    function fetchData() {
        showLoading();

        // Using GET method to fetch data from the API
        fetch('http://192.168.1.121:5000/enquiries/', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Data received via GET request:', data);
            renderData(data);
        })
        .catch(error => {
            console.error('GET request failed:', error);
            showError('Failed to fetch data: ' + error.message);
        });
    }

    // Event listeners
    if (searchBtn) searchBtn.addEventListener('click', filterData);
    if (searchInput) {
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') filterData();
            if (e.target.value === '') renderData(currentData);
        });
    }

    // Initial load - performs GET request
    fetchData();
})();