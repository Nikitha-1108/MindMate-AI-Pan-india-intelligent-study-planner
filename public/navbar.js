// =========== NAVBAR FUNCTIONALITY ===========
document.addEventListener('DOMContentLoaded', function() {
    const navbarToggle = document.querySelector('.navbar-toggle');
    const navbarMenu = document.querySelector('.navbar-menu');

    if (navbarToggle) {
        navbarToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            navbarMenu.classList.toggle('show');
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.navbar-container')) {
                navbarMenu.classList.remove('show');
            }
        });
    }

    // Highlight active page
    const currentPage = window.location.pathname;
    const navLinks = document.querySelectorAll('.navbar-link');
    
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        const isActive = 
            (currentPage === '/dashboard' && href === '/dashboard') ||
            currentPage.includes(href);
        
        if (isActive) {
            link.classList.add('active');
        }
    });
});

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear all local storage
        localStorage.clear();
        
        // Call logout API
        fetch('/api/logout', { 
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => {
            // Redirect regardless of response
            window.location.href = '/';
        })
        .catch(err => {
            console.error('Logout error:', err);
            // Still redirect on error
            window.location.href = '/';
        });
    }
}
