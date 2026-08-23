function toggleMenu() {
    const menu = document.getElementById('menuDropdown');
    if (menu.style.display === 'none' || menu.style.display === '') {
        menu.style.display = 'block';
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-8px) scale(0.95)';
        requestAnimationFrame(() => {
            menu.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
            menu.style.opacity = '1';
            menu.style.transform = 'translateY(0) scale(1)';
        });
    } else {
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-8px) scale(0.95)';
        setTimeout(() => {
            menu.style.display = 'none';
        }, 200);
    }
}

document.addEventListener('click', function(e) {
    const menu = document.getElementById('menuDropdown');
    if (menu && !e.target.closest('#menuDropdown') && !e.target.closest('.apps-btn')) {
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-8px) scale(0.95)';
        setTimeout(() => {
            menu.style.display = 'none';
        }, 200);
    }
});