// Модуль управления темой
const ThemeModule = (() => {
    const init = () => {
        // Загрузка сохраненной темы
        const savedTheme = localStorage.getItem('soundai_theme');
        if (savedTheme === 'dark') {
            enableDarkTheme();
            const themeToggle = document.getElementById('themeToggle');
            if (themeToggle) {
                themeToggle.checked = true;
            }
        }
        
        setupEventListeners();
    };
    
    const setupEventListeners = () => {
        // Переключение темы через переключатель
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('change', () => {
                if (themeToggle.checked) {
                    enableDarkTheme();
                } else {
                    disableDarkTheme();
                }
            });
        }
        
        // Переключение темы через меню профиля
        const themeToggleBtn = document.querySelector('.toggle-theme');
        if (themeToggleBtn) {
            themeToggleBtn.addEventListener('click', () => {
                const isDark = document.body.classList.contains('dark-theme');
                if (isDark) {
                    disableDarkTheme();
                    if (themeToggle) themeToggle.checked = false;
                } else {
                    enableDarkTheme();
                    if (themeToggle) themeToggle.checked = true;
                }
            });
        }
    };
    
    const enableDarkTheme = () => {
        document.body.classList.add('dark-theme');
        localStorage.setItem('soundai_theme', 'dark');
    };
    
    const disableDarkTheme = () => {
        document.body.classList.remove('dark-theme');
        localStorage.setItem('soundai_theme', 'light');
    };
    
    return {
        init,
        enableDarkTheme,
        disableDarkTheme
    };
})();