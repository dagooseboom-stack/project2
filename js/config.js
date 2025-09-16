// Конфигурация Suno API
const SunoConfig = {
    // Базовые URL в зависимости от режима
    BASE_URLS: {
        official: "https://studio-api.suno.ai",
        unofficial: "https://suno-api-gcui.vercel.app"
    },
    
    // Текущий режим работы (official/unofficial)
    MODE: "unofficial",
    
    // Ключи API
    API_KEYS: {
        official: "your_official_api_key_here", // Получить из https://studio.suno.ai
        unofficial: null // Для unofficial режима не нужен ключ
    },
    
    // Настройки генерации
    DEFAULT_SETTINGS: {
        make_instrumental: false,
        wait_audio: false,
        model: "suno-v3"
    },
    
    // Получить текущий базовый URL
    getBaseURL: function() {
        return this.BASE_URLS[this.MODE];
    },
    
    // Получить текущий API ключ
    getApiKey: function() {
        return this.API_KEYS[this.MODE];
    },
    
    // Переключить режим
    setMode: function(mode) {
        if (this.BASE_URLS[mode]) {
            this.MODE = mode;
            return true;
        }
        return false;
    }
};