// ================= CHATBOT FUNCTIONALITY =================

const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');

let isLoading = false;

// Event Listeners
sendButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !isLoading) {
        sendMessage();
    }
});

/**
 * Send message to AI chatbot
 */
async function sendMessage() {
    const message = messageInput.value.trim();

    if (!message) {
        alert('Please enter a message!');
        return;
    }

    if (isLoading) {
        alert('Please wait for the previous response...');
        return;
    }

    // Clear input
    messageInput.value = '';

    // Show user message
    displayMessage(message, 'user');

    // Disable input while loading
    isLoading = true;
    sendButton.disabled = true;
    messageInput.disabled = true;

    // Show loading indicator
    showLoadingIndicator();

    try {
        // Send message to backend
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: message })
        });

        // Remove loading indicator
        removeLoadingIndicator();

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        if (!data.reply) {
            throw new Error('No response from AI');
        }

        // Display AI response
        displayMessage(data.reply, 'bot');

        console.log("✅ Chat response received");

    } catch (error) {
        console.error('❌ Chat error:', error);
        removeLoadingIndicator();
        displayMessage(`Sorry, I couldn't process your question. Please try again. (Error: ${error.message})`, 'bot');
    } finally {
        isLoading = false;
        sendButton.disabled = false;
        messageInput.disabled = false;
        messageInput.focus();
    }
}

/**
 * Display message in chat window
 */
function displayMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * Show loading indicator
 */
function showLoadingIndicator() {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot';
    messageDiv.id = 'loadingIndicator';

    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loading-indicator';
    loadingDiv.innerHTML = '<span></span><span></span><span></span>';

    messageDiv.appendChild(loadingDiv);
    chatMessages.appendChild(messageDiv);

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * Remove loading indicator
 */
function removeLoadingIndicator() {
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (loadingIndicator) {
        loadingIndicator.remove();
    }
}

/**
 * Go back to previous page (MCQ, Topics, Summary, etc.)
 */
function goBack() {
    // Return to previous page using browser history
    if (window.history.length > 1) {
        window.history.back();
    } else {
        // Fallback to dashboard if no history available
        window.location.href = '/dashboard';
    }
}

/**
 * Clear chat history (optional)
 */
function clearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        chatMessages.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">💬</div>
                <p>Start your conversation with me!</p>
                <small style="margin-top: 10px; color: #bbb;">Ask questions about your studies</small>
            </div>
        `;
        messageInput.focus();
    }
}

// Initialize
console.log("✅ Chatbot loaded successfully");
messageInput.focus();
