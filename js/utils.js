// Модуль утилит
const UtilsModule = (() => {
    // Экранирование HTML
    const escapeHTML = (str) => {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;');
    };
    
    // Валидация URL
    const isValidURL = (url) => {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    };
    
    // Санитизация текста
    const sanitizeText = (text, maxLength = 500) => {
        if (!text) return '';
        let sanitized = escapeHTML(text);
        if (sanitized.length > maxLength) {
            sanitized = sanitized.substring(0, maxLength) + '...';
        }
        return sanitized;
    };
    
    return {
        escapeHTML,
        isValidURL,
        sanitizeText
    };
})();