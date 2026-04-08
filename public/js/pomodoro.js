// ================= POMODORO TIMER FUNCTIONALITY =================

let studyDuration = 25 * 60; // Default: 25 minutes in seconds
let breakDuration = 5 * 60; // Default: 5 minutes in seconds
let remainingTime = studyDuration;
let isRunning = false;
let isStudySession = true;
let timerInterval = null;
let sessionsCompleted = 0;
let totalFocusTime = 0;
let breaksTaken = 0;
let askBeforeBreak = true;

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const timerValue = document.getElementById('timerValue');
const sessionType = document.getElementById('sessionType');
const sessionNumber = document.getElementById('sessionNumber');
const timerLabel = document.getElementById('timerLabel');
const timerStatus = document.getElementById('timerStatus');
const sessionsCount = document.getElementById('sessionsToday');
const focusTimeDisplay = document.getElementById('focusTime');
const breaksCount = document.getElementById('breaksTaken');
const soundToggle = document.getElementById('soundToggle');
const notification = document.getElementById('notification');
const settingsModal = document.getElementById('settingsModal');
const confirmModal = document.getElementById('confirmModal');

// Load settings and stats from localStorage
function loadSettings() {
    const saved = localStorage.getItem('pomodoroSettings');
    if (saved) {
        const settings = JSON.parse(saved);
        studyDuration = (settings.studyDuration || 25) * 60;
        breakDuration = (settings.breakDuration || 5) * 60;
        askBeforeBreak = settings.askBeforeBreak !== false;
    }
    loadStats();
}

// Load stats from localStorage
function loadStats() {
    const saved = localStorage.getItem('pomodoroStats');
    if (saved) {
        const stats = JSON.parse(saved);
        sessionsCompleted = stats.sessionsCompleted || 0;
        totalFocusTime = stats.totalFocusTime || 0;
        breaksTaken = stats.breaksTaken || 0;
        updateStatsDisplay();
    }
}

// Save settings to localStorage
function saveSettings() {
    const studyMin = parseInt(document.getElementById('studySlider').value);
    const breakMin = parseInt(document.getElementById('breakSlider').value);
    const confirm = document.getElementById('confirmBreak').checked;

    localStorage.setItem('pomodoroSettings', JSON.stringify({
        studyDuration: studyMin,
        breakDuration: breakMin,
        askBeforeBreak: confirm
    }));

    // Update current values
    studyDuration = studyMin * 60;
    breakDuration = breakMin * 60;
    askBeforeBreak = confirm;

    closeSettings();
    resetTimer();
    showNotification('⚙️ Settings saved! Timer reset.', 'info');
}

// Save stats to localStorage
function saveStats() {
    localStorage.setItem('pomodoroStats', JSON.stringify({
        sessionsCompleted,
        totalFocusTime,
        breaksTaken
    }));
}

// Save timer state to localStorage (so it persists when leaving page)
function saveTimerState() {
    localStorage.setItem('pomodoroState', JSON.stringify({
        remainingTime,
        isStudySession,
        isRunning: false, // Always save as paused (don't auto-resume)
        sessionsCompleted,
        savedAt: Date.now() // Save timestamp to track elapsed time
    }));
    console.log('💾 Timer state saved:', { remainingTime, isStudySession, savedAt: new Date(Date.now()).toLocaleTimeString() });
}

// Restore timer state from localStorage (when returning to timer page)
function restoreTimerState() {
    const saved = localStorage.getItem('pomodoroState');
    if (saved) {
        const state = JSON.parse(saved);
        remainingTime = state.remainingTime || studyDuration;
        isStudySession = state.isStudySession !== false;
        sessionsCompleted = state.sessionsCompleted || 0;
        isRunning = false; // Never auto-resume
        
        // Calculate elapsed time if savedAt timestamp exists
        if (state.savedAt) {
            const elapsedSeconds = Math.floor((Date.now() - state.savedAt) / 1000);
            remainingTime = Math.max(0, remainingTime - elapsedSeconds); // Subtract elapsed time
            console.log('⏰ Elapsed time since leaving page:', elapsedSeconds + 's');
            
            // If timer completed while away, flag it to handle after page loads
            if (remainingTime <= 0) {
                window.pomodoroTimerCompleted = true; // Flag for post-load handling
            }
        }
        
        console.log('⏱️ Timer state restored:', { remainingTime, isStudySession, sessionsCompleted });
    } else {
        // First time - initialize with study duration
        remainingTime = studyDuration;
        isStudySession = true;
    }
}

/**
 * Format time in MM:SS format
 */
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Update timer display
 */
function updateDisplay() {
    timerValue.textContent = formatTime(remainingTime);
}

/**
 * Start the timer
 */
function startTimer() {
    if (isRunning) return;

    isRunning = true;
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    timerStatus.textContent = 'Timer running...';

    timerInterval = setInterval(() => {
        remainingTime--;
        updateDisplay();

        if (remainingTime <= 0) {
            clearInterval(timerInterval);
            completeSession();
        }
    }, 1000);
}

/**
 * Pause the timer
 */
function pauseTimer() {
    if (!isRunning) return;

    isRunning = false;
    clearInterval(timerInterval);
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    timerStatus.textContent = 'Paused';
    
    saveTimerState(); // Save state so it persists if user leaves page
}

/**
 * Reset the timer
 */
function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    isStudySession = true;
    remainingTime = studyDuration;

    startBtn.disabled = false;
    pauseBtn.disabled = true;
    timerStatus.textContent = 'Ready to start';

    updateDisplay();
    updateSessionDisplay();
    
    saveTimerState(); // Save state after reset
}

/**
 * Complete current session
 */
function completeSession() {
    isRunning = false;
    startBtn.disabled = false;
    pauseBtn.disabled = true;

    if (isStudySession) {
        // Study session completed
        sessionsCompleted++;
        totalFocusTime += Math.round(studyDuration / 60);
        
        showNotification('📚 Study session completed! Great work!', 'success');
        playSound();

        if (askBeforeBreak) {
            // Show confirmation modal
            document.getElementById('breakDurationText').textContent = Math.round(breakDuration / 60);
            confirmModal.classList.add('show');
        } else {
            // Auto-start break
            startBreakSession();
        }
    } else {
        // Break completed
        breaksTaken++;
        showNotification('✨ Break completed! Ready for another session?', 'success');
        playSound();

        // Ask if ready for new study session
        resetTimer();
        timerStatus.textContent = 'Break finished - Click Start for next session!';
    }

    updateStatsDisplay();
    saveTimerState(); // Save state after session completion
    saveStats();
}

/**
 * Start break session
 */
function startBreakSession() {
    confirmModal.classList.remove('show');
    isStudySession = false;
    remainingTime = breakDuration;
    timerStatus.textContent = 'Break time - Enjoy your break! ☕';
    updateSessionDisplay();
    updateDisplay();
    saveTimerState(); // Save break session state
    
    // Auto-start the break timer
    setTimeout(() => {
        if (!isRunning) {
            startTimer();
        }
    }, 1500);
}

/**
 * Start break (from confirmation modal)
 */
function startBreak() {
    startBreakSession();
}

/**
 * Skip break and go straight to next study session
 */
function skipBreak() {
    confirmModal.classList.remove('show');
    isStudySession = true;
    remainingTime = studyDuration;
    timerStatus.textContent = 'Ready for next session!';
    updateSessionDisplay();
    updateDisplay();
    sessionNumber.textContent = Math.min(sessionsCompleted + 1, 4);
}

/**
 * Update session display
 */
function updateSessionDisplay() {
    if (isStudySession) {
        sessionType.textContent = 'Study Session';
        sessionType.style.color = '#667eea';
        timerLabel.textContent = 'Study Time';
    } else {
        sessionType.textContent = 'Break Time';
        sessionType.style.color = '#27ae60';
        timerLabel.textContent = 'Break Time';
    }
}

/**
 * Update stats display
 */
function updateStatsDisplay() {
    sessionsCount.textContent = sessionsCompleted;
    focusTimeDisplay.textContent = totalFocusTime + 'm';
    breaksCount.textContent = breaksTaken;
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 4000);
}

/**
 * Play notification sound
 */
function playSound() {
    if (!soundToggle.checked) return;

    try {
        // Create a simple beep sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
        console.log('Audio notification skipped:', error);
    }
}

/**
 * Go back to previous page (MCQ, Topics, Summary, etc.)
 */
function goBack() {
    if (isRunning) {
        const confirm_action = confirm('Timer is running. Are you sure you want to leave?');
        if (!confirm_action) return;
    }
    // Return to previous page using browser history
    if (window.history.length > 1) {
        window.history.back();
    } else {
        // Fallback to dashboard if no history available
        window.location.href = '/dashboard';
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    restoreTimerState(); // Restore timer state BEFORE updating display
    updateDisplay();
    updateStatsDisplay();
    updateSessionDisplay();
    
    // If timer completed while away, trigger the completion logic
    if (window.pomodoroTimerCompleted) {
        window.pomodoroTimerCompleted = false;
        setTimeout(() => {
            completeSession(); // Trigger completion with modal/notification
            updateDisplay(); // Update display after completion
        }, 500);
    }
    
    // Populate modal with current settings
    document.getElementById('studySlider').value = studyDuration / 60;
    document.getElementById('breakSlider').value = breakDuration / 60;
    document.getElementById('confirmBreak').checked = askBeforeBreak;
    updateStudyDisplay();
    updateBreakDisplay();

    console.log('✅ Pomodoro Timer loaded successfully');
});

// Cleanup on page unload
window.addEventListener('beforeunload', (e) => {
    if (isRunning) {
        e.preventDefault();
        e.returnValue = '';
    }
});

/**
 * Settings Modal Functions
 */
function openSettings() {
    if (isRunning) {
        showNotification('⏸️ Pause the timer before changing settings', 'info');
        return;
    }
    // Update sliders to current values
    document.getElementById('studySlider').value = studyDuration / 60;
    document.getElementById('breakSlider').value = breakDuration / 60;
    document.getElementById('confirmBreak').checked = askBeforeBreak;
    updateStudyDisplay();
    updateBreakDisplay();
    settingsModal.classList.add('show');
}

function closeSettings() {
    settingsModal.classList.remove('show');
}

function updateStudyDisplay() {
    const value = document.getElementById('studySlider').value;
    document.getElementById('studyDisplay').textContent = value;
}

function updateBreakDisplay() {
    const value = document.getElementById('breakSlider').value;
    document.getElementById('breakDisplay').textContent = value;
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    if (event.target === settingsModal) {
        closeSettings();
    }
    if (event.target === confirmModal) {
        confirmModal.classList.remove('show');
    }
});
