/* ============================================
   CertForge — Certificate Management System
   Core Application Logic
   ============================================ */

// ─── State ───────────────────────────────────
const state = {
  certs: JSON.parse(localStorage.getItem('certforge_certs') || '[]'),
  currentCertID: null,
  batchCerts: [],
  verifiedCount: parseInt(localStorage.getItem('certforge_verified') || '0'),
};

// ─── Init ────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('gen-date').value = today;
  document.getElementById('batch-date').value = today;
  updateStats();
  renderRecentList();
  updateRecordsTable();
  updateLivePreview();
});

// ─── Navigation ──────────────────────────────
function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  if (page === 'records') updateRecordsTable();
}

// ─── Certificate ID Generator ─────────────────
function genCertID() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `CERT-${seg()}-${seg()}`;
}

// ─── Canvas Certificate Renderer ──────────────
function renderCert(canvas, data) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#1a1508');
  bgGrad.addColorStop(0.5, '#111311');
  bgGrad.addColorStop(1, '#0f1118');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer border
  ctx.strokeStyle = '#c9a84c';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Inner border
  ctx.strokeStyle = 'rgba(201,168,76,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Corner ornaments
  const corners = [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#c9a84c';
    ctx.font = '16px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('◆', cx, cy);
  });

  // Decorative horizontal lines
  const lineY1 = 90, lineY2 = H - 90;
  ctx.strokeStyle = 'rgba(201,168,76,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(40, lineY1); ctx.lineTo(W - 40, lineY1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, lineY2); ctx.lineTo(W - 40, lineY2); ctx.stroke();

  // Header seal
  ctx.fillStyle = '#c9a84c';
  ctx.font = '28px serif';
  ctx.textAlign = 'center';
  ctx.fillText('⬡', W / 2, 62);

  // Certificate type title
  const typeLabels = { completion: 'CERTIFICATE OF COMPLETION', merit: 'CERTIFICATE OF MERIT', honors: 'CERTIFICATE OF HONORS' };
  ctx.fillStyle = '#c9a84c';
  ctx.font = '700 11px "DM Mono", monospace';
  ctx.letterSpacing = '3px';
  ctx.fillText(typeLabels[data.type] || 'CERTIFICATE OF COMPLETION', W / 2, 105);

  // "This is to certify that"
  ctx.fillStyle = '#8a7a5a';
  ctx.font = 'italic 13px "Crimson Pro", Georgia, serif';
  ctx.fillText('This is to certify that', W / 2, 155);

  // Recipient name
  ctx.fillStyle = '#e8e4d9';
  ctx.font = '700 36px "Playfair Display", Georgia, serif';
  ctx.fillText(data.name || 'Recipient Name', W / 2, 205);

  // Decorative line under name
  const nameW = ctx.measureText(data.name || 'Recipient Name').width;
  ctx.strokeStyle = 'rgba(201,168,76,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - nameW / 2 - 20, 218);
  ctx.lineTo(W / 2 + nameW / 2 + 20, 218);
  ctx.stroke();

  // "has successfully completed"
  ctx.fillStyle = '#8a7a5a';
  ctx.font = 'italic 13px "Crimson Pro", Georgia, serif';
  ctx.fillText('has successfully completed the course', W / 2, 248);

  // Course name
  ctx.fillStyle = '#e8e4d9';
  ctx.font = '400 20px "Playfair Display", Georgia, serif';
  ctx.fillText(data.course || 'Software Construction', W / 2, 280);

  // Grade badge if present
  if (data.grade) {
    ctx.fillStyle = 'rgba(201,168,76,0.12)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 50, 294, 100, 26, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,76,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#c9a84c';
    ctx.font = '600 12px "DM Mono", monospace';
    ctx.fillText(`Grade: ${data.grade}`, W / 2, 312);
  }

  // Bottom section — Date and Instructor
  const bottomY = H - 65;
  ctx.strokeStyle = 'rgba(201,168,76,0.2)';
  ctx.lineWidth = 1;

  // Date
  ctx.fillStyle = '#7a7870';
  ctx.font = '10px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DATE OF ISSUE', 55, bottomY - 20);
  ctx.fillStyle = '#e8e4d9';
  ctx.font = '13px "Crimson Pro", Georgia, serif';
  ctx.fillText(formatDate(data.date), 55, bottomY);

  // Instructor
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7a7870';
  ctx.font = '10px "DM Mono", monospace';
  ctx.fillText('AUTHORIZED BY', W - 55, bottomY - 20);
  ctx.fillStyle = '#e8e4d9';
  ctx.font = '13px "Crimson Pro", Georgia, serif';
  ctx.fillText(data.instructor || '—', W - 55, bottomY);

  // Center: Certificate ID
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3a3730';
  ctx.font = '10px "DM Mono", monospace';
  ctx.fillText(data.certID || '', W / 2, bottomY);

  // Student ID small
  if (data.sid) {
    ctx.fillStyle = '#3a3730';
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText(`SID: ${data.sid}`, W / 2, bottomY + 14);
  }

  ctx.letterSpacing = '';
}

// ─── Live Preview ─────────────────────────────
function updateLivePreview() {
  const canvas = document.getElementById('cert-canvas');
  const data = getFormData();
  if (!state.currentCertID) data.certID = 'CERT-PREVIEW';
  renderCert(canvas, data);
}

function getFormData() {
  return {
    name:       document.getElementById('gen-name').value.trim() || 'Recipient Name',
    sid:        document.getElementById('gen-sid').value.trim(),
    type:       document.getElementById('gen-type').value,
    course:     document.getElementById('gen-course').value.trim(),
    date:       document.getElementById('gen-date').value,
    instructor: document.getElementById('gen-instructor').value.trim(),
    grade:      document.getElementById('gen-grade').value.trim(),
    certID:     state.currentCertID,
  };
}

// ─── Issue Certificate ─────────────────────────
function issueCertificate() {
  const name = document.getElementById('gen-name').value.trim();
  if (!name) { toast('Please enter a recipient name.', 'err'); return; }

  const certID = genCertID();
  state.currentCertID = certID;

  const data = { ...getFormData(), certID, issuedAt: new Date().toISOString() };
  state.certs.push(data);
  persistCerts();

  // Render final
  const canvas = document.getElementById('cert-canvas');
  renderCert(canvas, data);

  document.getElementById('cert-id-display').textContent = `Certificate ID: ${certID}`;
  updateStats();
  renderRecentList();
  toast(`Certificate issued: ${certID}`, 'ok');
}

// ─── Download Current Cert ────────────────────
function downloadCurrentCert() {
  const canvas = document.getElementById('cert-canvas');
  const name = document.getElementById('gen-name').value.trim() || 'certificate';
  const link = document.createElement('a');
  link.download = `${name.replace(/\s+/g, '_')}_certificate.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  toast('Certificate downloaded!', 'ok');
}

function copyID() {
  if (!state.currentCertID) { toast('No certificate yet.', 'err'); return; }
  navigator.clipboard.writeText(state.currentCertID);
  toast('Certificate ID copied!', 'ok');
}

// ─── Batch Generation ─────────────────────────
function loadSampleData() {
  document.getElementById('batch-csv').value =
    `Alexandra Chen, STU-001, A+\nMarcus Webb, STU-002, A\nPriya Sharma, STU-003, B+\nJames Okafor, STU-004, A-\nLuna Martinez, STU-005, A\nDaniel Park, STU-006, B\nSophia Nguyen, STU-007, A+\nEthan Rivera, STU-008, B+`;
  toast('Sample data loaded!', 'ok');
}

function clearBatch() {
  document.getElementById('batch-csv').value = '';
  document.getElementById('batch-results').innerHTML = '<div class="empty-state">Run a batch to see results here.</div>';
  document.getElementById('batch-dl-wrap').classList.add('hidden');
  document.getElementById('batch-progress').classList.add('hidden');
  state.batchCerts = [];
}

async function runBatch() {
  const csv = document.getElementById('batch-csv').value.trim();
  if (!csv) { toast('Please enter recipient data.', 'err'); return; }

  const rows = csv.split('\n').map(r => r.split(',').map(s => s.trim())).filter(r => r[0]);
  if (!rows.length) { toast('No valid rows found.', 'err'); return; }

  state.batchCerts = [];
  const progressWrap = document.getElementById('batch-progress');
  const progressBar = document.getElementById('progress-bar');
  const progressLabel = document.getElementById('progress-label');
  const resultsDiv = document.getElementById('batch-results');

  progressWrap.classList.remove('hidden');
  resultsDiv.innerHTML = '';
  document.getElementById('batch-dl-wrap').classList.add('hidden');

  const batchType = document.getElementById('batch-type').value;
  const batchCourse = document.getElementById('batch-course').value.trim();
  const batchDate = document.getElementById('batch-date').value;
  const batchInstructor = document.getElementById('batch-instructor').value.trim();

  const offCanvas = document.createElement('canvas');
  offCanvas.width = 700; offCanvas.height = 500;

  for (let i = 0; i < rows.length; i++) {
    await new Promise(r => setTimeout(r, 80)); // visual delay
    const [name, sid, grade] = rows[i];
    const certID = genCertID();
    const data = { name, sid: sid || '', grade: grade || '', type: batchType, course: batchCourse, date: batchDate, instructor: batchInstructor, certID, issuedAt: new Date().toISOString() };

    renderCert(offCanvas, data);
    const png = offCanvas.toDataURL('image/png');
    state.batchCerts.push({ ...data, png });
    state.certs.push(data);

    const pct = Math.round(((i + 1) / rows.length) * 100);
    progressBar.style.width = pct + '%';
    progressLabel.textContent = `Processing ${i + 1} of ${rows.length} — ${name}`;

    const item = document.createElement('div');
    item.className = 'batch-result-item result-ok';
    item.innerHTML = `
      <div>
        <div class="result-name">${name}</div>
        <div class="result-id">${certID}</div>
      </div>
      <span class="result-dl" onclick="downloadOneCert(${state.batchCerts.length - 1})">↓ Download</span>
    `;
    resultsDiv.appendChild(item);
  }

  persistCerts();
  updateStats();
  renderRecentList();
  progressLabel.textContent = `✓ Done — ${rows.length} certificates generated`;
  document.getElementById('batch-dl-wrap').classList.remove('hidden');
  toast(`${rows.length} certificates generated!`, 'ok');
}

function downloadOneCert(idx) {
  const cert = state.batchCerts[idx];
  if (!cert) return;
  const link = document.createElement('a');
  link.download = `${cert.name.replace(/\s+/g, '_')}_certificate.png`;
  link.href = cert.png;
  link.click();
}

async function downloadBatchZip() {
  if (!state.batchCerts.length) { toast('No batch certs to download.', 'err'); return; }
  toast('Preparing ZIP... this may take a moment.', 'ok');

  try {
    // Load JSZip from CDN
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
    const zip = new JSZip();
    const folder = zip.folder('certificates');

    // Add certificate images
    state.batchCerts.forEach(cert => {
      const base64Data = cert.png.split(',')[1];
      folder.file(`${cert.name.replace(/\s+/g, '_')}_${cert.certID}.png`, base64Data, { base64: true });
    });

    // Add CSV manifest
    const csvContent = generateCSVReport(state.batchCerts);
    folder.file('certificate_manifest.csv', csvContent);

    // Add README
    const readme = generateReadme(state.batchCerts);
    folder.file('README.txt', readme);

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `certificates_batch_${new Date().toISOString().slice(0,10)}.zip`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    toast('ZIP downloaded!', 'ok');
  } catch (e) {
    toast('Error creating ZIP: ' + e.message, 'err');
    console.error(e);
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function generateCSVReport(certs) {
  const header = 'Certificate ID,Recipient Name,Student ID,Type,Course,Grade,Issue Date,Instructor';
  const rows = certs.map(c =>
    `${c.certID},"${c.name}",${c.sid},${c.type},"${c.course}",${c.grade || ''},${c.date},"${c.instructor}"`
  );
  return [header, ...rows].join('\n');
}

function generateReadme(certs) {
  return `CertForge — Certificate Batch Report
====================================
Generated: ${new Date().toLocaleString()}
Total Certificates: ${certs.length}
Course: ${certs[0]?.course || 'N/A'}
System: Digital Certificate Management System
         Software Construction Course — Spring 2026

CONTENTS
--------
certificates/ — PNG certificate images (one per recipient)
certificate_manifest.csv — Full record of all issued certificates
README.txt — This file

VERIFICATION
------------
Each certificate contains a unique Cert ID.
Use the CertForge verification tool to authenticate any certificate.

Certificate IDs in this batch:
${certs.map(c => `  ${c.certID} — ${c.name}`).join('\n')}
`;
}

function downloadBatchCSV() {
  if (!state.batchCerts.length) { toast('No batch data.', 'err'); return; }
  const csv = generateCSVReport(state.batchCerts);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `cert_report_${new Date().toISOString().slice(0,10)}.csv`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
  toast('CSV exported!', 'ok');
}

// ─── Verify ───────────────────────────────────
function verifyCert() {
  const id = document.getElementById('verify-input').value.trim().toUpperCase();
  const resultDiv = document.getElementById('verify-result');
  if (!id) { toast('Enter a Certificate ID.', 'err'); return; }

  const cert = state.certs.find(c => c.certID === id);
  resultDiv.classList.remove('hidden', 'verify-ok', 'verify-fail');

  if (cert) {
    resultDiv.classList.add('verify-ok');
    resultDiv.innerHTML = `
      <strong>✓ Certificate Verified</strong>
      <div class="verify-detail">
        Recipient: <span>${cert.name}</span>
        Student ID: <span>${cert.sid || '—'}</span>
        Type: <span>${cert.type.charAt(0).toUpperCase() + cert.type.slice(1)}</span>
        Course: <span>${cert.course}</span>
        Grade: <span>${cert.grade || '—'}</span>
        Issued: <span>${formatDate(cert.date)}</span>
        Instructor: <span>${cert.instructor || '—'}</span>
      </div>
    `;
    state.verifiedCount++;
    localStorage.setItem('certforge_verified', state.verifiedCount);
    updateStats();
  } else {
    resultDiv.classList.add('verify-fail');
    resultDiv.innerHTML = `<strong>✗ Certificate Not Found</strong><div class="verify-detail">No record matches ID <span>${id}</span>. Check the ID and try again.</div>`;
  }
}

// ─── Records ──────────────────────────────────
function updateRecordsTable() {
  renderRecordsTable(state.certs);
}

function filterRecords(query) {
  const q = query.toLowerCase();
  const filtered = state.certs.filter(c =>
    c.name.toLowerCase().includes(q) ||
    (c.certID || '').toLowerCase().includes(q) ||
    (c.sid || '').toLowerCase().includes(q) ||
    (c.course || '').toLowerCase().includes(q)
  );
  renderRecordsTable(filtered);
}

function renderRecordsTable(certs) {
  const tbody = document.getElementById('records-body');
  if (!certs.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No records yet.</td></tr>';
    return;
  }
  tbody.innerHTML = [...certs].reverse().map((c, i) => `
    <tr>
      <td>${c.certID}</td>
      <td>${c.name}</td>
      <td>${c.sid || '—'}</td>
      <td><span class="type-badge type-${c.type}">${c.type}</span></td>
      <td>${c.course}</td>
      <td>${formatDate(c.date)}</td>
      <td>${c.grade || '—'}</td>
      <td>
        <button class="tbl-btn" onclick="redownloadCert('${c.certID}')">↓ PNG</button>
        <button class="tbl-btn" onclick="fillVerify('${c.certID}')">Verify</button>
      </td>
    </tr>
  `).join('');
}

function redownloadCert(certID) {
  const cert = state.certs.find(c => c.certID === certID);
  if (!cert) return;
  const offCanvas = document.createElement('canvas');
  offCanvas.width = 700; offCanvas.height = 500;
  renderCert(offCanvas, cert);
  const link = document.createElement('a');
  link.download = `${cert.name.replace(/\s+/g, '_')}_${certID}.png`;
  link.href = offCanvas.toDataURL('image/png');
  link.click();
}

function fillVerify(certID) {
  navigate('verify');
  document.getElementById('verify-input').value = certID;
  document.getElementById('verify-result').classList.add('hidden');
}

function exportAllCSV() {
  if (!state.certs.length) { toast('No records to export.', 'err'); return; }
  const csv = generateCSVReport(state.certs);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `all_certificates_${new Date().toISOString().slice(0,10)}.csv`;
  link.href = url; link.click();
  URL.revokeObjectURL(url);
  toast('All records exported!', 'ok');
}

// ─── Dashboard helpers ────────────────────────
function updateStats() {
  document.getElementById('stat-total').textContent = state.certs.length;
  document.getElementById('stat-batch').textContent = state.batchCerts.length;
  document.getElementById('stat-verified').textContent = state.verifiedCount;
}

function renderRecentList() {
  const container = document.getElementById('recent-list');
  const recent = [...state.certs].reverse().slice(0, 5);
  if (!recent.length) {
    container.innerHTML = '<div class="empty-state">No certificates issued yet. <span onclick="navigate(\'generate\')" class="link">Create one →</span></div>';
    return;
  }
  container.innerHTML = recent.map(c => `
    <div class="recent-item">
      <div>
        <div class="recent-name">${c.name}</div>
        <div class="recent-meta">${c.certID} · ${formatDate(c.date)}</div>
      </div>
      <span class="recent-badge">${c.type}</span>
    </div>
  `).join('');
}

// ─── Persistence ──────────────────────────────
function persistCerts() {
  localStorage.setItem('certforge_certs', JSON.stringify(state.certs));
}

// ─── Utils ────────────────────────────────────
function formatDate(d) {
  if (!d) return '—';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch { return d; }
}

function toast(msg, type = 'ok') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show toast-${type}`;
  setTimeout(() => { el.className = 'toast hidden'; }, 3000);
}