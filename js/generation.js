// Модуль генерации музыки с обновленным Suno API
const GenerationModule = (() => {
    let generateBtn = null;
    let promptInput = null;
    let genreSelect = null;
    let moodSelect = null;
    let durationSlider = null;
    let durationValue = null;
    
    // Статусы генерации
    const GENERATION_STATUS = {
        PENDING: 'pending',
        GENERATING: 'generating',
        COMPLETED: 'completed',
        FAILED: 'failed'
    };
    
    const init = async () => {
        console.log('GenerationModule initializing with Suno API...');
        
        try {
            // Инициализируем Suno API сервис
            await SunoAPIService.init();
            
            // Находим элементы
            generateBtn = document.getElementById('generateBtn');
            promptInput = document.getElementById('prompt');
            genreSelect = document.getElementById('genre');
            moodSelect = document.getElementById('mood');
            durationSlider = document.getElementById('duration');
            durationValue = document.getElementById('durationValue');
            
            if (!generateBtn) {
                console.error('Generate button not found!');
                return;
            }
            
            setupEventListeners();
            
            if (durationSlider && durationValue) {
                durationSlider.addEventListener('input', function() {
                    durationValue.textContent = this.value;
                });
            }
            
            // Показываем информацию о режиме
            showApiModeInfo();
            
        } catch (error) {
            console.error('Error in GenerationModule init:', error);
        }
    };
    
    const showApiModeInfo = () => {
        const mode = SunoAPIService.getMode();
        const infoText = mode === 'official' ? 
            'Режим: Official Suno API' : 
            'Режим: Unofficial API (бесплатный)';
        
        // Создаем информационный badge
        let infoBadge = document.getElementById('api-mode-badge');
        if (!infoBadge) {
            infoBadge = document.createElement('div');
            infoBadge.id = 'api-mode-badge';
            infoBadge.className = 'fixed bottom-4 left-4 bg-blue-100 text-blue-800 px-3 py-2 rounded-lg text-sm font-medium z-40';
            document.body.appendChild(infoBadge);
        }
        
        infoBadge.textContent = infoText;
        infoBadge.title = mode === 'official' ? 
            'Требуется API ключ от studio.suno.ai' : 
            'Не требует API ключа, но может иметь ограничения';
    };
    
    const setupEventListeners = () => {
        if (generateBtn) {
            generateBtn.addEventListener('click', handleGenerateClick);
        }
    };
    
    const handleGenerateClick = async () => {
        // Проверка авторизации
        if (!AuthModule.getCurrentUser()) {
            alert('Для генерации музыки необходимо авторизоваться');
            ModalModule.openModal('loginModal');
            return;
        }
        
        // Проверка кредитов
        const user = AuthModule.getCurrentUser();
        if (user.credits <= 0 && user.subscription === 'free') {
            alert('У вас закончились бесплатные генерации. Перейдите на PRO тариф.');
            ModalModule.openModal('paymentModal');
            return;
        }
        
        const prompt = promptInput.value.trim();
        if (!prompt) {
            alert('Пожалуйста, опишите музыку или звук, который вы хотите создать');
            return;
        }
        
        const genre = genreSelect.value;
        const mood = moodSelect.value;
        const duration = parseInt(durationSlider.value);
        
        await generateMusic(prompt, genre, mood, duration);
    };
    
    const generateMusic = async (prompt, genre, mood, duration) => {
        try {
            // Блокируем кнопку
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Генерация...';
            
            // Показываем прогресс
            NotificationModule.showProgress('Подготовка к генерации...', 10);
            
            // Формируем полный промпт
            let fullPrompt = UtilsModule.sanitizeText(prompt);
            if (genre) fullPrompt += `, ${getGenreName(genre)}`;
            if (mood) fullPrompt += `, ${getMoodName(mood)} настроение`;
            
            // Создаем трек в библиотеке
            const newTrack = LibraryModule.addTrack({
                title: prompt.substring(0, 30) + (prompt.length > 30 ? '...' : ''),
                genre: genre ? getGenreName(genre) : 'Не указан',
                duration: `${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}`,
                description: fullPrompt,
                status: GENERATION_STATUS.PENDING
            });
            
            NotificationModule.showProgress('Отправка запроса в Suno API...', 30);
            
            // Подготавливаем опции для API
            const apiOptions = {
                make_instrumental: false,
                wait_audio: false
            };
            
            // Добавляем теги для unofficial режима
            if (SunoAPIService.getMode() === 'unofficial') {
                const tags = [];
                if (genre) tags.push(genre);
                if (mood) tags.push(mood);
                if (tags.length > 0) {
                    apiOptions.tags = tags;
                }
            }
            
            // Вызываем Suno API
            const result = await SunoAPIService.generateMusic(fullPrompt, apiOptions);
            
            if (!result.success) {
                throw new Error(result.error || 'Ошибка генерации');
            }
            
            // Обновляем трек с данными от API
            const clip = result.clips[0];
            LibraryModule.updateTrackStatus(newTrack.id, GENERATION_STATUS.GENERATING, {
                sunoJobId: result.job_id,
                sunoClipId: clip.id,
                title: clip.title || prompt.substring(0, 30) + (prompt.length > 30 ? '...' : ''),
                audioUrl: clip.audio_url || null,
                imageUrl: clip.image_url || null,
                videoUrl: clip.video_url || null
            });
            
            NotificationModule.showProgress('Обработка на сервере Suno...', 60);
            
            // Запускаем мониторинг статуса
            monitorGenerationStatus(newTrack.id, result.job_id, clip.id);
            
            // Обновляем кредиты пользователя
            updateUserCredits();
            
        } catch (error) {
            console.error('Generation error:', error);
            NotificationModule.hideProgress();
            NotificationModule.showNotification(`Ошибка генерации: ${error.message}`, 'error');
            
            // Разблокируем кнопку
            generateBtn.disabled = false;
            generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i> Сгенерировать аудио';
        }
    };
    
    const monitorGenerationStatus = async (trackId, jobId, clipId) => {
        const maxAttempts = 30; // 5 минут (10 сек * 30)
        let attempts = 0;
        
        const checkStatus = async () => {
            attempts++;
            
            try {
                NotificationModule.showProgress(
                    `Проверка статуса (${attempts}/${maxAttempts})...`, 
                    60 + Math.floor((attempts / maxAttempts) * 35)
                );
                
                // Получаем информацию о треке
                const trackInfo = await SunoAPIService.getTrackInfo(clipId);
                
                if (!trackInfo) {
                    throw new Error('Не удалось получить информацию о треке');
                }
                
                // Обрабатываем разные форматы ответа
                let status, audioUrl, title;
                
                if (Array.isArray(trackInfo) && trackInfo.length > 0) {
                    const track = trackInfo[0];
                    status = track.status;
                    audioUrl = track.audio_url;
                    title = track.title;
                } else if (trackInfo.status) {
                    status = trackInfo.status;
                    audioUrl = trackInfo.audio_url;
                    title = trackInfo.title;
                }
                
                if (status === 'complete' || status === 'completed') {
                    // Генерация завершена успешно
                    LibraryModule.updateTrackStatus(trackId, GENERATION_STATUS.COMPLETED, {
                        audioUrl: audioUrl,
                        title: title || 'Без названия',
                        status: 'completed'
                    });
                    
                    NotificationModule.hideProgress();
                    NotificationModule.showNotification('Трек успешно сгенерирован!', 'success');
                    
                    // Разблокируем кнопку
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i> Сгенерировать аудио';
                    
                    return true;
                    
                } else if (status === 'error' || status === 'failed') {
                    // Ошибка генерации
                    LibraryModule.updateTrackStatus(trackId, GENERATION_STATUS.FAILED);
                    
                    NotificationModule.hideProgress();
                    NotificationModule.showNotification('Ошибка генерации трека', 'error');
                    
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i> Сгенерировать аудио';
                    
                    return true;
                }
                
                // Если не достигли максимума попыток, продолжаем
                if (attempts < maxAttempts) {
                    setTimeout(checkStatus, 10000); // Проверяем каждые 10 секунд
                } else {
                    // Превышено время ожидания
                    LibraryModule.updateTrackStatus(trackId, GENERATION_STATUS.FAILED);
                    
                    NotificationModule.hideProgress();
                    NotificationModule.showNotification('Превышено время ожидания генерации', 'error');
                    
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i> Сгенерировать аудио';
                }
                
            } catch (error) {
                console.error('Status check error:', error);
                
                if (attempts >= maxAttempts) {
                    LibraryModule.updateTrackStatus(trackId, GENERATION_STATUS.FAILED);
                    
                    NotificationModule.hideProgress();
                    NotificationModule.showNotification('Ошибка проверки статуса', 'error');
                    
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i> Сгенерировать аудио';
                } else {
                    setTimeout(checkStatus, 10000);
                }
            }
        };
        
        // Запускаем первую проверку
        setTimeout(checkStatus, 5000);
    };
    
    const updateUserCredits = () => {
        try {
            const currentUser = AuthModule.getCurrentUser();
            if (currentUser && currentUser.subscription === 'free') {
                currentUser.credits = Math.max(0, (currentUser.credits || 5) - 1);
                
                localStorage.setItem('soundai_currentUser', JSON.stringify(currentUser));
                
                // Обновляем отображение кредитов
                const creditsElement = document.querySelector('.text-sm.text-gray-500');
                if (creditsElement) {
                    creditsElement.innerHTML = `Бесплатные генерации: <span class="font-medium">${currentUser.credits}/5</span>`;
                }
            }
        } catch (error) {
            console.error('Error updating credits:', error);
        }
    };
    
    const getGenreName = (genreKey) => {
        const genres = {
            'rock': 'Рок',
            'pop': 'Поп',
            'jazz': 'Джаз',
            'electronic': 'Электронная',
            'classical': 'Классическая',
            'hiphop': 'Хип-хоп',
            'ambient': 'Эмбиент',
            'sfx': 'SFX',
            'cinematic': 'Кинематографичная',
            'lofi': 'Lo-Fi',
            'synthwave': 'Синтвейв'
        };
        return genres[genreKey] || genreKey;
    };
    
    const getMoodName = (moodKey) => {
        const moods = {
            'happy': 'весёлое',
            'sad': 'грустное',
            'calm': 'спокойное',
            'energetic': 'энергичное',
            'romantic': 'романтическое',
            'epic': 'эпическое',
            'mysterious': 'загадочное',
            'dark': 'тёмное',
            'uplifting': 'воодушевляющее',
            'relaxing': 'расслабляющее'
        };
        return moods[moodKey] || moodKey;
    };
    
    // Функция для переключения режима API
    const switchApiMode = (mode) => {
        const success = SunoConfig.setMode(mode);
        if (success) {
            SunoAPIService.init(); // Переинициализируем сервис
            showApiModeInfo();
            NotificationModule.showNotification(`Режим изменен на: ${mode}`, 'success');
        }
        return success;
    };
    
    return {
        init,
        switchApiMode
    };
})();