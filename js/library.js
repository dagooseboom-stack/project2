// Модуль библиотеки треков
const LibraryModule = (() => {
    console.log('LibraryModule loading...');
    let currentPage = 1;
    const tracksPerPage = 5;
    let allTracks = [];
    let filteredTracks = [];
    
    const init = () => {
        console.log('LibraryModule initializing...');
        try {
            loadTracks();
            setupEventListeners();
            setupRealTimeUpdates();
            setupApiModeUI(); // Добавляем UI для режима API
            console.log('LibraryModule initialized successfully');
        } catch (error) {
            console.error('Error in LibraryModule init:', error);
        }
    };
    
    const loadTracks = () => {
        // Загрузка треков из localStorage
        const user = AuthModule.getCurrentUser();
        if (user && user.tracks) {
            allTracks = user.tracks;
            filteredTracks = [...allTracks];
            renderTracks();
            renderPagination();
        } else {
            // Если треков нет, показываем сообщение
            document.querySelector('tbody').innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        У вас пока нет созданных треков. Перейдите в раздел "Генератор" чтобы создать первый трек.
                    </td>
                </tr>
            `;
            document.querySelector('.pagination').innerHTML = '';
        }
    };
    
    const setupEventListeners = () => {
        // Поиск
        const searchInput = document.querySelector('.library-search input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterTracks(e.target.value, document.querySelector('.library-filter select').value);
            });
        }
        
        // Фильтр по жанру
        const genreFilter = document.querySelector('.library-filter select');
        if (genreFilter) {
            genreFilter.addEventListener('change', (e) => {
                filterTracks(document.querySelector('.library-search input').value, e.target.value);
            });
        }
        
        // Пагинация
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('page-btn')) {
                const page = parseInt(e.target.dataset.page);
                if (!isNaN(page)) {
                    currentPage = page;
                    renderTracks();
                    renderPagination();
                }
            }
        });
        
        // Действия с треками
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('play-track')) {
                const trackId = e.target.dataset.id;
                playTrack(trackId);
            } else if (e.target.classList.contains('download-track')) {
                const trackId = e.target.dataset.id;
                downloadTrack(trackId);
            } else if (e.target.classList.contains('delete-track')) {
                const trackId = e.target.dataset.id;
                deleteTrack(trackId);
            } else if (e.target.classList.contains('refresh-status')) {
                const trackId = e.target.dataset.id;
                refreshTrackStatus(trackId);
            }
        });
    };
    
    // Новая функция: настройка UI для режима API
    const setupApiModeUI = () => {
        // Создаем контейнер для информации о лимитах
        const limitsContainer = document.createElement('div');
        limitsContainer.id = 'api-limits-container';
        limitsContainer.className = 'mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg';
        
        // Добавляем в начало библиотеки
        const librarySection = document.querySelector('#libraryTab section');
        if (librarySection) {
            librarySection.insertBefore(limitsContainer, librarySection.firstChild);
            
            // Загружаем информацию о лимитах
            loadApiLimitsInfo();
        }
    };
    
    // Новая функция: загрузка информации о лимитах API
    const loadApiLimitsInfo = async () => {
        const container = document.getElementById('api-limits-container');
        if (!container) return;
        
        try {
            if (SunoAPIService.getMode() === 'unofficial') {
                const limits = await SunoAPIService.getLimits();
                
                container.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div class="flex items-center space-x-6">
                            <div class="text-sm">
                                <span class="font-semibold">Режим:</span> 
                                <span class="text-green-600">Unofficial API</span>
                            </div>
                            <div class="text-sm">
                                <span class="font-semibold">Генераций:</span> 
                                <span class="${limits.remaining <= 2 ? 'text-red-600' : 'text-green-600'}">
                                    ${limits.remaining}/${limits.total}
                                </span>
                            </div>
                            ${limits.credits_remaining ? `
                                <div class="text-sm">
                                    <span class="font-semibold">Кредиты:</span> 
                                    <span class="text-blue-600">${limits.credits_remaining}</span>
                                </div>
                            ` : ''}
                        </div>
                        <div class="text-xs text-gray-500">
                            Сброс: ${limits.reset_time ? new Date(limits.reset_time).toLocaleTimeString() : 'скоро'}
                        </div>
                    </div>
                `;
                
            } else {
                container.innerHTML = `
                    <div class="flex items-center space-x-4">
                        <div class="text-sm">
                            <span class="font-semibold">Режим:</span> 
                            <span class="text-blue-600">Official Suno API</span>
                        </div>
                        <div class="text-xs text-gray-500">
                            Используется платный API ключ
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error loading API limits:', error);
            container.innerHTML = `
                <div class="text-sm text-yellow-600">
                    Не удалось загрузить информацию о лимитах API
                </div>
            `;
        }
    };
    
    // Новая функция: обновление статуса трека
    const refreshTrackStatus = async (trackId) => {
        const track = allTracks.find(t => t.id === trackId);
        if (!track || !track.sunoClipId) return;
        
        try {
            NotificationModule.showProgress('Проверка статуса трека...');
            
            const trackInfo = await SunoAPIService.getTrackInfo(track.sunoClipId);
            
            if (trackInfo && Array.isArray(trackInfo) && trackInfo.length > 0) {
                const sunoTrack = trackInfo[0];
                
                if (sunoTrack.status === 'complete') {
                    updateTrackStatus(trackId, 'completed', {
                        audioUrl: sunoTrack.audio_url,
                        title: sunoTrack.title || track.title,
                        imageUrl: sunoTrack.image_url,
                        videoUrl: sunoTrack.video_url
                    });
                    NotificationModule.showNotification('Трек готов!', 'success');
                } else if (sunoTrack.status === 'error') {
                    updateTrackStatus(trackId, 'error');
                    NotificationModule.showNotification('Ошибка генерации трека', 'error');
                }
            }
        } catch (error) {
            console.error('Error refreshing track status:', error);
            NotificationModule.showNotification('Ошибка проверки статуса', 'error');
        } finally {
            NotificationModule.hideProgress();
        }
    };
    
    const filterTracks = (searchTerm, genreFilter) => {
        filteredTracks = allTracks.filter(track => {
            const matchesSearch = track.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                track.description.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesGenre = genreFilter === 'all' || track.genre === genreFilter;
            return matchesSearch && matchesGenre;
        });
        
        currentPage = 1;
        renderTracks();
        renderPagination();
    };
    
    const renderTracks = () => {
        const startIndex = (currentPage - 1) * tracksPerPage;
        const endIndex = startIndex + tracksPerPage;
        const tracksToShow = filteredTracks.slice(startIndex, endIndex);
        
        const tbody = document.querySelector('tbody');
        if (tracksToShow.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        Треки не найдены. Попробуйте изменить параметры поиска.
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = tracksToShow.map(track => `
            <tr class="hover:bg-gray-50 dark:hover:bg-gray-800">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="flex-shrink-0 h-10 w-10 gradient-bg rounded-full flex items-center justify-center text-white">
                            <i class="fas fa-music"></i>
                        </div>
                        <div class="ml-4">
                            <div class="text-sm font-medium text-dark dark:text-white">${UtilsModule.escapeHTML(track.title)}</div>
                            <div class="text-sm text-gray-500 dark:text-gray-400">Сгенерировано ${new Date(track.createdAt).toLocaleDateString()}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getGenreBadgeClass(track.genre)}">
                        ${UtilsModule.escapeHTML(track.genre)}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">${track.duration}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(track.status)}">
                        ${track.status === 'generating' ? 'Генерация...' : 
                          track.status === 'completed' ? 'Завершено' : 
                          track.status === 'error' ? 'Ошибка' : 'Неизвестно'}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    ${new Date(track.createdAt).toLocaleDateString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div class="flex items-center space-x-2">
                        <button class="play-track text-primary hover:text-secondary p-2 rounded-lg transition-colors" 
                                data-id="${track.id}" title="Воспроизвести">
                            <i class="fas fa-play"></i>
                        </button>
                        <button class="download-track text-primary hover:text-secondary p-2 rounded-lg transition-colors" 
                                data-id="${track.id}" title="Скачать">
                            <i class="fas fa-download"></i>
                        </button>
                        ${track.status === 'generating' ? `
                        <button class="refresh-status text-yellow-600 hover:text-yellow-800 p-2 rounded-lg transition-colors" 
                                data-id="${track.id}" title="Обновить статус">
                            <i class="fas fa-sync-alt"></i>
                        </button>
                        ` : ''}
                        <button class="delete-track text-red-600 hover:text-red-800 p-2 rounded-lg transition-colors" 
                                data-id="${track.id}" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    };
    
    const renderPagination = () => {
        const totalPages = Math.ceil(filteredTracks.length / tracksPerPage);
        const paginationContainer = document.querySelector('.pagination');
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }
        
        let paginationHTML = '';
        
        // Кнопка "Назад"
        if (currentPage > 1) {
            paginationHTML += `
                <button class="page-btn px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700" 
                        data-page="${currentPage - 1}">
                    <i class="fas fa-chevron-left"></i>
                </button>
            `;
        }
        
        // Нумерация страниц
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            if (i === currentPage) {
                paginationHTML += `
                    <button class="page-btn active px-3 py-2 bg-primary text-white rounded-lg" 
                            data-page="${i}">${i}</button>
                `;
            } else {
                paginationHTML += `
                    <button class="page-btn px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700" 
                            data-page="${i}">${i}</button>
                `;
            }
        }
        
        // Кнопка "Вперед"
        if (currentPage < totalPages) {
            paginationHTML += `
                <button class="page-btn px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700" 
                        data-page="${currentPage + 1}">
                    <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }
        
        paginationContainer.innerHTML = paginationHTML;
    };
    
    const getGenreBadgeClass = (genre) => {
        const genreClasses = {
            'Классическая': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
            'Электронная': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
            'Джаз': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
            'Рок': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
            'Поп': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            'Хип-хоп': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
            'Эмбиент': 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
            'SFX': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200'
        };
        
        return genreClasses[genre] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    };
    
    const getStatusBadgeClass = (status) => {
        const statusClasses = {
            'generating': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
            'completed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            'error': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
        };
        
        return statusClasses[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    };
    
    const playTrack = async (trackId) => {
        const track = allTracks.find(t => t.id === trackId);
        if (!track) return;
        
        if (track.status !== 'completed') {
            alert('Трек еще генерируется. Пожалуйста, подождите.');
            return;
        }
        
        if (track.audioUrl) {
            try {
                await AudioPlayerModule.playTrack(trackId, track.audioUrl);
            } catch (error) {
                console.error('Ошибка воспроизведения:', error);
                alert('Не удалось воспроизвести трек');
            }
        } else {
            alert('Аудиофайл недоступен');
        }
    };
    
    const downloadTrack = async (trackId) => {
        const track = allTracks.find(t => t.id === trackId);
        if (!track) return;
        
        if (track.audioUrl) {
            try {
                const response = await fetch(track.audioUrl);
                const blob = await response.arrayBuffer();
                
                const link = document.createElement('a');
                link.href = URL.createObjectURL(new Blob([blob]));
                link.download = `${track.title.replace(/[^\w\s]/gi, '').replace(/\s+/g, '_')}.mp3`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
                
                NotificationModule.showNotification('Трек скачан успешно!', 'success');
            } catch (error) {
                console.error('Ошибка скачивания:', error);
                NotificationModule.showNotification('Ошибка при скачивании трека', 'error');
            }
        } else {
            alert('Аудиофайл недоступен для скачивания');
        }
    };
    
    const deleteTrack = async (trackId) => {
        const confirmed = await NotificationModule.confirmAction(
            'Вы уверены, что хотите удалить этот трек? Это действие нельзя отменить.',
            'Удалить',
            'Отмена'
        );
        
        if (!confirmed) return;
        
        const user = AuthModule.getCurrentUser();
        if (user && user.tracks) {
            user.tracks = user.tracks.filter(t => t.id !== trackId);
            localStorage.setItem('soundai_currentUser', JSON.stringify(user));
            
            // Обновляем в "базе данных"
            let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
            const userIndex = users.findIndex(u => u.id === user.id);
            if (userIndex !== -1) {
                users[userIndex].tracks = user.tracks;
                localStorage.setItem('soundai_users', JSON.stringify(users));
            }
            
            // Перезагружаем треки
            loadTracks();
            NotificationModule.showNotification('Трек удален', 'success');
        }
    };
    
    const addTrack = (trackData) => {
        const user = AuthModule.getCurrentUser();
        if (user) {
            if (!user.tracks) user.tracks = [];
            
            const newTrack = {
                id: Date.now().toString(),
                title: trackData.title || 'Без названия',
                genre: trackData.genre || 'Не указан',
                duration: trackData.duration || '0:00',
                description: trackData.description || '',
                status: 'generating',
                sunoId: trackData.sunoId || null,
                sunoJobId: trackData.sunoJobId || null,
                sunoClipId: trackData.sunoClipId || null,
                audioUrl: trackData.audioUrl || null,
                imageUrl: trackData.imageUrl || null,
                videoUrl: trackData.videoUrl || null,
                createdAt: new Date().toISOString()
            };
            
            user.tracks.unshift(newTrack);
            localStorage.setItem('soundai_currentUser', JSON.stringify(user));
            
            // Обновляем в "базе данных"
            let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
            const userIndex = users.findIndex(u => u.id === user.id);
            if (userIndex !== -1) {
                if (!users[userIndex].tracks) users[userIndex].tracks = [];
                users[userIndex].tracks.unshift(newTrack);
                localStorage.setItem('soundai_users', JSON.stringify(users));
            }
            
            // Обновляем отображение если на странице библиотеки
            if (document.getElementById('libraryTab').classList.contains('active')) {
                loadTracks();
            }
            
            return newTrack;
        }
    };
    
    const updateTrackStatus = (trackId, status, additionalData = {}) => {
        const user = AuthModule.getCurrentUser();
        if (user && user.tracks) {
            const trackIndex = user.tracks.findIndex(t => t.id === trackId);
            if (trackIndex !== -1) {
                user.tracks[trackIndex] = {
                    ...user.tracks[trackIndex],
                    status: status,
                    ...additionalData
                };
                
                localStorage.setItem('soundai_currentUser', JSON.stringify(user));
                
                // Обновляем в базе данных
                let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
                const userIndex = users.findIndex(u => u.id === user.id);
                if (userIndex !== -1) {
                    users[userIndex].tracks = user.tracks;
                    localStorage.setItem('soundai_users', JSON.stringify(users));
                }
                
                // Обновляем отображение
                if (document.getElementById('libraryTab').classList.contains('active')) {
                    loadTracks();
                }
                
                return true;
            }
        }
        return false;
    };
    
    // Новая функция: настройка периодических проверок
    const setupRealTimeUpdates = () => {
        // Проверяем статус генерации каждые 15 секунд
        setInterval(() => {
            const user = AuthModule.getCurrentUser();
            if (user && user.tracks) {
                user.tracks.forEach(track => {
                    if (track.status === 'generating' && track.sunoClipId) {
                        checkTrackStatus(track.id, track.sunoClipId);
                    }
                });
            }
        }, 15000);
    };
    
    // Новая функция: проверка статуса трека
    const checkTrackStatus = async (trackId, clipId) => {
        try {
            const trackInfo = await SunoAPIService.getTrackInfo(clipId);
            
            if (trackInfo && Array.isArray(trackInfo) && trackInfo.length > 0) {
                const sunoTrack = trackInfo[0];
                
                if (sunoTrack.status === 'complete' && sunoTrack.audio_url) {
                    updateTrackStatus(trackId, 'completed', {
                        audioUrl: sunoTrack.audio_url,
                        title: sunoTrack.title,
                        imageUrl: sunoTrack.image_url,
                        videoUrl: sunoTrack.video_url
                    });
                } else if (sunoTrack.status === 'error') {
                    updateTrackStatus(trackId, 'error');
                }
            }
        } catch (error) {
            console.error('Error checking track status:', error);
        }
    };
    
    return {
        init,
        addTrack,
        updateTrackStatus,
        loadTracks // Добавляем для внешнего доступа
    };
})();