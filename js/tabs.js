// Модуль переключения вкладок
const TabModule = (() => {
    const init = () => {
        setupEventListeners();
    };
    
    const setupEventListeners = () => {
        // Обработка кликов по вкладкам навигации
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const tabName = tab.getAttribute('data-tab');
                switchTab(tabName);
            });
        });
    };
    
    const switchTab = (tabName) => {
        // Скрываем все вкладки
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Показываем выбранную вкладку
        const activeTab = document.getElementById(`${tabName}Tab`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
        
        // Если переходим на вкладку библиотеки и пользователь не авторизован
        if (tabName === 'library' && !AuthModule.getCurrentUser()) {
            alert('Для доступа к библиотеке необходимо авторизоваться');
            ModalModule.openModal('loginModal');
            switchTab('home');
        }
    };
    
    return {
        init,
        switchTab
    };
})();