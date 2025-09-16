// Модуль аутентификации
const AuthModule = (() => {
    // Имитация базы данных пользователей
    let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
    
    // Текущий пользователь
    let currentUser = JSON.parse(localStorage.getItem('soundai_currentUser')) || null;
    
    // Хеширование пароля
    const hashPassword = (password) => {
        return CryptoJS.SHA256(password).toString();
    };
    
    // Валидация email
    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };
    
    // Валидация пароля
    const validatePassword = (password) => {
        return password.length >= 6;
    };
    
    // Инициализация
    const init = () => {
        updateUI();
        setupEventListeners();
    };
    
    // Обновление интерфейса
    const updateUI = () => {
        const userInfo = document.getElementById('userInfo');
        const authButtons = document.getElementById('authButtons');
        const username = document.getElementById('username');
        const profileMenuName = document.getElementById('profileMenuName');
        const profileMenuEmail = document.getElementById('profileMenuEmail');
        
        if (currentUser) {
            userInfo.classList.remove('hidden');
            authButtons.classList.add('hidden');
            username.textContent = currentUser.username;
            
            if (profileMenuName && profileMenuEmail) {
                profileMenuName.textContent = currentUser.username;
                profileMenuEmail.textContent = currentUser.email;
            }
        } else {
            userInfo.classList.add('hidden');
            authButtons.classList.remove('hidden');
        }
    };
    
    // Регистрация
    const register = (username, email, password) => {
        // Валидация
        if (!validateEmail(email)) {
            return { success: false, message: 'Пожалуйста, введите корректный email' };
        }
        
        if (!validatePassword(password)) {
            return { success: false, message: 'Пароль должен содержать минимум 6 символов' };
        }
        
        // Проверка, существует ли пользователь
        if (users.find(user => user.email === email)) {
            return { success: false, message: 'Пользователь с таким email уже существует' };
        }
        
        // Создание нового пользователя
        const newUser = {
            id: Date.now().toString(),
            username,
            email,
            password: hashPassword(password), // Хешированный пароль
            subscription: 'free',
            credits: 5,
            created_at: new Date().toISOString(),
            profile: {
                name: '',
                bio: '',
                website: ''
            },
            tracks: []
        };
        
        users.push(newUser);
        localStorage.setItem('soundai_users', JSON.stringify(users));
        
        // Автоматический вход после регистрации
        login(email, password);
        
        return { success: true, message: 'Регистрация прошла успешно' };
    };
    
    // Вход
    const login = (email, password) => {
        const hashedPassword = hashPassword(password);
        const user = users.find(u => u.email === email && u.password === hashedPassword);
        
        if (user) {
            currentUser = user;
            localStorage.setItem('soundai_currentUser', JSON.stringify(currentUser));
            updateUI();
            return { success: true, message: 'Вход выполнен успешно' };
        } else {
            return { success: false, message: 'Неверный email или пароль' };
        }
    };
    
    // Выход
    const logout = () => {
        currentUser = null;
        localStorage.removeItem('soundai_currentUser');
        updateUI();
        TabModule.switchTab('home');
    };
    
    // Обновление профиля
    const updateProfile = (profileData) => {
        if (!currentUser) return;
        
        currentUser.profile = {
            ...currentUser.profile,
            ...profileData
        };
        
        // Обновляем в localStorage
        localStorage.setItem('soundai_currentUser', JSON.stringify(currentUser));
        
        // Обновляем в "базе данных"
        let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
        const userIndex = users.findIndex(u => u.id === currentUser.id);
        if (userIndex !== -1) {
            users[userIndex].profile = currentUser.profile;
            localStorage.setItem('soundai_users', JSON.stringify(users));
        }
        
        updateUI();
        
        return { success: true, message: 'Профиль успешно обновлен' };
    };
    
    // Настройка обработчиков событий
    const setupEventListeners = () => {
        // Форма регистрации
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const username = document.getElementById('registerUsername').value;
                const email = document.getElementById('registerEmail').value;
                const password = document.getElementById('registerPassword').value;
                
                const result = register(username, email, password);
                if (result.success) {
                    alert('Регистрация прошла успешно!');
                    ModalModule.closeAllModals();
                } else {
                    alert(result.message);
                }
            });
        }
        
        // Форма входа
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('loginEmail').value;
                const password = document.getElementById('loginPassword').value;
                
                const result = login(email, password);
                if (result.success) {
                    alert('Вход выполнен успешно!');
                    ModalModule.closeAllModals();
                } else {
                    alert(result.message);
                }
            });
        }
        
        // Форма профиля
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('profileName').value;
                const bio = document.getElementById('profileBio').value;
                const website = document.getElementById('profileWebsite').value;
                
                const result = updateProfile({ name, bio, website });
                if (result.success) {
                    alert('Профиль успешно обновлен!');
                    ModalModule.closeAllModals();
                } else {
                    alert(result.message);
                }
            });
        }
        
        // Кнопка выхода
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', logout);
        }
    };
    
    // Получение текущего пользователя
    const getCurrentUser = () => currentUser;
    
    return {
        init,
        register,
        login,
        logout,
        updateProfile,
        getCurrentUser
    };
})();