# 🛡️ Smart Secure Digital Identity Card System

> **A comprehensive, consent-controlled, multi-factor authenticated document sharing platform designed to replace unsecured physical photocopies.**

The Smart Secure Digital Identity Card System solves the critical problem of identity theft and uncontrolled data sharing. Instead of handing over a physical ID or a photocopy (which can be infinitely duplicated, stored, and leaked), the user presents a physical (or digital) card containing a **QR code**. This QR code acts merely as a pointer to a highly secure, encrypted digital vault. Access to the documents within the vault is strictly time-limited, requires explicit real-time approval from the owner, is protected by a One-Time Password (OTP), and leaves a permanent audit trail.

---

## 🌟 Comprehensive Feature Set

### 1. Document Management & Security
- **AES-256-CBC Encryption at Rest:** When an owner uploads an identity document (PDF, JPG, PNG), it is immediately encrypted on the server before being saved to the disk. A unique Initialization Vector (IV) is generated for every single file.
- **On-the-Fly Decryption:** Documents are never stored unencrypted. They are decrypted in memory only when a valid, active session token requests them, and are streamed directly to the browser with `no-store` cache-control headers.
- **Selective Disclosure:** Owners have granular toggle controls over what data is shared. They can choose to allow or restrict specific data points (e.g., "Allow Photo", "Allow Date of Birth", "Allow Last 4 Digits only"). *Note: UI toggles are implemented, representing the foundation for dynamic document masking.*

### 2. The Verification Flow (Step-by-Step)
- **Step 1: The Scan (Zero-Knowledge Pointer):** The verifier scans the QR code. The QR code contains no personal data; it only contains a URL with the owner's unique ID (`uid`).
- **Step 2: Request Initialization:** Scanning the QR instantly creates a "Pending Access Request" in the database. The system automatically captures the verifier's IP address and User-Agent (device info).
- **Step 3: Real-Time Polling & Notification:** The owner's dashboard polls the server. The owner instantly sees a new request popup showing the verifier's IP and device, along with a randomly generated 6-digit OTP.
- **Step 4: Explicit Owner Consent:** The owner must click "Approve" (or "Deny"). If approved, the owner reads the 6-digit OTP to the verifier (acting as a physical presence check).
- **Step 5: OTP Validation:** The verifier enters the OTP into their portal. The system checks if the request was approved by the owner, if the OTP matches, and if the OTP hasn't expired (OTPs expire in 5 minutes).
- **Step 6: Token Generation:** Upon successful OTP validation, a short-lived, unique UUIDv4 Session Token is generated.

### 3. Secure Document Viewer
- **Strict Time Limits (The 2-Minute Window):** The session token is hard-coded to expire in exactly 2 minutes. A live JavaScript countdown timer is displayed in the UI.
- **Auto-Revocation:** Once the timer hits 00:00, the viewer interface immediately self-destructs and redirects the user away. Any subsequent network requests using that token will be rejected by the server.
- **Dynamic Watermarking:** The document viewer overlays multiple CSS-based watermarks across the document. The watermark includes text like "CONFIDENTIAL • VIEW ONLY" alongside the exact UTC timestamp of the viewing session.
- **Anti-Save Measures:** Right-click context menus are disabled via JavaScript in the viewer area to deter casual saving of the document images.

### 4. Audit & Accountability
- **Immutable Access Logs:** Every single action generates a log entry in the `access_logs` table.
- **Logged Events Include:** 
  - Initial access request creation.
  - Owner decisions (Approval or Denial).
  - OTP verification attempts (Success, Failed, or Expired).
- **Log Details:** Every log records the Timestamp, Action Type, Status, Requesting IP Address, and Device User-Agent. This gives the owner a complete history of exactly who tried to view their ID and when.

### 5. Premium UI/UX Design System
- **Dark Mode Glassmorphism:** The entire application uses a bespoke, premium dark-mode aesthetic utilizing deep blues/purples (`#0a0e1a`), translucent panels (`backdrop-filter: blur`), and vibrant gradients (Indigo to Cyan).
- **Responsive Layout:** Built with CSS Flexbox and Grid, ensuring the dashboard and verifier portals look perfect on desktop monitors and mobile devices alike.
- **Interactive Micro-Animations:** Includes floating orb background animations, hover states with glow effects (`box-shadow`), pulse animations on critical elements (like the expiring countdown timer), and smooth tab switching.

---

## 🏗️ Technical Architecture & Stack

### Backend Infrastructure
- **Runtime:** Node.js
- **Framework:** Express.js (Handling routing, middleware, and HTTP responses)
- **Session Management:** `express-session` using in-memory storage (tracks authenticated owner logins).
- **File Uploads:** `multer` (Files are captured in memory buffers, encrypted, and then written to the disk to prevent unencrypted temp files).

### Database Layer
- **Engine:** SQLite via `sql.js` (A WebAssembly port of SQLite).
- **Why sql.js?:** Chosen specifically to avoid the complex native C++ compilation requirements of `better-sqlite3` on Windows environments, ensuring maximum portability and zero-friction installation.
- **Relational Schema:**
  - `users`: Stores UID, bcrypt-hashed passwords, and profile data.
  - `documents`: Stores file metadata, encryption IVs, and selective disclosure flags.
  - `access_requests`: Tracks pending/approved/denied states, OTPs, and expiry times.
  - `session_tokens`: Stores the 2-minute UUID tokens granting access.
  - `access_logs`: The append-only audit trail.

### Frontend Layer
- **Templating:** EJS (Embedded JavaScript) for server-side rendering of dynamic data (injecting User IDs, logs, and document lists directly into the HTML).
- **Client-Side JavaScript:** 
  - `dashboard.js`: Handles tab switching, QR code asynchronous loading, and the 5-second interval polling (`fetch`) to check for new access requests and update the UI without refreshing.
  - `verify.js`: Handles the 6-digit OTP input splitting (auto-focusing next inputs, handling paste events) and polls the server to see if the owner has clicked "Approve" yet.
  - `viewer.js`: Manages the strictly enforced local countdown timer, the dynamic multi-layered watermark generation, and right-click prevention.
- **CSS Architecture:** A single, highly optimized `style.css` file utilizing CSS Custom Properties (`:root` variables) for absolute consistency in colors, border-radii, and transition timings.

---

## 🚀 Setup & Installation Guide

### Prerequisites
- Node.js (v16.x or higher)
- NPM or Yarn
- Git

### Running Locally
1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd antig
   ```

2. **Install all dependencies:**
   ```bash
   npm install
   ```

3. **Start the application:**
   ```bash
   npm start
   # The server will output:
   # 🔐 Smart Secure Digital Identity Card System
   #    Local:   http://localhost:3000
   #    Network: http://<YOUR_LOCAL_IP>:3000
   ```

4. **Testing locally across devices:** 
   Connect your mobile phone to the same WiFi network as your PC, and navigate to the `Network` URL provided in the terminal output to test the QR scanning flow physically.

### Deploying for Global Access (Production)
To make this system accessible from anywhere in the world (without relying on temporary local tunnels like ngrok/Cloudflare), deploy to a cloud provider like **Render.com**.

1. Create a repository on GitHub and push the code.
2. Sign up at [Render.com](https://render.com).
3. Create a **New Web Service** and connect your GitHub repository.
4. Use the following configuration:
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. Deploy. Render will provide a permanent `https://your-project.onrender.com` URL.

*Note on Production Data:* In a true production environment, the `sql.js` SQLite database and the encrypted file uploads in the `/data` folder need a persistent disk volume, otherwise they will be wiped every time the cloud server restarts. Alternatively, production scale requires migrating the DB to PostgreSQL/MySQL and the files to AWS S3.

---

## 🔒 Security Posture Summary

This system assumes that the physical environment is untrusted. By offloading the document storage to an encrypted server and utilizing the QR code purely as an authorization pointer, the system achieves a "Zero-Trust" physical interaction. Even if a bad actor steals the physical ID card and scans the QR code, they cannot access the documents without the owner's explicit digital approval and the corresponding OTP, rendering the physical card useless to thieves.
