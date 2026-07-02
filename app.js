// Theme Toggle
const themeBtn = document.getElementById('theme-toggle-btn');
themeBtn.addEventListener('click', () => {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
});

// UI Elements
const fileUpload = document.getElementById('file-upload');
const textInput = document.getElementById('text-input');
const charCount = document.getElementById('char-count');
const compressBtn = document.getElementById('btn-compress');
const decompressBtn = document.getElementById('btn-decompress');
const copyBitsBtn = document.getElementById('btn-copy');
const dlCompBtn = document.getElementById('btn-dl-comp');
const dlDecompBtn = document.getElementById('btn-dl-decomp');

const statTime = document.getElementById('stat-time');
const metricOriginal = document.getElementById('metric-original');
const metricCompressed = document.getElementById('metric-compressed');
const metricRatio = document.getElementById('metric-ratio');

const codesTableBody = document.querySelector('#codes-table tbody');
const bitstreamViewer = document.getElementById('bitstream-viewer');
const toast = document.getElementById('toast');

const btnLower = document.getElementById('btn-lower');
const btnUpper = document.getElementById('btn-upper');
const btnNoSpace = document.getElementById('btn-nospace');
const btnClear = document.getElementById('btn-clear');

const historyTableBody = document.querySelector('#history-table tbody');
const historyPlaceholder = document.getElementById('history-placeholder');
const diffOrig = document.getElementById('diff-orig');
const diffDecomp = document.getElementById('diff-decomp');
const diffStatus = document.getElementById('diff-status');

// State
let lastBitstream = "";
let lastCodes = {};
let originalTextCache = "";
let decompTextCache = "";

const engine = new HuffmanCompressor();

// File Upload
if(fileUpload) {
    fileUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            textInput.value = e.target.result;
            textInput.dispatchEvent(new Event('input'));
            showToast('File loaded successfully!');
        };
        reader.readAsText(file);
    });
}

// Download Helper
function downloadFile(filename, content, type="text/plain") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Pre-processing
textInput.addEventListener('input', () => {
    charCount.textContent = `${textInput.value.length} chars`;
});

btnLower.addEventListener('click', () => { textInput.value = textInput.value.toLowerCase(); textInput.dispatchEvent(new Event('input')); });
btnUpper.addEventListener('click', () => { textInput.value = textInput.value.toUpperCase(); textInput.dispatchEvent(new Event('input')); });
btnNoSpace.addEventListener('click', () => { textInput.value = textInput.value.replace(/\s+/g, ''); textInput.dispatchEvent(new Event('input')); });
btnClear.addEventListener('click', () => { 
    textInput.value = ''; 
    textInput.dispatchEvent(new Event('input'));
    diffOrig.value = '';
    diffDecomp.value = '';
    diffStatus.textContent = '';
    if(fileUpload) fileUpload.value = '';
});

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function addHistoryEntry(origSize, compSize, ratio) {
    if (historyPlaceholder) historyPlaceholder.style.display = 'none';
    const row = historyTableBody.insertRow(0);
    const time = new Date().toLocaleTimeString();
    row.innerHTML = `<td>${time}</td><td>${origSize}</td><td>${compSize}</td><td>${ratio}</td>`;
}

// Compression
compressBtn.addEventListener('click', () => {
    const text = textInput.value;
    if (!text) {
        showToast("Please enter text to compress");
        return;
    }

    const t0 = performance.now();
    const result = engine.compress(text);
    const t1 = performance.now();

    lastBitstream = result.bitstream;
    lastCodes = result.codes;
    originalTextCache = text;

    statTime.textContent = `${(t1 - t0).toFixed(2)} ms (comp)`;
    metricOriginal.textContent = `${result.originalSize} bits`;
    metricCompressed.textContent = `${result.compressedSize} bits`;
    metricRatio.textContent = result.ratio;

    // Render Codes
    codesTableBody.innerHTML = '';
    for (let char in result.codes) {
        const tr = document.createElement('tr');
        let displayChar = char;
        if (char === ' ') displayChar = 'SPACE';
        if (char === '\n') displayChar = 'NEWLINE';
        tr.innerHTML = `<td>'${displayChar}'</td><td>-</td><td><code>${result.codes[char]}</code></td>`;
        codesTableBody.appendChild(tr);
    }

    bitstreamViewer.textContent = result.bitstream;
    
    decompressBtn.removeAttribute('disabled');
    copyBitsBtn.removeAttribute('disabled');
    if(dlCompBtn) dlCompBtn.removeAttribute('disabled');
    
    addHistoryEntry(result.originalSize, result.compressedSize, result.ratio);
    
    diffOrig.value = '';
    diffDecomp.value = '';
    diffStatus.textContent = '';
    
    showToast('Compression completed successfully!');
});

// Decompression
decompressBtn.addEventListener('click', () => {
    if (!lastBitstream) return;

    const t0 = performance.now();
    const decompressedText = engine.decompress(lastBitstream, lastCodes);
    const t1 = performance.now();
    
    decompTextCache = decompressedText;

    statTime.textContent = `${(t1 - t0).toFixed(2)} ms (decomp)`;

    diffOrig.value = originalTextCache;
    diffDecomp.value = decompressedText;

    if (originalTextCache === decompressedText) {
        diffStatus.textContent = 'MATCH: 100% Lossless';
        diffStatus.style.color = 'var(--success-color)';
    } else {
        diffStatus.textContent = 'MISMATCH: Error in algorithm';
        diffStatus.style.color = 'var(--danger-color)';
    }
    
    if(dlDecompBtn) dlDecompBtn.removeAttribute('disabled');
    
    showToast('Decompression verified successfully!');
});

// Downloads and Copy
copyBitsBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(lastBitstream).then(() => {
        showToast('Bitstream copied to clipboard!');
    });
});

if(dlCompBtn) dlCompBtn.addEventListener('click', () => {
    downloadFile('compressed_bitstream.txt', lastBitstream);
});

if(dlDecompBtn) dlDecompBtn.addEventListener('click', () => {
    downloadFile('decompressed_output.txt', decompTextCache);
});
