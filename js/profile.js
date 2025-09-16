// Модуль управления профилем
const ProfileModule = (() => {
    const init = () => {
        setupEventListeners();
    };
    
    const setupEventListeners = () => {
        // Открытие/закрытие меню профиля
        const profileButton = document.getElementById('profileButton');
        const profileMenu = document.getElementById('profileMenu');
        
        if (profileButton && profileMenu) {
            profileButton.addEventListener('click', (e) => {
                e.stopPropagation();
                profileMenu.style.display = profileMenu.style.display === 'block' ? 'none' : 'block';
            });
            
            // Закрытие меню при клике вне его
            document.addEventListener('click', (e) => {
                if (!profileButton.contains(e.target) && !profileMenu.contains(e.target)) {
                    profileMenu.style.display = 'none';
                }
            });
        }
    };
    
    return {
        init
    };
})();