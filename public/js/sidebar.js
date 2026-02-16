document.addEventListener('DOMContentLoaded', async () => {
    // Load sidebar HTML
    const placeholder = document.getElementById('sidebar-placeholder');
    if (placeholder) {
        try {
            const response = await fetch('/sidebar.html');
            const html = await response.text();
            placeholder.innerHTML = html;
            
            // Re-initialize elements after loading
            initSidebar();
        } catch (e) {
            console.error('Error loading sidebar:', e);
        }
    } else {
        initSidebar();
    }
});

function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const mainContent = document.getElementById('main-content');
    const labels = document.querySelectorAll('.sidebar-label');

    // Function to expand sidebar
    const expandSidebar = () => {
        sidebar.classList.remove('w-16');
        sidebar.classList.add('w-64');
        if (mainContent) {
            mainContent.classList.remove('ml-16');
            mainContent.classList.add('ml-64');
        }
        labels.forEach(label => {
            label.classList.remove('hidden');
            setTimeout(() => {
                label.style.opacity = '1';
            }, 100);
        });
    };

    // Function to collapse sidebar
    const collapseSidebar = () => {
        sidebar.classList.remove('w-64');
        sidebar.classList.add('w-16');
        if (mainContent) {
            mainContent.classList.remove('ml-64');
            mainContent.classList.add('ml-16');
        }
        labels.forEach(label => {
            label.style.opacity = '0';
            setTimeout(() => {
                if (sidebar.classList.contains('w-16')) {
                    label.classList.add('hidden');
                }
            }, 200);
        });
    };

    // Event Listeners
    sidebar.addEventListener('mouseenter', expandSidebar);
    sidebar.addEventListener('mouseleave', collapseSidebar);

    // Initial state for labels
    labels.forEach(label => {
        label.style.transition = 'opacity 0.2s ease-in-out';
        label.style.opacity = '0';
    });
}
