/* SATARK - Smart Identity Card Generator */

async function generatePDFCard() {
    const btn = document.getElementById('generatePdfBtn');
    const originalText = btn.textContent;
    btn.textContent = "Generating PDF...";
    btn.disabled = true;

    try {
        // 1. Gather Data
        const nameText = document.querySelector('.id-card-name').textContent.trim();
        const uidText = document.querySelector('.id-card-uid').textContent.replace('UID:', '').trim();
        const qrUrl = document.getElementById('qrUrl').textContent.trim();
        
        const year = new Date().getFullYear();
        // Generate a 5-digit code based on the first 5 chars of UID
        const shortCode = uidText.substring(0, 5).toUpperCase().padEnd(5, 'X');
        // We'll use a placeholder state 'MH' or random, let's use a fixed one or derived
        const autoId = `STK-${year}-MH-${shortCode}`;

        // 2. Setup Canvas dimensions (High-res CR-80 ratio: 1011 x 638)
        const canvasWidth = 1011;
        const canvasHeight = 638;

        // --- FRONT PAGE ---
        const frontCanvas = document.createElement('canvas');
        frontCanvas.width = canvasWidth;
        frontCanvas.height = canvasHeight;
        const ctxFront = frontCanvas.getContext('2d');

        // Draw Front Template
        const frontImg = document.getElementById('card-front-template');
        ctxFront.drawImage(frontImg, 0, 0, canvasWidth, canvasHeight);

        // Overlay Text: Name
        ctxFront.font = "bold 48px Inter, sans-serif";
        ctxFront.fillStyle = "#FFFFFF";
        ctxFront.textAlign = "left";
        ctxFront.fillText(nameText, 80, 420); // Adjust coordinates based on your template design

        // Overlay Text: Auto-generated ID
        ctxFront.font = "bold 32px 'JetBrains Mono', monospace";
        ctxFront.fillStyle = "#3B82F6"; // Tactical Blue
        ctxFront.fillText(`ID: ${autoId}`, 80, 480);
        
        // Add Issue Date
        const issueDate = new Date().toLocaleDateString();
        ctxFront.font = "24px Inter, sans-serif";
        ctxFront.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctxFront.fillText(`Issued: ${issueDate}`, 80, 520);

        // Watermark
        ctxFront.save();
        ctxFront.translate(canvasWidth / 2, canvasHeight / 2);
        ctxFront.rotate(-Math.PI / 6);
        ctxFront.font = "bold 60px 'JetBrains Mono', monospace";
        ctxFront.fillStyle = "rgba(255, 255, 255, 0.05)";
        ctxFront.textAlign = "center";
        ctxFront.fillText("GOVERNMENT PROTOTYPE", 0, 0);
        ctxFront.restore();

        // 3. Generate QR Code
        const qrCanvas = document.createElement('canvas');
        new QRCode(qrCanvas, {
            text: qrUrl,
            width: 180,
            height: 180,
            colorDark : "#000000",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });

        // Wait a tiny bit for QRCode to render into its canvas
        await new Promise(r => setTimeout(r, 100));

        // Get the generated QR image from the qrcode canvas (usually the first canvas inside the container, but since we passed a canvas element, it uses it or creates an img/canvas inside it. Wait, qrcode.js replaces or appends to the element. Let's use a div container instead.)
        const qrContainer = document.createElement('div');
        new QRCode(qrContainer, {
            text: qrUrl,
            width: 180,
            height: 180,
            correctLevel: QRCode.CorrectLevel.H
        });
        
        await new Promise(r => setTimeout(r, 100));
        const qrImgElement = qrContainer.querySelector('canvas') || qrContainer.querySelector('img');

        // Draw QR Code onto Front Canvas
        if (qrImgElement) {
            // Position bottom-right
            ctxFront.drawImage(qrImgElement, canvasWidth - 260, canvasHeight - 260, 180, 180);
        }

        // --- BACK PAGE ---
        const backCanvas = document.createElement('canvas');
        backCanvas.width = canvasWidth;
        backCanvas.height = canvasHeight;
        const ctxBack = backCanvas.getContext('2d');
        
        const backImg = document.getElementById('card-back-template');
        ctxBack.drawImage(backImg, 0, 0, canvasWidth, canvasHeight);

        // 4. Generate PDF
        const { jsPDF } = window.jspdf;
        // CR-80 size: 85.6mm x 53.98mm
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [85.6, 53.98]
        });

        const frontDataUrl = frontCanvas.toDataURL('image/jpeg', 1.0);
        pdf.addImage(frontDataUrl, 'JPEG', 0, 0, 85.6, 53.98);

        pdf.addPage();

        const backDataUrl = backCanvas.toDataURL('image/jpeg', 1.0);
        pdf.addImage(backDataUrl, 'JPEG', 0, 0, 85.6, 53.98);

        // 5. Download PDF
        pdf.save(`SATARK_Card_${nameText.replace(/\s+/g, '_')}.pdf`);

        showNotification('Smart Card PDF generated successfully!', 'success');
    } catch (err) {
        console.error("PDF Generation Error:", err);
        showNotification('Failed to generate PDF card.', 'error');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}
