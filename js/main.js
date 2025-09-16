// Главный файл инициализации
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting initialization...');
    
    // Правильный порядок инициализации модулей
    const initOrder = [
        () => {
            // Инициализация утилит первой
            if (typeof UtilsModule !== 'undefined') {
                console.log('UtilsModule initialized');
            }
            return true;
        },
        () => AuthModule?.init(),
        () => ModalModule?.init(),
        () => ThemeModule?.init(),
        () => ProfileModule?.init(),
        () => TabModule?.init(),
        () => {
            // Инициализация Suno API
            if (typeof SunoAPIService !== 'undefined') {
                return SunoAPIService.init().then(() => {
                    console.log('SunoAPIService initialized');
                    return true;
                }).catch(error => {
                    console.error('SunoAPIService init error:', error);
                    return false;
                });
            }
            return true;
        },
        () => NotificationModule?.init(),
        () => AudioPlayerModule?.init(),
        () => PaymentModule?.init(),
        () => LibraryModule?.init(),
        () => GenerationModule?.init(),
        () => {
            // Дополнительная инициализация UI
            setupAdditionalUI();
            console.log('Additional UI initialized');
            return true;
        }
    ];
    
    // Функция последовательной инициализации
    const initializeModules = async () => {
        for (let i = 0; i < initOrder.length; i++) {
            const moduleInit = initOrder[i];
            try {
                if (typeof moduleInit === 'function') {
                    const result = await Promise.resolve(moduleInit());
                    if (result === false) {
                        console.warn(`Module ${i} initialization failed`);
                    }
                }
            } catch (error) {
                console.error(`Error initializing module ${i}:`, error);
            }
            
            // Небольшая задержка между инициализацией модулей
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.log('All modules initialized successfully');
        showWelcomeMessage();
    };
    
    // Функция настройки дополнительного UI
    const setupAdditionalUI = () => {
        // Настройка переключателя режима API
        const apiModeSelector = document.getElementById('apiModeSelector');
        if (apiModeSelector) {
            // Устанавливаем текущий режим
            const currentMode = SunoConfig.MODE;
            apiModeSelector.value = currentMode;
            
            // Обработчик изменения режима
            apiModeSelector.addEventListener('change', async (e) => {
                const newMode = e.target.value;
                const success = GenerationModule.switchApiMode(newMode);
                
                if (success) {
                    // Перезагружаем библиотеку для обновления UI
                    if (LibraryModule && LibraryModule.loadTracks) {
                        LibraryModule.loadTracks();
                    }
                    
                    NotificationModule.showNotification(
                        `Режим API изменен на: ${newMode === 'official' ? 'Official' : 'Unofficial'}`,
                        'success'
                    );
                }
            });
        }
        
        // Настройка горячих клавиш
        setupKeyboardShortcuts();
        
        // Проверка обновлений страницы
        setupPageVisibilityHandler();
    };
    
    // Функция настройки горячих клавиш
    const setupKeyboardShortcuts = () => {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + K - поиск
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                const searchInput = document.querySelector('.library-search input');
                if (searchInput) {
                    searchInput.focus();
                }
            }
            
            // Escape - закрыть модальные окна
            if (e.key === 'Escape') {
                ModalModule.closeAllModals();
                
                // Скрыть меню профиля
                const profileMenu = document.getElementById('profileMenu');
                if (profileMenu) {
                    profileMenu.style.display = 'none';
                }
            }
        });
    };
    
    // Обработчик видимости страницы
    const setupPageVisibilityHandler = () => {
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                // Страница стала видимой - обновляем данные
                refreshDataOnVisibility();
            }
        });
    };
    
    // Обновление данных при возвращении на страницу
    const refreshDataOnVisibility = () => {
        // Обновляем библиотеку если она активна
        if (document.getElementById('libraryTab').classList.contains('active')) {
            if (LibraryModule && LibraryModule.loadTracks) {
                LibraryModule.loadTracks();
            }
        }
        
        // Обновляем информацию о лимитах API
        if (typeof SunoAPIService !== 'undefined' && SunoAPIService.getMode() === 'unofficial') {
            setTimeout(() => {
                if (LibraryModule && LibraryModule.loadApiLimitsInfo) {
                    LibraryModule.loadApiLimitsInfo();
                }
            }, 1000);
        }
    };
    
    // Приветственное сообщение
    const showWelcomeMessage = () => {
        const user = AuthModule.getCurrentUser();
        if (user) {
            console.log(`Welcome back, ${user.username}!`);
            
            // Показываем информацию о режиме API
            const mode = SunoAPIService.getMode();
            const modeText = mode === 'official' ? 'Official Suno API' : 'Unofficial API (бесплатный)';
            
            NotificationModule.showNotification(
                `Добро пожаловать, ${user.username}! Режим: ${modeText}`,
                'info',
                3000
            );
        }
    };
    
    // Обработчик ошибок
    window.addEventListener('error', (e) => {
        console.error('Global error:', e.error);
        NotificationModule.showNotification(
            'Произошла ошибка в приложении. Пожалуйста, обновите страницу.',
            'error'
        );
    });
    
    // Обработчик обещаний без catch
    window.addEventListener('unhandledrejection', (e) => {
        console.error('Unhandled promise rejection:', e.reason);
        NotificationModule.showNotification(
            'Произошла непредвиденная ошибка',
            'error'
        );
    });
    
    // Запускаем инициализацию
    initializeModules().catch(error => {
        console.error('Initialization failed:', error);
        NotificationModule.showNotification(
            'Ошибка инициализации приложения. Пожалуйста, обновите страницу.',
            'error'
        );
    });
    
    // Экспортируем глобальные функции для доступа из консоли
    window.SoundAI = {
        AuthModule,
        LibraryModule,
        GenerationModule,
        SunoAPIService,
        UtilsModule,
        NotificationModule,
        version: '1.0.0'
    };
    
    console.log('SoundAI global object available: window.SoundAI');
});

// Функция для обновления приложения
window.refreshApp = () => {
    console.log('Manual refresh triggered');
    window.location.reload();
};

// Функция для сброса localStorage (для разработки)
window.resetAppData = () => {
    if (confirm('Вы уверены, что хотите сбросить все данные приложения?')) {
        localStorage.clear();
        window.location.reload();
    }
};