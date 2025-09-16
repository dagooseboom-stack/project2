// Модуль работы с модальными окнами
const ModalModule = (() => {
    let modals = null;
    let openLoginBtn = null;
    let openRegisterBtn = null;
    let openProfileModalBtn = null;
    let switchToRegister = null;
    let switchToLogin = null;
    let closeModalBtns = null;
    
    const init = () => {
        modals = document.querySelectorAll('.modal');
        openLoginBtn = document.querySelector('.open-login');
        openRegisterBtn = document.querySelector('.open-register');
        openProfileModalBtn = document.querySelector('.open-profile-modal');
        switchToRegister = document.querySelector('.switch-to-register');
        switchToLogin = document.querySelector('.switch-to-login');
        closeModalBtns = document.querySelectorAll('.close-modal');
        
        setupEventListeners();
    };
    
    const setupEventListeners = () => {
        // Открытие модальных окон
        if (openLoginBtn) {
            openLoginBtn.addEventListener('click', () => openModal('loginModal'));
        }
        
        if (openRegisterBtn) {
            openRegisterBtn.addEventListener('click', () => openModal('registerModal'));
        }
        
        if (openProfileModalBtn) {
            openProfileModalBtn.addEventListener('click', () => openModal('profileModal'));
        }
        
        // Переключение между модальными окнами
        if (switchToRegister) {
            switchToRegister.addEventListener('click', (e) => {
                e.preventDefault();
                closeAllModals();
                openModal('registerModal');
            });
        }
        
        if (switchToLogin) {
            switchToLogin.addEventListener('click', (e) => {
                e.preventDefault();
                closeAllModals();
                openModal('loginModal');
            });
        }
        
        // Закрытие модальных окон
        closeModalBtns.forEach(btn => {
            btn.addEventListener('click', closeAllModals);
        });
        
        // Закрытие по клику вне модального окна
        modals.forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    closeAllModals();
                }
            });
        });
    };
    
    const openModal = (modalId) => {
        closeAllModals();
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
        }
    };
    
    const closeAllModals = () => {
        modals.forEach(modal => {
            modal.style.display = 'none';
        });
    };
    
    return {
        init,
        openModal,
        closeAllModals
    };
})();