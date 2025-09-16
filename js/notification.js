// Модуль уведомлений и прогресса
const NotificationModule = (() => {
    const showProgress = (message, progress = 0) => {
        let progressElement = document.getElementById('global-progress');
        
        if (!progressElement) {
            progressElement = document.createElement('div');
            progressElement.id = 'global-progress';
            progressElement.className = 'fixed top-4 right-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg z-50 border border-gray-200 dark:border-gray-700';
            progressElement.style.minWidth = '300px';
            document.body.appendChild(progressElement);
        }
        
        progressElement.innerHTML = `
            <div class="flex items-center mb-2">
                <div class="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3"></div>
                <span class="text-sm font-medium text-gray-900 dark:text-white">${UtilsModule.escapeHTML(message)}</span>
            </div>
            ${progress > 0 ? `
            <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div class="bg-blue-500 h-2 rounded-full transition-all duration-300" style="width: ${progress}%"></div>
            </div>
            <div class="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">${progress}%</div>
            ` : ''}
        `;
        
        progressElement.style.display = 'block';
    };
    
    const hideProgress = () => {
        const progressElement = document.getElementById('global-progress');
        if (progressElement) {
            progressElement.style.display = 'none';
        }
    };
    
    const showNotification = (message, type = 'info', duration = 5000) => {
        const notificationId = 'notification-' + Date.now();
        const notification = document.createElement('div');
        notification.id = notificationId;
        notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 transform transition-all duration-300 translate-x-0 opacity-100 ${
            type === 'success' ? 'bg-green-500 text-white' :
            type === 'error' ? 'bg-red-500 text-white' :
            type === 'warning' ? 'bg-yellow-500 text-white' :
            'bg-blue-500 text-white'
        }`;
        notification.style.minWidth = '300px';
        notification.style.maxWidth = '400px';
        
        notification.innerHTML = `
            <div class="flex items-start">
                <i class="fas ${
                    type === 'success' ? 'fa-check-circle' :
                    type === 'error' ? 'fa-exclamation-circle' :
                    type === 'warning' ? 'fa-exclamation-triangle' :
                    'fa-info-circle'
                } mr-3 mt-0.5"></i>
                <div class="flex-1">
                    <div class="text-sm font-medium">${UtilsModule.escapeHTML(message)}</div>
                </div>
                <button onclick="document.getElementById('${notificationId}').remove()" class="ml-4 text-white hover:text-gray-200">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Автоматическое скрытие
        setTimeout(() => {
            const notif = document.getElementById(notificationId);
            if (notif) {
                notif.style.transform = 'translateX(100%)';
                notif.style.opacity = '0';
                setTimeout(() => notif.remove(), 300);
            }
        }, duration);
    };
    
    const confirmAction = (message, confirmText = 'Да', cancelText = 'Отмена') => {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center';
            overlay.innerHTML = `
                <div class="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-4">
                    <div class="text-lg font-medium text-gray-900 dark:text-white mb-4">
                        ${UtilsModule.escapeHTML(message)}
                    </div>
                    <div class="flex justify-end space-x-3">
                        <button class="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white" onclick="this.closest('.fixed').remove(); resolve(false)">
                            ${cancelText}
                        </button>
                        <button class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700" onclick="this.closest('.fixed').remove(); resolve(true)">
                            ${confirmText}
                        </button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(overlay);
        });
    };
    
    return {
        showProgress,
        hideProgress,
        showNotification,
        confirmAction
    };
})();