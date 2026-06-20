const sessionId = 'mikaeel_' + Math.random().toString(36).substr(2, 9);
let currentCategory = 'general';
let currentImageData = null;
let currentImageType = null;
let isStreaming = false;

const categoryMeta = {
    general: { label: 'All Areas / General', desc: 'Ask any audit question or upload an image of your workpaper, exam question, or client document' },
    vat: { label: 'VAT Compliance Testing', desc: 'VAT201 extraction, DataSnipper, SARS assessments, TB reconciliation (Symrise)' },
    ap: { label: 'Accounts Payable', desc: 'SURL, supplier statements, FX translation, targeted and non-stat sampling (Symrise & BARC)' },
    ppe: { label: 'PPE & Depreciation', desc: 'Additions testing, useful lives, depreciation schedules, IFRS 16 separation (WFP, R4U, BARC)' },
    premiums: { label: 'Premiums Testing', desc: 'Altrisk, MIP, Off-platform premiums, vouching vs tracing, IFRS 17 (HLAC FY2026)' },
    reinsurance: { label: 'Reinsurance Expenses', desc: 'RI premiums inwards/outwards, quota share, MIP 80% methodology (HLAC)' },
    cell_captive: { label: 'Cell Captive Liabilities', desc: 'Legacy, Ethiqal, Naked cells, OSC/IBNR/UPR walkthrough EGA (Hollard HSI)' },
    risk_sira: { label: 'Risk Assessment & SIRA', desc: 'SIRA 5-step scoping, risk assessment analytics, Aura scoping workflow (Hollard FundCo & Holdings)' },
    walkthroughs: { label: 'Walkthroughs & Controls', desc: 'Walkthrough documentation, ITGC, EUC classification, control activities (Hollard)' },
    lor_eat: { label: 'SAICA EAT / LOR Writing', desc: 'Learning outcomes, enabling acumens, PVAAs, CA(SA) competency records' },
    reporting: { label: 'Audit Reporting & Opinions', desc: 'Audit opinions, KAMs, going concern, Document Bot, ISA 700-720' },
    study: { label: 'Study / CA(SA) Prep', desc: 'IFRS, ISA, IAS technical standards, Milpark exam preparation' }
};

function switchCategory(category, btn) {
    if (currentCategory === category && !btn) return;

    currentCategory = category;

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const meta = categoryMeta[category] || categoryMeta.general;
    document.getElementById('headerCategory').textContent = meta.label;
    document.getElementById('headerDesc').textContent = meta.desc;

    // Show category switch banner in chat if there are messages
    const chatArea = document.getElementById('chatArea');
    const hasMessages = chatArea.querySelector('.message');
    if (hasMessages) {
        const banner = document.createElement('div');
        banner.className = 'category-banner';
        banner.innerHTML = `<span>📁</span> <span>Switched to: <strong>${meta.label}</strong></span>`;
        chatArea.appendChild(banner);
        chatArea.scrollTop = chatArea.scrollHeight;
    }
}

function quickStart(category, message) {
    const btn = document.querySelector(`[data-category="${category}"]`);
    switchCategory(category, btn);

    setTimeout(() => {
        document.getElementById('messageInput').value = message;
        document.getElementById('messageInput').style.height = 'auto';
        document.getElementById('messageInput').style.height =
            Math.min(document.getElementById('messageInput').scrollHeight, 120) + 'px';
        sendMessage();
    }, 100);
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image (JPEG, PNG, GIF, or WebP).');
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        alert('Image too large. Please upload under 20MB.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        currentImageData = e.target.result.split(',')[1];
        currentImageType = file.type;
        document.getElementById('previewImg').src = e.target.result;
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

function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function time() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escHtml(t) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(t));
    return d.innerHTML;
}

function removeWelcome() {
    const wc = document.getElementById('welcomeCard');
    if (wc) wc.remove();
}

function appendUserMessage(text, imgSrc) {
    removeWelcome();
    const chatArea = document.getElementById('chatArea');
    const el = document.createElement('div');
    el.className = 'message user';

    let imgHtml = '';
    if (imgSrc) {
        imgHtml = `<img src="${imgSrc}" alt="Uploaded document" class="doc-img">`;
    }

    el.innerHTML = `
        <div class="message-avatar">👤</div>
        <div class="message-content">
            <div class="message-bubble">
                ${imgHtml}
                ${text ? `<p>${escHtml(text)}</p>` : ''}
            </div>
            <div class="message-time">${time()}</div>
        </div>
    `;
    chatArea.appendChild(el);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function addTypingIndicator() {
    const chatArea = document.getElementById('chatArea');
    const el = document.createElement('div');
    el.className = 'message assistant';
    el.id = 'typingIndicator';
    el.innerHTML = `
        <div class="message-avatar">PwC</div>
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
    chatArea.appendChild(el);
    chatArea.scrollTop = chatArea.scrollHeight;
    return el;
}

function createAssistantBubble() {
    const chatArea = document.getElementById('chatArea');
    const el = document.createElement('div');
    el.className = 'message assistant';
    el.innerHTML = `
        <div class="message-avatar">PwC</div>
        <div class="message-content">
            <div class="message-bubble" id="streamBubble"></div>
            <div class="message-time" id="streamTime"></div>
        </div>
    `;
    chatArea.appendChild(el);
    return document.getElementById('streamBubble');
}

function renderMarkdown(text) {
    // Fenced code blocks
    text = text.replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

    // Headers
    text = text.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
    text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    text = text.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // Bold, italic, inline code
    text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Horizontal rule
    text = text.replace(/^---+$/gm, '<hr>');

    // Blockquotes
    text = text.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

    // Tables
    text = text.replace(/(\|.+\|\n)((?:\|[-: ]+\|)+\n)((?:\|.+\|\n?)+)/g, (match, header, sep, body) => {
        const heads = header.split('|').filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join('');
        const rows = body.trim().split('\n').map(row => {
            const cells = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('');
            return `<tr>${cells}</tr>`;
        }).join('');
        return `<table><thead><tr>${heads}</tr></thead><tbody>${rows}</tbody></table>`;
    });

    // Lists (handle before paragraphs)
    // Ordered
    text = text.replace(/(?:^|\n)(\d+\. .+(?:\n(?!\n).+)*)+/g, match => {
        const items = match.trim().split('\n').filter(l => /^\d+\. /.test(l.trim()));
        const lis = items.map(i => `<li>${i.replace(/^\d+\. /, '')}</li>`).join('');
        return `<ol>${lis}</ol>`;
    });

    // Unordered
    text = text.replace(/(?:^|\n)([-*] .+(?:\n(?!\n).+)*)+/g, match => {
        const items = match.trim().split('\n').filter(l => /^[-*] /.test(l.trim()));
        const lis = items.map(i => `<li>${i.replace(/^[-*] /, '')}</li>`).join('');
        return `<ul>${lis}</ul>`;
    });

    // Risk level highlights
    text = text.replace(/\b(HIGH RISK|HIGH)\b/g, '<span class="badge-high">$1</span>');
    text = text.replace(/\b(MEDIUM RISK|MEDIUM)\b/g, '<span class="badge-medium">$1</span>');
    text = text.replace(/\b(LOW RISK|LOW)\b/g, '<span class="badge-low">$1</span>');

    // Confidence ratings
    text = text.replace(/(\d{1,3}%\s*confidence)/gi, '<span class="confidence">$1</span>');

    // Paragraphs
    const blocks = text.split(/\n{2,}/);
    text = blocks.map(block => {
        block = block.trim();
        if (!block) return '';
        if (/^<(h[1-4]|ul|ol|pre|table|blockquote|hr)/.test(block)) return block;
        return `<p>${block.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    return text;
}

async function sendMessage() {
    if (isStreaming) return;

    const inputEl = document.getElementById('messageInput');
    const message = inputEl.value.trim();
    const imgData = currentImageData;
    const imgType = currentImageType;
    const imgSrc = imgData ? document.getElementById('previewImg').src : null;

    if (!message && !imgData) return;

    // Clear input
    inputEl.value = '';
    inputEl.style.height = 'auto';
    removeImage();

    isStreaming = true;
    document.getElementById('sendBtn').disabled = true;

    appendUserMessage(message, imgSrc);

    const typing = addTypingIndicator();

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                session_id: sessionId,
                category: currentCategory,
                message: message,
                image_data: imgData,
                image_type: imgType,
            })
        });

        if (!res.ok) throw new Error(`Server error ${res.status}`);

        typing.remove();
        const bubble = createAssistantBubble();
        let fullText = '';

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            for (const line of chunk.split('\n')) {
                if (!line.startsWith('data: ')) continue;
                const dataStr = line.slice(6).trim();
                if (!dataStr) continue;

                try {
                    const data = JSON.parse(dataStr);
                    if (data.error) {
                        bubble.innerHTML = `<p style="color:var(--danger)">Error: ${escHtml(data.error)}</p>`;
                        break;
                    }
                    if (data.text) {
                        fullText += data.text;
                        bubble.innerHTML = renderMarkdown(fullText);
                        document.getElementById('chatArea').scrollTop = document.getElementById('chatArea').scrollHeight;
                    }
                    if (data.done) {
                        const timeEl = document.getElementById('streamTime');
                        if (timeEl) timeEl.textContent = time();
                    }
                } catch (e) { /* skip malformed */ }
            }
        }

    } catch (err) {
        typing.remove();
        const bubble = createAssistantBubble();
        bubble.innerHTML = `<p style="color:var(--danger)">Connection error: ${escHtml(err.message)}. Check that ANTHROPIC_API_KEY is set and the server is running.</p>`;
    } finally {
        isStreaming = false;
        document.getElementById('sendBtn').disabled = false;
        inputEl.focus();
    }
}

async function resetChat() {
    try {
        await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: sessionId, category: currentCategory })
        });
    } catch (e) {}

    removeImage();

    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = `
        <div class="category-banner" id="welcomeCard" style="justify-content:center;border-radius:10px;padding:16px;">
            <span>🔄</span>
            <span>Session cleared. Ready for a new conversation.</span>
        </div>
    `;
}

// Init
document.getElementById('messageInput').focus();
