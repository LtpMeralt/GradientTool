/* =========================================================
 * Reactive Background Squares (Scale & Opacity across bottom)
 * ========================================================= */
const bgController = (() => {
    const canvas = document.getElementById('bgSquaresCanvas');
    const ctx = canvas.getContext('2d');
    const toggleBtn = document.getElementById('toggleBgAnimBtn');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let reactEnabled = !reducedMotion;
    let width = 0;
    let height = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    let squares = [];

    // Generate staggered squares spanning full width along the bottom
    function buildSquareLayout(w, h) {
        const scaleFactor = w < 640 ? 0.65 : 1;
        const cols = Math.max(8, Math.floor(w / 105));
        const list = [];

        for (let i = 0; i < cols; i++) {
            const xBase = ((i + 0.5) / cols) * w;
            // Deterministic pseudo-random offsets per column so layout feels organic
            const hash1 = Math.sin(i * 12.9898) * 43758.5453;
            const r1 = hash1 - Math.floor(hash1);
            const hash2 = Math.sin(i * 78.233) * 43758.5453;
            const r2 = hash2 - Math.floor(hash2);

            // Bottom row (larger squares)
            const bottomSize = Math.round((28 + r1 * 48) * scaleFactor);
            list.push({
                x: xBase + (r1 - 0.5) * 28,
                y: h * (0.86 + r2 * 0.08),
                baseSize: bottomSize,
                baseAlpha: 0.24 + r1 * 0.16,
                currentScale: 1,
                currentAlpha: 0.24 + r1 * 0.16,
                pulseBoost: 0,
                delayTimer: 0,
                pendingBoost: 0,
                colIndex: i
            });

            // Mid-bottom row (medium squares)
            if (i % 2 === 0 || r2 > 0.35) {
                const midSize = Math.round((16 + r2 * 24) * scaleFactor);
                list.push({
                    x: xBase + (r2 - 0.5) * 42,
                    y: h * (0.71 + r1 * 0.09),
                    baseSize: midSize,
                    baseAlpha: 0.16 + r2 * 0.14,
                    currentScale: 1,
                    currentAlpha: 0.16 + r2 * 0.14,
                    pulseBoost: 0,
                    delayTimer: 0,
                    pendingBoost: 0,
                    colIndex: i
                });
            }

            // Upper-bottom row (small accents)
            if (i % 3 === 1 || r1 > 0.65) {
                const topSize = Math.round((10 + r1 * 12) * scaleFactor);
                list.push({
                    x: xBase + (r1 - 0.5) * 50,
                    y: h * (0.56 + r2 * 0.10),
                    baseSize: topSize,
                    baseAlpha: 0.10 + r1 * 0.12,
                    currentScale: 1,
                    currentAlpha: 0.10 + r1 * 0.12,
                    pulseBoost: 0,
                    delayTimer: 0,
                    pendingBoost: 0,
                    colIndex: i
                });
            }
        }

        return list;
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        squares = buildSquareLayout(width, height);
    }

    function triggerPulse(originX = null, originY = null) {
        if (!reactEnabled) return;
        for (const sq of squares) {
            let distFactor = sq.colIndex * 1.4;
            if (originX !== null && originY !== null) {
                const d = Math.hypot(sq.x - originX, sq.y - originY);
                distFactor = Math.min(18, d / 50);
            }
            sq.delayTimer = distFactor;
            sq.pendingBoost = 0.35;
        }
    }

    function loop() {
        ctx.clearRect(0, 0, width, height);

        const influenceRadius = Math.max(210, Math.min(340, width * 0.22));

        for (const sq of squares) {
            let boost = 0;

            if (reactEnabled) {
                // Mouse proximity boost
                if (mouse.active) {
                    const dist = Math.hypot(mouse.x - sq.x, mouse.y - sq.y);
                    if (dist < influenceRadius) {
                        const t = 1 - dist / influenceRadius;
                        const eased = t * t * (3 - 2 * t);
                        boost += eased * 0.65;
                    }
                }

                // Change-triggered wave
                if (sq.delayTimer > 0) {
                    sq.delayTimer -= 1;
                    if (sq.delayTimer <= 0 && sq.pendingBoost) {
                        sq.pulseBoost = Math.max(sq.pulseBoost, sq.pendingBoost);
                        sq.pendingBoost = 0;
                    }
                }

                if (sq.pulseBoost > 0.001) {
                    boost += sq.pulseBoost;
                    sq.pulseBoost *= 0.88;
                } else {
                    sq.pulseBoost = 0;
                }
            }

            const targetScale = 1 + boost;
            const targetAlpha = Math.min(0.88, sq.baseAlpha + boost * 0.65);

            sq.currentScale += (targetScale - sq.currentScale) * 0.16;
            sq.currentAlpha += (targetAlpha - sq.currentAlpha) * 0.16;

            const drawSize = sq.baseSize * sq.currentScale;
            const x = sq.x - drawSize / 2;
            const y = sq.y - drawSize / 2;

            ctx.fillStyle = `rgba(0, 0, 0, ${sq.currentAlpha.toFixed(3)})`;
            ctx.fillRect(x, y, drawSize, drawSize);
        }

        requestAnimationFrame(loop);
    }

    function syncButton() {
        toggleBtn.textContent = reactEnabled ? 'BG React: On' : 'BG React: Off';
    }

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
        mouse.active = false;
    });

    window.addEventListener('touchmove', (e) => {
        if (e.touches[0]) {
            mouse.x = e.touches[0].clientX;
            mouse.y = e.touches[0].clientY;
            mouse.active = true;
        }
    }, { passive: true });

    window.addEventListener('touchend', () => {
        mouse.active = false;
    });

    toggleBtn.addEventListener('click', () => {
        reactEnabled = !reactEnabled;
        syncButton();
    });

    window.addEventListener('resize', resize);

    resize();
    syncButton();
    requestAnimationFrame(loop);

    return { triggerPulse };
})();

/* =========================================================
 * Gradient Tool State & Logic
 * ========================================================= */
const STORAGE_KEY = 'ltpmer_gradient_tool_v1';

const defaultState = () => ({
    type: 'linear',
    repeating: false,
    angle: 90,
    width: 1920,
    height: 1080,
    stops: [
        { id: 1, color: '#ff0055', alpha: 1, pos: 0 },
        { id: 2, color: '#0055ff', alpha: 0.5, pos: 50 },
        { id: 3, color: '#00ff88', alpha: 1, pos: 100 }
    ],
    nextId: 4
});

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.stops) || parsed.stops.length < 2) return defaultState();
        return { ...defaultState(), ...parsed };
    } catch {
        return defaultState();
    }
}

let state = loadState();

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
}

const els = {
    preview: document.getElementById('gradientPreview'),
    cssOutput: document.getElementById('cssOutput'),
    copyCssBtn: document.getElementById('copyCssBtn'),
    resetBtn: document.getElementById('resetBtn'),
    statusMsg: document.getElementById('statusMsg'),
    typeSelect: document.getElementById('gradientType'),
    repeatingCheck: document.getElementById('repeatingCheck'),
    angleControl: document.getElementById('angleControl'),
    angleSlider: document.getElementById('angleSlider'),
    angleNumber: document.getElementById('angleNumber'),
    stopsContainer: document.getElementById('stopsContainer'),
    stopTrack: document.getElementById('stopTrack'),
    addStopBtn: document.getElementById('addStopBtn'),
    sortStopsBtn: document.getElementById('sortStopsBtn'),
    imgWidth: document.getElementById('imgWidth'),
    imgHeight: document.getElementById('imgHeight'),
    downloadPngBtn: document.getElementById('downloadPngBtn'),
    canvas: document.getElementById('exportCanvas')
};

function hexToRgb(hex) {
    return {
        r: parseInt(hex.slice(1, 3), 16),
        g: parseInt(hex.slice(3, 5), 16),
        b: parseInt(hex.slice(5, 7), 16)
    };
}

function rgbToHex(r, g, b) {
    const toHex = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sampleColorAt(pos) {
    const sorted = [...state.stops].sort((a, b) => a.pos - b.pos);
    if (pos <= sorted[0].pos) return { color: sorted[0].color, alpha: sorted[0].alpha };
    const last = sorted[sorted.length - 1];
    if (pos >= last.pos) return { color: last.color, alpha: last.alpha };

    for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (pos >= a.pos && pos <= b.pos) {
            const span = b.pos - a.pos;
            const t = span === 0 ? 0 : (pos - a.pos) / span;
            const c1 = hexToRgb(a.color);
            const c2 = hexToRgb(b.color);
            return {
                color: rgbToHex(
                    c1.r + (c2.r - c1.r) * t,
                    c1.g + (c2.g - c1.g) * t,
                    c1.b + (c2.b - c1.b) * t
                ),
                alpha: Number((a.alpha + (b.alpha - a.alpha) * t).toFixed(2))
            };
        }
    }
    return { color: '#ffffff', alpha: 1 };
}

let statusTimer = null;
function showStatus(text) {
    els.statusMsg.textContent = text;
    els.statusMsg.classList.remove('hidden');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
        els.statusMsg.classList.add('hidden');
    }, 1500);
}

function buildCssString() {
    const sortedStops = [...state.stops].sort((a, b) => a.pos - b.pos);
    const stopsStr = sortedStops
        .map(s => `${hexToRgba(s.color, s.alpha)} ${s.pos}%`)
        .join(', ');

    const prefix = state.repeating ? 'repeating-' : '';

    if (state.type === 'linear') {
        return `${prefix}linear-gradient(${state.angle}deg, ${stopsStr})`;
    } else if (state.type === 'radial') {
        return `${prefix}radial-gradient(circle, ${stopsStr})`;
    } else {
        return `${prefix}conic-gradient(from ${state.angle}deg, ${stopsStr})`;
    }
}

function syncControlsFromState() {
    els.typeSelect.value = state.type;
    els.repeatingCheck.checked = state.repeating;
    els.angleControl.style.display = state.type === 'radial' ? 'none' : 'flex';
    els.angleSlider.value = state.angle;
    els.angleNumber.value = state.angle;
    els.imgWidth.value = state.width;
    els.imgHeight.value = state.height;
}

let lastPulseTime = 0;
function notifyChange(sourceEl = null) {
    const now = performance.now();
    if (now - lastPulseTime < 90) return;
    lastPulseTime = now;

    if (sourceEl && sourceEl.getBoundingClientRect) {
        const rect = sourceEl.getBoundingClientRect();
        bgController.triggerPulse(rect.left + rect.width / 2, rect.top + rect.height / 2);
    } else {
        bgController.triggerPulse();
    }
}

function updateOutput(sourceEl = null, silent = false) {
    const gradCss = buildCssString();
    els.preview.style.background = gradCss;
    els.cssOutput.value = `background: ${gradCss};`;

    const sortedStops = [...state.stops].sort((a, b) => a.pos - b.pos);
    const trackStr = sortedStops.map(s => `${hexToRgba(s.color, s.alpha)} ${s.pos}%`).join(', ');
    els.stopTrack.style.background = `linear-gradient(90deg, ${trackStr})`;
    
    renderTrackMarkers();
    saveState();

    if (!silent) {
        notifyChange(sourceEl);
    }
}

function renderTrackMarkers() {
    els.stopTrack.innerHTML = '';
    state.stops.forEach(stop => {
        const marker = document.createElement('div');
        marker.className = 'absolute top-0 bottom-0 w-2 -ml-1 border border-black bg-white cursor-ew-resize';
        marker.style.left = `${stop.pos}%`;
        marker.title = `${stop.pos}%`;

        const onMove = (clientX) => {
            const rect = els.stopTrack.getBoundingClientRect();
            let pct = Math.round(((clientX - rect.left) / rect.width) * 100);
            pct = Math.max(0, Math.min(100, pct));
            stop.pos = pct;
            
            const row = document.querySelector(`[data-stop-id="${stop.id}"]`);
            if (row) {
                row.querySelector('.pos-slider').value = pct;
                row.querySelector('.pos-num').value = pct;
            }
            updateOutput(els.stopTrack);
        };

        marker.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const mouseMoveHandler = (ev) => onMove(ev.clientX);
            const mouseUpHandler = () => {
                window.removeEventListener('mousemove', mouseMoveHandler);
                window.removeEventListener('mouseup', mouseUpHandler);
            };
            window.addEventListener('mousemove', mouseMoveHandler);
            window.addEventListener('mouseup', mouseUpHandler);
        });

        marker.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            const touchMoveHandler = (ev) => onMove(ev.touches[0].clientX);
            const touchEndHandler = () => {
                window.removeEventListener('touchmove', touchMoveHandler);
                window.removeEventListener('touchend', touchEndHandler);
            };
            window.addEventListener('touchmove', touchMoveHandler);
            window.addEventListener('touchend', touchEndHandler);
        }, { passive: true });

        els.stopTrack.appendChild(marker);
    });
}

els.stopTrack.addEventListener('mousedown', (e) => {
    if (e.target !== els.stopTrack) return;
    const rect = els.stopTrack.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const sampled = sampleColorAt(pct);

    state.stops.push({
        id: state.nextId++,
        color: sampled.color,
        alpha: sampled.alpha,
        pos: pct
    });
    renderStopsList();
    updateOutput(els.stopTrack);
});

function renderStopsList() {
    els.stopsContainer.innerHTML = '';

    state.stops.forEach((stop, index) => {
        const row = document.createElement('div');
        row.className = 'border border-black p-2 flex flex-col gap-1.5 bg-neutral-50';
        row.dataset.stopId = stop.id;

        row.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="text-xs font-bold">#${index + 1}</span>
                    <input type="color" value="${stop.color}" class="color-picker w-7 h-6 border border-black p-0 cursor-pointer">
                    <input type="text" value="${stop.color}" maxlength="7" class="hex-input border border-black bg-white px-1 py-0.5 w-20 text-xs uppercase">
                </div>
                <button class="remove-btn border border-black bg-white px-1.5 py-0.5 text-xs hover:bg-black hover:text-white ${state.stops.length <= 2 ? 'opacity-30 cursor-not-allowed' : ''}" ${state.stops.length <= 2 ? 'disabled' : ''}>X</button>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs">
                <div class="flex flex-col">
                    <div class="flex justify-between">
                        <span>Position %</span>
                        <input type="number" min="0" max="100" value="${stop.pos}" class="pos-num border border-black bg-white px-1 w-12 text-right">
                    </div>
                    <input type="range" min="0" max="100" value="${stop.pos}" class="pos-slider w-full accent-black mt-1">
                </div>
                <div class="flex flex-col">
                    <div class="flex justify-between">
                        <span>Alpha (0-1)</span>
                        <input type="number" min="0" max="1" step="0.01" value="${stop.alpha}" class="alpha-num border border-black bg-white px-1 w-14 text-right">
                    </div>
                    <input type="range" min="0" max="1" step="0.01" value="${stop.alpha}" class="alpha-slider w-full accent-black mt-1">
                </div>
            </div>
        `;

        const colorPicker = row.querySelector('.color-picker');
        const hexInput = row.querySelector('.hex-input');
        const posSlider = row.querySelector('.pos-slider');
        const posNum = row.querySelector('.pos-num');
        const alphaSlider = row.querySelector('.alpha-slider');
        const alphaNum = row.querySelector('.alpha-num');
        const removeBtn = row.querySelector('.remove-btn');

        colorPicker.addEventListener('input', (e) => {
            stop.color = e.target.value;
            hexInput.value = stop.color;
            updateOutput(row);
        });

        hexInput.addEventListener('change', (e) => {
            let val = e.target.value.trim();
            if (!val.startsWith('#')) val = '#' + val;
            if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                stop.color = val.toLowerCase();
                colorPicker.value = stop.color;
                e.target.value = stop.color;
                updateOutput(row);
            } else {
                e.target.value = stop.color;
            }
        });

        const updatePos = (val) => {
            val = Math.max(0, Math.min(100, Number(val) || 0));
            stop.pos = val;
            posSlider.value = val;
            posNum.value = val;
            updateOutput(row);
        };
        posSlider.addEventListener('input', (e) => updatePos(e.target.value));
        posNum.addEventListener('input', (e) => updatePos(e.target.value));

        const updateAlpha = (val) => {
            val = Math.max(0, Math.min(1, parseFloat(val) || 0));
            stop.alpha = val;
            alphaSlider.value = val;
            alphaNum.value = val;
            updateOutput(row);
        };
        alphaSlider.addEventListener('input', (e) => updateAlpha(e.target.value));
        alphaNum.addEventListener('input', (e) => updateAlpha(e.target.value));

        removeBtn.addEventListener('click', () => {
            if (state.stops.length > 2) {
                state.stops = state.stops.filter(s => s.id !== stop.id);
                renderStopsList();
                updateOutput(els.stopsContainer);
            }
        });

        els.stopsContainer.appendChild(row);
    });
}

els.typeSelect.addEventListener('change', (e) => {
    state.type = e.target.value;
    els.angleControl.style.display = state.type === 'radial' ? 'none' : 'flex';
    updateOutput(els.typeSelect);
});

els.repeatingCheck.addEventListener('change', (e) => {
    state.repeating = e.target.checked;
    updateOutput(els.repeatingCheck);
});

const updateAngle = (val) => {
    val = Math.max(0, Math.min(360, Number(val) || 0));
    state.angle = val;
    els.angleSlider.value = val;
    els.angleNumber.value = val;
    updateOutput(els.angleControl);
};
els.angleSlider.addEventListener('input', (e) => updateAngle(e.target.value));
els.angleNumber.addEventListener('input', (e) => updateAngle(e.target.value));

els.addStopBtn.addEventListener('click', () => {
    const newPos = 50;
    const sampled = sampleColorAt(newPos);
    state.stops.push({
        id: state.nextId++,
        color: sampled.color,
        alpha: sampled.alpha,
        pos: newPos
    });
    renderStopsList();
    updateOutput(els.addStopBtn);
});

els.sortStopsBtn.addEventListener('click', () => {
    state.stops.sort((a, b) => a.pos - b.pos);
    renderStopsList();
    updateOutput(els.sortStopsBtn);
});

els.resetBtn.addEventListener('click', () => {
    state = defaultState();
    syncControlsFromState();
    renderStopsList();
    updateOutput(els.resetBtn);
    showStatus('Reset');
});

els.imgWidth.addEventListener('change', (e) => {
    state.width = Math.max(1, Math.min(8000, parseInt(e.target.value) || 1920));
    e.target.value = state.width;
    saveState();
    notifyChange(els.imgWidth);
});

els.imgHeight.addEventListener('change', (e) => {
    state.height = Math.max(1, Math.min(8000, parseInt(e.target.value) || 1080));
    e.target.value = state.height;
    saveState();
    notifyChange(els.imgHeight);
});

document.querySelectorAll('.res-preset').forEach(btn => {
    btn.addEventListener('click', () => {
        const [w, h] = btn.dataset.res.split('x').map(Number);
        state.width = w;
        state.height = h;
        els.imgWidth.value = w;
        els.imgHeight.value = h;
        saveState();
        notifyChange(btn);
    });
});

els.copyCssBtn.addEventListener('click', async () => {
    const text = els.cssOutput.value;
    notifyChange(els.copyCssBtn);
    try {
        await navigator.clipboard.writeText(text);
        showStatus('CSS Copied!');
    } catch {
        els.cssOutput.select();
        els.cssOutput.setSelectionRange(0, 99999);
        try {
            document.execCommand('copy');
            showStatus('CSS Copied!');
        } catch {
            showStatus('Copy Failed');
        }
    }
});

els.downloadPngBtn.addEventListener('click', () => {
    const w = state.width;
    const h = state.height;
    notifyChange(els.downloadPngBtn);
    
    const canvas = els.canvas;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const sortedStops = [...state.stops].sort((a, b) => a.pos - b.pos);
    let grad;

    if (state.type === 'linear') {
        const angleRad = (state.angle - 90) * (Math.PI / 180);
        const cx = w / 2;
        const cy = h / 2;
        const halfLen = (Math.abs(w * Math.cos(angleRad)) + Math.abs(h * Math.sin(angleRad))) / 2;
        
        const x0 = cx - Math.cos(angleRad) * halfLen;
        const y0 = cy - Math.sin(angleRad) * halfLen;
        const x1 = cx + Math.cos(angleRad) * halfLen;
        const y1 = cy + Math.sin(angleRad) * halfLen;

        grad = ctx.createLinearGradient(x0, y0, x1, y1);
        applyStopsToCanvasGradient(grad, sortedStops);
    } else if (state.type === 'radial') {
        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.sqrt(cx * cx + cy * cy);
        grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        applyStopsToCanvasGradient(grad, sortedStops);
    } else if (state.type === 'conic') {
        const cx = w / 2;
        const cy = h / 2;
        const startRad = (state.angle - 90) * (Math.PI / 180);
        grad = ctx.createConicGradient(startRad, cx, cy);
        applyStopsToCanvasGradient(grad, sortedStops);
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const link = document.createElement('a');
    link.download = `gradient-${w}x${h}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showStatus('PNG Downloaded');
});

function applyStopsToCanvasGradient(grad, sortedStops) {
    if (!state.repeating) {
        sortedStops.forEach(s => {
            grad.addColorStop(s.pos / 100, hexToRgba(s.color, s.alpha));
        });
        return;
    }

    const firstPos = sortedStops[0].pos;
    const lastPos = sortedStops[sortedStops.length - 1].pos;
    const span = lastPos - firstPos;

    if (span <= 0.1) {
        grad.addColorStop(0, hexToRgba(sortedStops[0].color, sortedStops[0].alpha));
        return;
    }

    const maxCycles = 500;
    let offset = firstPos - Math.ceil(firstPos / span) * span;
    let cycles = 0;

    while (offset <= 100 && cycles < maxCycles) {
        sortedStops.forEach(s => {
            const actualPos = (offset + (s.pos - firstPos)) / 100;
            if (actualPos >= 0 && actualPos <= 1) {
                grad.addColorStop(actualPos, hexToRgba(s.color, s.alpha));
            }
        });
        offset += span;
        cycles++;
    }
}

syncControlsFromState();
renderStopsList();
updateOutput(null, true);
