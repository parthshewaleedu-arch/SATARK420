/* SecureID - Document Viewer JavaScript */

const timerValue = document.getElementById('timerValue');
const timerText = document.getElementById('timerText');

function updateTimer() {
    const now = Date.now();
    const remaining = Math.max(0, expiresAt - now);

    if (remaining <= 0) {
        timerValue.textContent = '00:00';
        if (timerText) timerText.textContent = 'expired';
        document.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0a0e1a;color:#f1f5f9;font-family:Inter,sans-serif;text-align:center;">
        <div>
          <div style="font-size:4rem;margin-bottom:1rem;">⏰</div>
          <h1 style="font-size:2rem;margin-bottom:0.5rem;">Session Expired</h1>
          <p style="color:#94a3b8;margin-bottom:2rem;">Your 2-minute viewing session has ended.</p>
          <a href="/" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#06b6d4);color:white;border-radius:12px;text-decoration:none;font-weight:600;">Go Home</a>
        </div>
      </div>`;
        return;
    }

    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    timerValue.textContent = display;
    if (timerText) timerText.textContent = display;

    // Color change when less than 30 seconds
    if (remaining < 30000) {
        timerValue.style.animation = 'pulse 0.5s ease-in-out infinite alternate';
    }

    requestAnimationFrame(updateTimer);
}

// Add pulse animation
const style = document.createElement('style');
style.textContent = `@keyframes pulse { 0% { opacity: 1; } 100% { opacity: 0.4; } }`;
document.head.appendChild(style);

// Disable right-click on documents
document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.viewer-doc-content')) {
        e.preventDefault();
    }
});

// Multiple watermark texts
const watermark = document.getElementById('watermark');
if (watermark) {
    watermark.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const div = document.createElement('div');
        div.className = 'watermark-text';
        div.textContent = `CONFIDENTIAL • VIEW ONLY • ${new Date().toISOString().slice(0, 19)}`;
        div.style.top = `${(i * 120) - 200}px`;
        div.style.left = `${((i % 3) * 600) - 200}px`;
        div.style.transform = `rotate(-30deg)`;
        watermark.appendChild(div);
    }
}

// Start timer
updateTimer();
