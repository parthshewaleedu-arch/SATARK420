/* SATARK - Document Viewer */

const timerValue = document.getElementById('timerValue');
const timerText = document.getElementById('timerText');
const progressBar = document.getElementById('progressBar');
const totalDuration = 2 * 60 * 1000; // 2 minutes

function updateTimer() {
  const now = Date.now();
  const remaining = Math.max(0, expiresAt - now);

  if (remaining <= 0) {
    if (timerValue) timerValue.textContent = '00:00';
    if (timerText) timerText.textContent = 'expired';
    if (progressBar) progressBar.style.width = '0%';
    document.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#05070A;color:#E2E8F0;font-family:Inter,sans-serif;text-align:center;">
        <div>
          <h1 style="font-size:2rem;margin-bottom:0.5rem;">Session Expired</h1>
          <p style="color:#64748B;margin-bottom:2rem;">Your 2-minute viewing session has ended.</p>
          <a href="/" style="display:inline-block;padding:12px 24px;background:#3B82F6;color:white;border-radius:8px;text-decoration:none;font-weight:600;">Go Home</a>
        </div>
      </div>`;
    return;
  }

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  if (timerValue) timerValue.textContent = display;
  if (timerText) timerText.textContent = display;

  // Progress bar depletion
  const pct = (remaining / totalDuration) * 100;
  if (progressBar) {
    progressBar.style.width = pct + '%';
    if (pct < 25) progressBar.style.background = '#EF4444';
    else if (pct < 50) progressBar.style.background = '#F59E0B';
  }

  requestAnimationFrame(updateTimer);
}

// Disable right-click on documents
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.viewer-doc-content')) e.preventDefault();
});

// Multiple watermark texts
const watermark = document.getElementById('watermark');
if (watermark) {
  watermark.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const div = document.createElement('div');
    div.className = 'watermark-text';
    div.textContent = `CONFIDENTIAL | VIEW ONLY | ${new Date().toISOString().slice(0, 19)}`;
    div.style.top = `${(i * 120) - 200}px`;
    div.style.left = `${((i % 3) * 600) - 200}px`;
    div.style.transform = `rotate(-30deg)`;
    watermark.appendChild(div);
  }
}

updateTimer();
