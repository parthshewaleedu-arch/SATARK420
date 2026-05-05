/* SATARK - Dashboard */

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
  if (tabName === 'logs') refreshLogs();
}

const fileInput = document.getElementById('document');
if (fileInput) {
  fileInput.addEventListener('change', (e) => {
    document.getElementById('fileName').textContent = e.target.files[0]?.name || '';
  });
}

const dropZone = document.getElementById('fileUploadZone');
if (dropZone) {
  ['dragenter', 'dragover'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.add('dragover')));
  ['dragleave', 'drop'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.remove('dragover')));
}

function toggleDisclosure(docId) {
  const panel = document.getElementById(`disclosure-${docId}`);
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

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
  } catch (err) { console.error('QR load failed:', err); }
}

// Polling with system pulse
let pollInterval;
const pulse = document.getElementById('systemPulse');

function startPolling() {
  pollInterval = setInterval(() => {
    if (pulse) { pulse.classList.add('active'); setTimeout(() => pulse.classList.remove('active'), 800); }
    refreshRequests();
  }, 5000);
}

async function refreshRequests() {
  try {
    const res = await fetch('/api/access-requests');
    const requests = await res.json();
    const badge = document.getElementById('requestBadge');
    badge.style.display = requests.length > 0 ? 'inline' : 'none';
    badge.textContent = requests.length;

    const list = document.getElementById('requestsList');
    if (requests.length === 0) {
      list.innerHTML = `<div class="empty-state"><h3>No Pending Requests</h3><p>When someone scans your QR code, requests will appear here.</p></div>`;
      return;
    }
    list.innerHTML = requests.map(req => `
      <div class="request-card" id="request-${req.id}">
        <div class="request-header">
          <span class="request-status status-pending">PENDING</span>
          <span class="request-time mono">${new Date(req.created_at).toLocaleString()}</span>
        </div>
        <div class="request-details">
          <p><strong>IP Address:</strong> <span class="mono">${req.requester_ip}</span></p>
          <p><strong>Device:</strong> <span class="mono dense">${(req.requester_device || 'Unknown').substring(0, 60)}...</span></p>
          <p><strong>OTP:</strong> <code class="otp-display mono">${req.otp}</code></p>
        </div>
        <div class="request-actions">
          <button class="btn btn-success btn-sm" onclick="approveRequest(${req.id})">Approve</button>
          <button class="btn btn-danger btn-sm" onclick="denyRequest(${req.id})">Deny</button>
        </div>
      </div>
    `).join('');
  } catch (err) { console.error('Refresh failed:', err); }
}

async function approveRequest(id) {
  try {
    const res = await fetch(`/api/access-requests/${id}/approve`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      const card = document.getElementById(`request-${id}`);
      if (card) card.innerHTML = `<div style="text-align:center;padding:1rem;"><p style="color:var(--ok);font-weight:600;">Approved — OTP: <code class="otp-display mono">${data.otp}</code></p><p style="color:var(--t3);font-size:0.8rem;">Share this OTP with the requester</p></div>`;
      setTimeout(refreshRequests, 3000);
    }
  } catch (err) { console.error('Approve failed:', err); }
}

async function denyRequest(id) {
  if (!confirm('Deny this access request?')) return;
  try {
    const res = await fetch(`/api/access-requests/${id}/deny`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      const card = document.getElementById(`request-${id}`);
      if (card) card.innerHTML = `<div style="text-align:center;padding:1rem;"><p style="color:var(--no);font-weight:600;">Access Denied</p></div>`;
      setTimeout(refreshRequests, 3000);
    }
  } catch (err) { console.error('Deny failed:', err); }
}

async function refreshLogs() {
  try {
    const res = await fetch('/api/access-logs');
    const logs = await res.json();
    const list = document.getElementById('logsList');
    if (logs.length === 0) {
      list.innerHTML = `<div class="empty-state"><h3>No Logs Yet</h3><p>Access attempts will be logged here.</p></div>`;
      return;
    }
    list.innerHTML = `<div class="console-feed">${logs.map(log => `
      <div class="console-entry">
        <span class="console-time mono">${new Date(log.created_at).toLocaleString()}</span>
        <span class="action-badge">${log.action}</span>
        <span class="status-badge status-${log.status}">${log.status}</span>
        <span class="console-ip mono">${log.requester_ip || 'N/A'}</span>
        <span class="console-detail">${log.details || '—'}</span>
      </div>
    `).join('')}</div>`;
  } catch (err) { console.error('Logs refresh failed:', err); }
}

// downloadCard replaced by generatePDFCard in card-generator.js

startPolling();

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('success')) showNotification(urlParams.get('success'), 'success');
if (urlParams.get('error')) showNotification(urlParams.get('error'), 'error');

function showNotification(msg, type) {
  const div = document.createElement('div');
  div.className = `alert alert-${type}`;
  div.textContent = msg;
  div.style.cssText = 'position:fixed;top:80px;right:20px;z-index:9999;max-width:400px;animation:fadeIn 0.2s ease-in-out;';
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 4000);
}
