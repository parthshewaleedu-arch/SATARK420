/* SATARK - Verification Portal */

const otpInputs = document.querySelectorAll('.otp-input');
const otpHidden = document.getElementById('otpHidden');
const verifyBtn = document.getElementById('verifyBtn');

otpInputs.forEach((input, index) => {
  input.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
    if (e.target.value && index < otpInputs.length - 1) otpInputs[index + 1].focus();
    updateOTPValue();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !e.target.value && index > 0) otpInputs[index - 1].focus();
  });
  input.addEventListener('paste', (e) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/[^0-9]/g, '');
    for (let i = 0; i < Math.min(paste.length, otpInputs.length); i++) otpInputs[i].value = paste[i];
    if (paste.length >= otpInputs.length) otpInputs[otpInputs.length - 1].focus();
    updateOTPValue();
  });
});

function updateOTPValue() {
  const otp = Array.from(otpInputs).map(i => i.value).join('');
  if (otpHidden) otpHidden.value = otp;
  if (verifyBtn) verifyBtn.disabled = otp.length !== 6;
}

function startStatusPolling(uid, requestId) {
  const statusBox = document.getElementById('statusBox');
  const poll = setInterval(async () => {
    try {
      const res = await fetch(`/api/check-request-status/${requestId}`);
      const data = await res.json();
      if (data.status === 'approved') {
        clearInterval(poll);
        statusBox.className = 'verify-status-box approved';
        statusBox.innerHTML = '<p id="statusMessage" style="color:var(--ok);font-weight:600;">Owner approved. Enter the OTP now.</p>';
      } else if (data.status === 'denied') {
        clearInterval(poll);
        statusBox.className = 'verify-status-box denied';
        statusBox.innerHTML = '<p id="statusMessage" style="color:var(--no);font-weight:600;">Access denied by the card owner.</p>';
        if (verifyBtn) verifyBtn.disabled = true;
      }
    } catch (err) { console.error('Poll error:', err); }
  }, 3000);
}
