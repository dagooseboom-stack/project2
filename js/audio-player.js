// Модуль аудиоплеера
const AudioPlayerModule = (() => {
    let audioContext = null;
    let audioBuffer = null;
    let audioSource = null;
    let isPlaying = false;
    let currentTrackId = null;
    let analyser = null;
    let gainNode = null;
    
    const init = () => {
        setupEventListeners();
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            setupAudioNodes();
        } catch (e) {
            console.error('Web Audio API не поддерживается');
        }
    };
    
    const setupAudioNodes = () => {
        if (!audioContext) return;
        
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        
        gainNode = audioContext.createGain();
        gainNode.gain.value = 0.8;
        
        analyser.connect(gainNode);
        gainNode.connect(audioContext.destination);
    };
    
    const setupEventListeners = () => {
        // Глобальные горячие клавиши
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && isPlaying) {
                e.preventDefault();
                pauseTrack();
            }
        });
    };
    
    const playTrack = async (trackId, audioUrl) => {
        if (!audioContext) {
            try {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
                setupAudioNodes();
            } catch (e) {
                alert('Аудио не поддерживается в вашем браузере');
                return;
            }
        }
        
        try {
            // Если уже играет этот трек - пауза
            if (isPlaying && currentTrackId === trackId) {
                pauseTrack();
                return;
            }
            
            // Если играет другой трек - остановить
            if (isPlaying) {
                stopTrack();
            }
            
            // Показать индикатор загрузки
            NotificationModule.showProgress('Загрузка трека...');
            
            const response = await fetch(audioUrl);
            if (!response.ok) throw new Error('Ошибка загрузки аудио');
            
            const arrayBuffer = await response.arrayBuffer();
            audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            
            // Создать источник
            audioSource = audioContext.createBufferSource();
            audioSource.buffer = audioBuffer;
            audioSource.connect(analyser);
            
            // Обработчик завершения
            audioSource.onended = () => {
                isPlaying = false;
                currentTrackId = null;
                updatePlayButton(trackId, false);
                NotificationModule.hideProgress();
            };
            
            // Начать воспроизведение
            audioSource.start();
            isPlaying = true;
            currentTrackId = trackId;
            
            // Обновить UI
            updatePlayButton(trackId, true);
            NotificationModule.hideProgress();
            
        } catch (error) {
            console.error('Ошибка воспроизведения:', error);
            NotificationModule.hideProgress();
            NotificationModule.showNotification('Не удалось воспроизвести трек', 'error');
        }
    };
    
    const pauseTrack = () => {
        if (audioContext && isPlaying) {
            audioContext.suspend().then(() => {
                isPlaying = false;
                updatePlayButton(currentTrackId, false);
            });
        }
    };
    
    const resumeTrack = () => {
        if (audioContext && !isPlaying) {
            audioContext.resume().then(() => {
                isPlaying = true;
                updatePlayButton(currentTrackId, true);
            });
        }
    };
    
    const stopTrack = () => {
        if (audioSource) {
            audioSource.stop();
            audioSource = null;
            isPlaying = false;
            currentTrackId = null;
        }
    };
    
    const updatePlayButton = (trackId, playing) => {
        const button = document.querySelector(`.play-track[data-id="${trackId}"]`);
        if (button) {
            button.innerHTML = playing ? 
                '<i class="fas fa-pause"></i>' : 
                '<i class="fas fa-play"></i>';
        }
    };
    
    const setVolume = (volume) => {
        if (gainNode) {
            gainNode.gain.value = volume;
        }
    };
    
    const getAnalyser = () => analyser;
    
    return {
        init,
        playTrack,
        pauseTrack,
        resumeTrack,
        stopTrack,
        setVolume,
        getAnalyser,
        isPlaying: () => isPlaying,
        currentTrack: () => currentTrackId
    };
})();