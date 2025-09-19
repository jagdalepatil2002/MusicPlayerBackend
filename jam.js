
// --- Jam Session Logic ---
let ws;
let isJamCreator = false;
let jamSessionId = null;

// This script is loaded after player.js, so it has access to all global player functions and variables.

function connectToJam(sessionId) {
    // Ensure we don't have multiple connections
    if (ws && ws.readyState === WebSocket.OPEN) {
        console.log('Already connected to a jam session.');
        return;
    }

    ws = new WebSocket('ws://localhost:3000');

    ws.onopen = () => {
        console.log('Connected to Jam WebSocket Server.');
        ws.send(JSON.stringify({
            type: 'join',
            session_link: sessionId
        }));
        jamSessionId = sessionId;
        document.getElementById('jam-session-button').classList.add('active-button');
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log('Received message from server:', data);

        // Only process messages if this client is NOT the creator,
        // as the creator's actions are the source of truth.
        if (!isJamCreator && data.type === 'control') {
            handleControlMessage(data.control);
        }
    };

    ws.onclose = () => {
        console.log('Disconnected from Jam WebSocket Server.');
        ws = null;
        jamSessionId = null;
        isJamCreator = false;
        document.getElementById('jam-session-button').classList.remove('active-button');
        // Re-enable controls if the user was a joiner and the session ends
        enableControls(); 
    };

    ws.onerror = (error) => {
        console.error('WebSocket Error:', error);
        alert('Could not connect to the Jam session. Please ensure the server is running and accessible.');
    };
}

function sendControlMessage(control) {
    if (ws && ws.readyState === WebSocket.OPEN && isJamCreator) {
        const message = {
            type: 'control',
            control: control,
            session_link: jamSessionId
        };
        console.log('Sending control message:', message);
        ws.send(JSON.stringify(message));
    }
}

function handleControlMessage(control) {
    switch (control.action) {
        case 'play':
            // Ensure the correct song is loaded before playing
            if (currentSongIndex !== control.index) {
                loadSong(control.index);
            }
            if (!isPlaying) playSong();
            break;
        case 'pause':
            if (isPlaying) pauseSong();
            break;
        case 'seek':
            // Only seek if the time difference is significant to avoid jitter
            if (Math.abs(audio.currentTime - control.time) > 1.5) {
                 audio.currentTime = control.time;
            }
            break;
        case 'load':
            if (currentSongIndex !== control.index) {
                loadSong(control.index);
            }
            break;
    }
}

function disableControls() {
    playPauseButton.disabled = true;
    prevButton.disabled = true;
    nextButton.disabled = true;
    progressBar.disabled = true;
    shuffleButton.disabled = true;
    repeatButton.disabled = true;
    playlistEl.style.pointerEvents = 'none';
}

function enableControls() {
    playPauseButton.disabled = false;
    prevButton.disabled = false;
    nextButton.disabled = false;
    progressBar.disabled = false;
    shuffleButton.disabled = false;
    repeatButton.disabled = false;
    playlistEl.style.pointerEvents = 'auto';
}


// --- Event Listeners for Jamming ---

// 1. Starting a Jam Session
jamSessionButton.addEventListener('click', async () => {
    if (jamSessionId) {
        jamSessionModal.classList.remove('hidden');
        return;
    }

    // Can't start a jam if there are no songs
    if (!songs || songs.length === 0) {
        alert("Please load a playlist before starting a jam session.");
        return;
    }

    const creatorId = localStorage.getItem('vibeplayer_user') || 'anonymous';
    const currentMusicId = songs[currentSongIndex].id; 

    try {
        const response = await fetch('http://localhost:3000/api/jam', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ creator_id: creatorId, current_music_id: currentMusicId })
        });
        const data = await response.json();
        if (data.session_link) {
            const link = `${window.location.origin}${window.location.pathname}?jam=${data.session_link}`;
            jamSessionLink.value = link;
            jamSessionModal.classList.remove('hidden');
            isJamCreator = true;
            connectToJam(data.session_link);
            alert('You are the creator of this Jam! Your controls will sync with everyone else.');
        }
    } catch (error) {
        console.error('Failed to create Jam session:', error);
        alert('Could not create Jam session. Is the server running?');
    }
});

// 2. Modal Buttons
closeJamModalButton.addEventListener('click', () => {
    jamSessionModal.classList.add('hidden');
});

copyJamLinkButton.addEventListener('click', () => {
    jamSessionLink.select();
    document.execCommand('copy');
    copyJamLinkButton.textContent = 'Copied!';
    setTimeout(() => { copyJamLinkButton.textContent = 'Copy Link'; }, 2000);
});

// 3. Joining a Jam Session from URL
document.addEventListener('DOMContentLoaded', () => {
    // A short delay to ensure the main player has initialized and fetched songs
    setTimeout(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const jamIdFromUrl = urlParams.get('jam');
        if (jamIdFromUrl && !jamSessionId) {
            isJamCreator = false;
            connectToJam(jamIdFromUrl);
            alert(`Joining Jam session: ${jamIdFromUrl}. Player controls are synced to the creator.`);
            disableControls();
        }
    }, 1500); // Wait 1.5 seconds
});


// --- Overriding Player Controls for the Creator ---

// We need to wrap the original functions to add our sync logic.
// This is a common pattern called "monkey-patching".

const original_togglePlayPause = togglePlayPause;
togglePlayPause = function() {
    original_togglePlayPause(); // Call the original function first
    if (isJamCreator) {
        sendControlMessage({ 
            action: isPlaying ? 'play' : 'pause',
            index: currentSongIndex,
            time: audio.currentTime
        });
    }
}
// We need to re-assign the event listener to our new wrapped function
playPauseButton.removeEventListener('click', original_togglePlayPause);
playPauseButton.addEventListener('click', togglePlayPause);


const original_loadSong = loadSong;
loadSong = function(index) {
    original_loadSong(index); // Call original
    if (isJamCreator) {
        sendControlMessage({
            action: 'load',
            index: index
        });
        // If the creator loads a new song, it should start playing if the player was already playing
        if (isPlaying) {
             sendControlMessage({ 
                action: 'play',
                index: index,
                time: 0
            });
        }
    }
}
// The playlist click listener is in player.js and now calls our new wrapped loadSong.

const original_setProgressFromRange = setProgressFromRange;
setProgressFromRange = function() {
    original_setProgressFromRange(); // Call original
    if (isJamCreator) {
        sendControlMessage({
            action: 'seek',
            time: audio.currentTime
        });
    }
}
// Re-assign event listener
progressBar.removeEventListener('input', original_setProgressFromRange);
progressBar.addEventListener('input', setProgressFromRange);


const original_nextSong = nextSong;
nextSong = function() {
    original_nextSong(); // This will call our new loadSong, which sends the message
}
nextButton.removeEventListener('click', original_nextSong);
nextButton.addEventListener('click', nextSong);

const original_prevSong = prevSong;
prevSong = function() {
    original_prevSong(); // This will call our new loadSong, which sends the message
}
prevButton.removeEventListener('click', original_prevSong);
prevButton.addEventListener('click', prevSong);
