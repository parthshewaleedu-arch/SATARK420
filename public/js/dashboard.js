/* SecureID - Dashboard JavaScript */

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
    if (tabName === 'card') loadQR();
    if (tabName === 'requests') refreshRequests();
}

// File upload display
const fileInput = document.getElementById('document');
if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const name = e.target.files[0]?.name || '';
        document.getElementById('fileName').textContent = name;
    });
}

// Drag & drop
const dropZone = document.getElementById('fileUploadZone');
if (dropZone) {
    ['dragenter', 'dragover'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.add('dragover')));
    ['dragleave', 'drop'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.remove('dragover')));
}

// Selective disclosure toggle
function toggleDisclosure(docId) {
    const panel = document.getElementById(`disclosure-${docId}`);
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

// QR Code loading
let qrLoaded = false;
async function loadQR() {
    if (qrLoaded) return;
    try {
        const res = await fetch('/dashboard/qr');
        const data = await res.json();
        if (data.qr) {
            document.getElementById('qrContainer').innerHTML = `<img src="${data.qr}" alt="QR Code">`;
            document.getElementById('qrUrl').textContent = data.url;
            qrLoaded = true;
        }
    } catch (err) {
        console.error('QR load failed:', err);
    }
}

// Access requests polling
let pollInterval;
function startPolling() {
    pollInterval = setInterval(refreshRequests, 5000);
}

async function refreshRequests() {
    try {
        const res = await fetch('/api/access-requests');
        const requests = await res.json();
        const badge = document.getElementById('requestBadge');
        if (requests.length > 0) {
            badge.style.display = 'inline';
            badge.textContent = requests.length;
        } else {
            badge.style.display = 'none';
        }

        const list = document.getElementById('requestsList');
        if (requests.length === 0) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><h3>No Pending Requests</h3><p>When someone scans your QR code, requests will appear here.</p></div>`;
            return;
        }

        list.innerHTML = requests.map(req => `
      <div class="request-card" id="request-${req.id}">
        <div class="request-header">
          <span class="request-status status-pending">⏳ Pending</span>
          <span class="request-time">${new Date(req.created_at).toLocaleString()}</span>
        </div>
        <div class="request-details">
          <p><strong>IP Address:</strong> ${req.requester_ip}</p>
          <p><strong>Device:</strong> ${(req.requester_device || 'Unknown').substring(0, 60)}...</p>
          <p><strong>OTP:</strong> <code class="otp-display">${req.otp}</code></p>
        </div>
        <div class="request-actions">
          <button class="btn btn-success btn-sm" onclick="approveRequest(${req.id})">✅ Approve</button>
          <button class="btn btn-danger btn-sm" onclick="denyRequest(${req.id})">❌ Deny</button>
        </div>
      </div>
    `).join('');
    } catch (err) {
        console.error('Refresh failed:', err);
    }
}

async function approveRequest(id) {
    try {
        const res = await fetch(`/api/access-requests/${id}/approve`, { method: 'POST' });
        const data = await res.json();
        if (data.success) {
            const card = document.getElementById(`request-${id}`);
            if (card) {
                card.innerHTML = `<div style="text-align:center;padding:1rem;"><span style="font-size:2rem;">✅</span><p style="color:var(--success);font-weight:600;margin-top:0.5rem;">Approved! OTP: <code class="otp-display">${data.otp}</code></p><p style="color:var(--text-muted);font-size:0.85rem;">Share this OTP with the requester</p></div>`;
            }
            setTimeout(refreshRequests, 3000);
        }
    } catch (err) {
        console.error('Approve failed:', err);
    }
}

async function denyRequest(id) {
    if (!confirm('Deny this access request?')) return;
    try {
        const res = await fetch(`/api/access-requests/${id}/deny`, { method: 'POST' });
        const data = await res.json();
        if (data.success) {
            const card = document.getElementById(`request-${id}`);
            if (card) {
                card.innerHTML = `<div style="text-align:center;padding:1rem;"><span style="font-size:2rem;">🚫</span><p style="color:var(--danger);font-weight:600;margin-top:0.5rem;">Access Denied</p></div>`;
            }
            setTimeout(refreshRequests, 3000);
        }
    } catch (err) {
        console.error('Deny failed:', err);
    }
}

async function refreshLogs() {
    try {
        const res = await fetch('/api/access-logs');
        const logs = await res.json();
        const list = document.getElementById('logsList');

        if (logs.length === 0) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📊</div><h3>No Logs Yet</h3><p>Access attempts will be logged here.</p></div>`;
            return;
        }

        list.innerHTML = `<div class="logs-table-wrap"><table class="logs-table"><thead><tr><th>Time</th><th>Action</th><th>Status</th><th>IP</th><th>Details</th></tr></thead><tbody>${logs.map(log => `
      <tr>
        <td>${new Date(log.created_at).toLocaleString()}</td>
        <td><span class="action-badge">${log.action}</span></td>
        <td><span class="status-badge status-${log.status}">${log.status}</span></td>
        <td><code>${log.requester_ip || 'N/A'}</code></td>
        <td class="log-details">${log.details || '—'}</td>
      </tr>
    `).join('')}</tbody></table></div>`;
    } catch (err) {
        console.error('Logs refresh failed:', err);
    }
}

function downloadCard() {
    const card = document.querySelector('.id-card');
    alert('To save your card, take a screenshot of the card preview above, or print this page.');
}

// Start polling
startPolling();

// URL params for notifications
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('success')) {
    showNotification(urlParams.get('success'), 'success');
}
if (urlParams.get('error')) {
    showNotification(urlParams.get('error'), 'error');
}

function showNotification(msg, type) {
    const div = document.createElement('div');
    div.className = `alert alert-${type}`;
    div.innerHTML = `<span>${type === 'success' ? '✅' : '⚠️'}</span> ${msg}`;
    div.style.cssText = 'position:fixed;top:80px;right:20px;z-index:9999;max-width:400px;animation:fadeIn 0.3s ease;';
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 4000);
}
