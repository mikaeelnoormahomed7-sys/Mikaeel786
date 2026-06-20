const sessionId = 'session_' + Math.random().toString(36).substr(2, 9);
let currentImageData = null;
let currentImageType = null;
let currentTopic = '';
let isStreaming = false;

function setTopic(topic) {
    currentTopic = topic;
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    if (topic) {
        const badge = document.getElementById('topicBadge');
        badge.style.display = 'flex';
        document.getElementById('topicText').textContent = '📌 Topic: ' + topic;
        document.querySelector(`[onclick="setTopic('${topic}')"]`)?.classList.add('active');
    } else {
        document.getElementById('topicBadge').style.display = 'none';
        document.querySelector('[onclick="setTopic(\'\')"]')?.classList.add('active');
    }
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image file (JPEG, PNG, GIF, or WebP)');
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        alert('Image file is too large. Please upload an image under 20MB.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const dataUrl = e.target.result;
        const base64 = dataUrl.split(',')[1];
        currentImageData = base64;
        currentImageType = file.type;

        document.getElementById('previewImg').src = dataUrl;
        document.getElementById('imagePreview').style.display = 'block';
    };
    reader.readAsDataURL(file);
    event.target.value = '';
}

function removeImage() {
    currentImageData = null;
    currentImageType = null;
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('previewImg').src = '';
}

function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function autoResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
}

function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function addMessage(role, content, imageDataUrl) {
    const chatArea = document.getElementById('chatArea');

    // Remove welcome card on first message
    const welcomeCard = chatArea.querySelector('.welcome-card');
    if (welcomeCard) welcomeCard.remove();

    const messageEl = document.createElement('div');
    messageEl.className = `message ${role}`;

    const avatar = role === 'user' ? '👤' : '🏛️';

    let imageHtml = '';
    if (imageDataUrl) {
        imageHtml = `<img src="${imageDataUrl}" alt="Uploaded document">`;
    }

    messageEl.innerHTML = `
        <div class="message-avatar">${avatar}</div>
        <div class="message-content">
            <div class="message-bubble" id="${role === 'assistant' ? 'latest-assistant' : ''}">
                ${imageHtml}
                ${role === 'user' ? escapeHtml(content) : ''}
            </div>
            <div class="message-time">${getCurrentTime()}</div>
        </div>
    `;

    chatArea.appendChild(messageEl);
    chatArea.scrollTop = chatArea.scrollHeight;

    return messageEl.querySelector('.message-bubble');
}

function addTypingIndicator() {
    const chatArea = document.getElementById('chatArea');
    const indicator = document.createElement('div');
    indicator.className = 'message assistant';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = `
        <div class="message-avatar">🏛️</div>
        <div class="message-content">
            <div class="message-bubble">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        </div>
    `;
    chatArea.appendChild(indicator);
    chatArea.scrollTop = chatArea.scrollHeight;
    return indicator;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(text));
    return div.innerHTML;
}

function renderMarkdown(text) {
    // Headers
    text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    text = text.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // Bold/italic
    text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Code blocks
    text = text.replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Blockquotes
    text = text.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

    // Horizontal rule
    text = text.replace(/^---$/gm, '<hr style="border-color: var(--pwc-border); margin: 12px 0;">');

    // Tables
    text = text.replace(/\|(.+)\|\n\|[-| :]+\|\n((?:\|.+\|\n?)+)/g, (match, header, rows) => {
        const headers = header.split('|').filter(h => h.trim()).map(h => `<th>${h.trim()}</th>`).join('');
        const rowsHtml = rows.trim().split('\n').map(row => {
            const cells = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('');
            return `<tr>${cells}</tr>`;
        }).join('');
        return `<table><thead><tr>${headers}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
    });

    // Lists
    text = text.replace(/^(\d+)\. (.+)$/gm, (m, n, content) => `<li>${content}</li>`);
    text = text.replace(/^[*\-] (.+)$/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>\n?)+/g, match => {
        if (/^\d/.test(match)) return `<ol>${match}</ol>`;
        return `<ul>${match}</ul>`;
    });

    // Color-code risk levels
    text = text.replace(/\b(HIGH RISK|HIGH)\b/g, '<span class="risk-high">$1</span>');
    text = text.replace(/\b(MEDIUM RISK|MEDIUM)\b/g, '<span class="risk-medium">$1</span>');
    text = text.replace(/\b(LOW RISK|LOW)\b/g, '<span class="risk-low">$1</span>');

    // Paragraphs
    text = text.split('\n\n').map(para => {
        para = para.trim();
        if (!para) return '';
        if (para.startsWith('<h') || para.startsWith('<ul') || para.startsWith('<ol') ||
            para.startsWith('<pre') || para.startsWith('<table') || para.startsWith('<blockquote') || para.startsWith('<hr')) {
            return para;
        }
        return `<p>${para.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    return text;
}

async function sendMessage() {
    if (isStreaming) return;

    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    const imageData = currentImageData;
    const imageType = currentImageType;
    const imagePreviewSrc = imageData ? document.getElementById('previewImg').src : null;

    if (!message && !imageData) return;

    // Build final message with topic prefix
    let finalMessage = message;
    if (currentTopic && message) {
        finalMessage = `[Audit Area: ${currentTopic}]\n\n${message}`;
    } else if (currentTopic && !message) {
        finalMessage = `Please help me with: ${currentTopic}`;
    }

    // Clear inputs
    input.value = '';
    input.style.height = 'auto';
    removeImage();

    // Disable send button
    isStreaming = true;
    document.getElementById('sendBtn').disabled = true;

    // Show user message
    addMessage('user', message || '(Image attached for analysis)', imagePreviewSrc);

    // Show typing indicator
    const typingIndicator = addTypingIndicator();

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                session_id: sessionId,
                message: finalMessage,
                image_data: imageData,
                image_type: imageType,
            })
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        // Remove typing indicator and create assistant bubble
        typingIndicator.remove();
        const assistantBubble = addMessage('assistant', '');
        let fullText = '';

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const dataStr = line.slice(6);
                    if (!dataStr.trim()) continue;

                    try {
                        const data = JSON.parse(dataStr);

                        if (data.error) {
                            assistantBubble.innerHTML = `<p style="color: var(--danger);">⚠️ Error: ${escapeHtml(data.error)}</p>`;
                            break;
                        }

                        if (data.text) {
                            fullText += data.text;
                            assistantBubble.innerHTML = renderMarkdown(fullText);
                            document.getElementById('chatArea').scrollTop = document.getElementById('chatArea').scrollHeight;
                        }

                        if (data.done) {
                            assistantBubble.innerHTML = renderMarkdown(fullText);
                        }
                    } catch (e) {
                        // Skip malformed JSON chunks
                    }
                }
            }
        }

    } catch (error) {
        typingIndicator.remove();
        const errorBubble = addMessage('assistant', '');
        errorBubble.innerHTML = `<p style="color: var(--danger);">⚠️ Connection error: ${escapeHtml(error.message)}. Please check that your ANTHROPIC_API_KEY is set and try again.</p>`;
    } finally {
        isStreaming = false;
        document.getElementById('sendBtn').disabled = false;
        document.getElementById('messageInput').focus();
    }
}

async function resetChat() {
    try {
        await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: sessionId })
        });
    } catch (e) {}

    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = `
        <div class="welcome-card">
            <div class="welcome-icon">🏛️</div>
            <h2>Session Reset</h2>
            <p>Your conversation has been cleared. Start a new audit query below.</p>
            <p class="welcome-tip"><strong>Tip:</strong> Use the sidebar to select a specific audit domain, or type your question directly.</p>
        </div>
    `;
    removeImage();
    setTopic('');
}

// Initialize
document.getElementById('messageInput').focus();
