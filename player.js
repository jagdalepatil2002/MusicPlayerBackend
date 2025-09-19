// This file will contain the core music player logic.
// The variables and functions will be in the global scope
// so they can be accessed by other scripts, like jam.js.

// --- Global Player Elements & State ---
let audio, playPauseButton, playIcon, pauseIcon, prevButton, nextButton, shuffleButton, repeatButton, progressBar, volumeSlider, currentTimeEl, durationEl, songTitleEl, artistNameEl, playlistEl, visualizerCanvas, vibeSyncButton, videoFeed, jamSessionButton, jamSessionModal, jamSessionLink, copyJamLinkButton, closeJamModalButton;

let songs = [];
let currentSongIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false;
let audioContext, analyser, source, dataArray;
let isVisualizerSetup = false;

// --- Global Player Functions ---
function loadSong(index) {
    const song = songs[index];
    songTitleEl.textContent = song.title;
    artistNameEl.textContent = song.artist;
    audio.src = song.url;
    currentSongIndex = index;
    const songColor = song.color || '#00ffff';
    document.documentElement.style.setProperty('--glow-color', songColor);
    if (typeof particleSystem !== 'undefined' && particleSystem) {
        particleSystem.material.color.set(songColor);
    }
    updateActivePlaylistItem();
    if (isPlaying) playSong();
}

function playSong() {
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    if (!isVisualizerSetup) setupAudioApi();
    audio.play();
    isPlaying = true;
    playIcon.classList.add('hidden');
    pauseIcon.classList.remove('hidden');
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    playIcon.classList.remove('hidden');
    pauseIcon.classList.add('hidden');
}

function togglePlayPause() {
    isPlaying ? pauseSong() : playSong();
}

function nextSong() {
    if (isShuffle) {
        let newIndex;
        do {
            newIndex = Math.floor(Math.random() * songs.length);
        } while (newIndex === currentSongIndex);
        currentSongIndex = newIndex;
    } else {
        currentSongIndex = (currentSongIndex + 1) % songs.length;
    }
    loadSong(currentSongIndex);
}

function prevSong() {
    currentSongIndex = (currentSongIndex - 1 + songs.length) % songs.length;
    loadSong(currentSongIndex);
}

function updateProgress() {
    if (audio.duration) {
        progressBar.value = (audio.currentTime / audio.duration) * 100;
        currentTimeEl.textContent = formatTime(audio.currentTime);
    }
}

function setProgressFromRange() {
    if (audio.duration) {
        audio.currentTime = (progressBar.value / 100) * audio.duration;
    }
}

function updateDuration() {
    if (!isNaN(audio.duration)) {
        durationEl.textContent = formatTime(audio.duration);
    }
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function toggleShuffle() {
    isShuffle = !isShuffle;
    shuffleButton.classList.toggle('active-button', isShuffle);
}

function toggleRepeat() {
    isRepeat = !isRepeat;
    audio.loop = isRepeat;
    repeatButton.classList.toggle('active-button', isRepeat);
}

function handleSongEnd() {
    if (!isRepeat) {
        nextSong();
    }
}

function updateVolume() {
    audio.volume = volumeSlider.value;
}

function renderPlaylist() {
    playlistEl.innerHTML = '';
    songs.forEach((song, index) => {
        const item = document.createElement('div');
        item.className = 'playlist-item flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-white hover:bg-opacity-10 border-l-4 border-transparent';
        item.dataset.index = index;
        item.innerHTML = `<img src="${song.image}" alt="${song.title}" class="w-12 h-12 rounded-md object-cover mr-4"><div class="flex-grow"><p class="font-semibold text-white">${song.title}</p><p class="text-sm text-gray-400">${song.artist}</p></div>`;
        item.addEventListener('click', () => {
            // If in a jam session and not the creator, do nothing.
            if (jamSessionId && !isJamCreator) return;
            loadSong(index);
        });
        playlistEl.appendChild(item);
    });
}

function updateActivePlaylistItem() {
    document.querySelectorAll('.playlist-item').forEach(item => {
        item.classList.remove('active');
        if (parseInt(item.dataset.index) === currentSongIndex) {
            item.classList.add('active');
            item.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }
    });
}

function setupAudioApi() {
    if (isVisualizerSetup) return;
    try {
        audioContext = new(window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        source = audioContext.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
        isVisualizerSetup = true;
    } catch (e) {
        console.error("Web Audio API is not supported in this browser", e);
    }
}
