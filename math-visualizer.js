class MathVisualizer {
  constructor() {
    this.edCanvas = document.getElementById('epsilon-delta-canvas');
    this.edCtx = this.edCanvas.getContext('2d');
    this.chartCanvas = document.getElementById('error-chart-canvas');
    this.chartCtx = this.chartCanvas.getContext('2d');

    this.edMode = 'regular';
    this.mouseX = 0;
    this.mouseY = 0;
    this.isHoveringEd = false;

    this.initProofSteps();
    this.initMathControls();
    this.initEdVisualizer();

    this.drawEdVisualizer();
    this.drawErrorChart();
  }

  initMathControls() {
    this.regularBtn = document.getElementById('ed-regular-btn');
    this.uniformBtn = document.getElementById('ed-uniform-btn');

    this.regularBtn.addEventListener('click', () => {
      this.edMode = 'regular';
      this.regularBtn.classList.add('active');
      this.uniformBtn.classList.remove('active');
      this.drawEdVisualizer();
    });

    this.uniformBtn.addEventListener('click', () => {
      this.edMode = 'uniform';
      this.uniformBtn.classList.add('active');
      this.regularBtn.classList.remove('active');
      this.drawEdVisualizer();
    });

    this.calcSpeed = document.getElementById('calc-speed');
    this.calcRadius = document.getElementById('calc-radius');
    this.calcResult = document.getElementById('calc-result');

    const updateCalc = () => {
      const v = parseFloat(this.calcSpeed.value) || 1;
      const R = parseFloat(this.calcRadius.value) || 1;
      const dtMin = (2 * R) / v;
      this.calcResult.textContent = dtMin.toFixed(4) + ' s';

      if (window.simulationEngine) {
        window.simulationEngine.bulletSpeed = v;
        window.simulationEngine.combinedRadius = R;
        window.simulationEngine.speedSlider.value = Math.min(5000, Math.max(200, v));
        window.simulationEngine.speedValue.textContent = Math.round(v);
        window.simulationEngine.updateMathParameters();
      }
      this.drawErrorChart();
    };

    this.calcSpeed.addEventListener('input', updateCalc);
    this.calcRadius.addEventListener('input', updateCalc);
  }

  updateCalculator(v, R) {
    if (this.calcSpeed && this.calcRadius) {
      this.calcSpeed.value = Math.round(v);
      this.calcRadius.value = Math.round(R);
      const dtMin = (2 * R) / v;
      this.calcResult.textContent = dtMin.toFixed(4) + ' s';
      this.drawErrorChart();
    }
  }

  updateAnalysisTable(currentSpeed, currentRadius, currentDt) {
    const tableBody = document.getElementById('analysis-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    const sampleSpeeds = [400, 800, 1500, 2500, 4000];

    for (let speed of sampleSpeeds) {
      const dtMin = (2 * currentRadius) / speed;
      const isCurrent = Math.abs(speed - currentSpeed) < 50;

      const isSafe = currentDt <= dtMin;
      const statusText = isSafe ? '✓ AMAN (Tidak Bocor)' : '✗ BAHAYA (Tunneling)';
      const statusClass = isSafe ? 'status-safe' : 'status-danger';

      const row = document.createElement('tr');
      if (isCurrent) {
        row.style.background = 'rgba(0, 212, 255, 0.08)';
        row.style.borderLeft = '3px solid var(--accent-cyan)';
      }

      row.innerHTML = `
        <td>${speed} px/s ${isCurrent ? '<span style="color:var(--accent-cyan); font-size:0.75rem;">(Aktif)</span>' : ''}</td>
        <td>${currentRadius} px</td>
        <td>${dtMin.toFixed(4)} s</td>
        <td>${currentDt.toFixed(3)} s</td>
        <td class="${statusClass}">${statusText}</td>
      `;
      tableBody.appendChild(row);
    }
  }

  initEdVisualizer() {
    this.edCanvas.addEventListener('mousemove', (e) => {
      const rect = this.edCanvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      this.isHoveringEd = true;
      this.drawEdVisualizer();
    });

    this.edCanvas.addEventListener('mouseleave', () => {
      this.isHoveringEd = false;
      this.drawEdVisualizer();
    });
  }

  drawEdVisualizer() {
    const ctx = this.edCtx;
    const w = this.edCanvas.width;
    const h = this.edCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const pad = { top: 40, right: 40, bottom: 40, left: 60 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = pad.left; x <= w - pad.right; x += chartW / 10) {
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, h - pad.bottom); ctx.stroke();
    }
    for (let y = pad.top; y <= h - pad.bottom; y += chartH / 6) {
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
    }

    ctx.strokeStyle = 'var(--border-glass-hover)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.lineTo(w - pad.right, h - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '10px var(--font-sans)';
    ctx.textAlign = 'center';
    ctx.fillText('x (Input / Waktu t)', w / 2 + 10, h - 10);
    ctx.save();
    ctx.translate(15, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('f(x) (Output / Posisi p)', 0, 0);
    ctx.restore();

    const f_reg = (x) => {
      const val = 0.15 + 0.85 * Math.pow(x, 2.2);
      return val;
    };

    const f_uni = (x) => {
      const val = 0.2 + 0.6 * x;
      return val;
    };

    const f = this.edMode === 'regular' ? f_reg : f_uni;

    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const normX = i / 200;
      const curveX = pad.left + normX * chartW;
      const curveY = h - pad.bottom - f(normX) * chartH;
      if (i === 0) ctx.moveTo(curveX, curveY);
      else ctx.lineTo(curveX, curveY);
    }
    ctx.strokeStyle = this.edMode === 'regular' ? 'var(--accent-purple)' : 'var(--accent-green)';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.edMode === 'regular' ? 'rgba(167, 139, 250, 0.4)' : 'rgba(0, 255, 136, 0.4)';
    ctx.stroke();
    ctx.shadowBlur = 0;

    let normX0 = 0.55;
    if (this.isHoveringEd) {
      normX0 = (this.mouseX - pad.left) / chartW;
      normX0 = Math.max(0.1, Math.min(0.9, normX0));
    }

    const y0 = f(normX0);

    const x0_px = pad.left + normX0 * chartW;
    const y0_px = h - pad.bottom - y0 * chartH;

    const epsilon = 0.12;
    const ep_px = epsilon * chartH;

    let delta = 0.08;
    if (this.edMode === 'regular') {
      const slope = 2.2 * Math.pow(normX0, 1.2);
      delta = Math.min(0.15, epsilon / (slope + 0.05));
    } else {
      delta = epsilon / 0.6;
    }

    const del_px = delta * chartW;

    ctx.fillStyle = 'rgba(0, 212, 255, 0.05)';
    ctx.fillRect(pad.left, y0_px - ep_px, chartW, ep_px * 2);

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, y0_px - ep_px); ctx.lineTo(w - pad.right, y0_px - ep_px);
    ctx.moveTo(pad.left, y0_px + ep_px); ctx.lineTo(w - pad.right, y0_px + ep_px);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = this.edMode === 'regular' ? 'rgba(167, 139, 250, 0.08)' : 'rgba(0, 255, 136, 0.08)';
    ctx.fillRect(x0_px - del_px, pad.top, del_px * 2, chartH);

    ctx.strokeStyle = this.edMode === 'regular' ? 'rgba(167, 139, 250, 0.3)' : 'rgba(0, 255, 136, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0_px - del_px, pad.top); ctx.lineTo(x0_px - del_px, h - pad.bottom);
    ctx.moveTo(x0_px + del_px, pad.top); ctx.lineTo(x0_px + del_px, h - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'var(--accent-cyan)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0_px - del_px, y0_px - ep_px, del_px * 2, ep_px * 2);

    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 6;
    ctx.shadowColor = '#fff';
    ctx.beginPath();
    ctx.arc(x0_px, y0_px, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0_px, y0_px);
    ctx.lineTo(x0_px, h - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = 'var(--text-primary)';
    ctx.font = '10px var(--font-mono)';
    ctx.fillText('x₀', x0_px, h - pad.bottom + 15);

    ctx.strokeStyle = 'var(--text-secondary)';
    ctx.beginPath();
    ctx.moveTo(x0_px - del_px, h - pad.bottom + 5);
    ctx.lineTo(x0_px - del_px, h - pad.bottom + 10);
    ctx.moveTo(x0_px + del_px, h - pad.bottom + 5);
    ctx.lineTo(x0_px + del_px, h - pad.bottom + 10);
    ctx.moveTo(x0_px - del_px, h - pad.bottom + 7.5);
    ctx.lineTo(x0_px + del_px, h - pad.bottom + 7.5);
    ctx.stroke();

    ctx.fillText('2δ', x0_px, h - pad.bottom + 23);

    ctx.beginPath();
    ctx.moveTo(pad.left - 5, y0_px - ep_px);
    ctx.lineTo(pad.left - 10, y0_px - ep_px);
    ctx.moveTo(pad.left - 5, y0_px + ep_px);
    ctx.lineTo(pad.left - 10, y0_px + ep_px);
    ctx.moveTo(pad.left - 7.5, y0_px - ep_px);
    ctx.lineTo(pad.left - 7.5, y0_px + ep_px);
    ctx.stroke();

    ctx.save();
    ctx.translate(pad.left - 18, y0_px);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('2ε', 0, 0);
    ctx.restore();

    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '12px var(--font-sans)';
    ctx.textAlign = 'left';

    if (this.edMode === 'regular') {
      ctx.fillStyle = 'var(--accent-purple)';
      ctx.fillText('• Pointwise Continuity (Kekontinuan Biasa)', pad.left + 15, pad.top + 20);
      ctx.fillStyle = 'var(--text-secondary)';
      ctx.fillText('Geser kursor! Perhatikan lebar δ menyempit drastis pada bagian yang curam.', pad.left + 15, pad.top + 38);
      ctx.fillText('Nilai δ bergantung pada posisi x₀.', pad.left + 15, pad.top + 54);
    } else {
      ctx.fillStyle = 'var(--accent-green)';
      ctx.fillText('• Uniform Continuity (Kekontinuan Seragam)', pad.left + 15, pad.top + 20);
      ctx.fillStyle = 'var(--text-secondary)';
      ctx.fillText('Geser kursor! Lebar δ selalu konstan di seluruh kurva.', pad.left + 15, pad.top + 38);
      ctx.fillText('Satu nilai δ menjamin kurva tidak melompat melebihi toleransi ε.', pad.left + 15, pad.top + 54);
    }
  }

  drawErrorChart() {
    const ctx = this.chartCtx;
    const w = this.chartCanvas.width;
    const h = this.chartCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const pad = { top: 40, right: 180, bottom: 50, left: 60 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = pad.left + (i / 10) * chartW;
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, h - pad.bottom); ctx.stroke();

      ctx.fillStyle = 'var(--text-muted)';
      ctx.font = '10px var(--font-mono)';
      ctx.textAlign = 'center';
      ctx.fillText(`${i * 20}ms`, x, h - pad.bottom + 18);
    }

    for (let i = 0; i <= 5; i++) {
      const y = pad.top + (i / 5) * chartH;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();

      ctx.fillStyle = 'var(--text-muted)';
      ctx.font = '10px var(--font-mono)';
      ctx.textAlign = 'right';
      ctx.fillText(`${100 - i * 20}%`, pad.left - 10, y + 4);
    }

    ctx.strokeStyle = 'var(--border-glass)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.lineTo(w - pad.right, h - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = 'var(--text-primary)';
    ctx.font = '13px var(--font-sans)';
    ctx.fontWeight = 'bold';
    ctx.textAlign = 'left';
    ctx.fillText('Grafik Hit Rate vs Delta T (Akurasi Collision)', pad.left, pad.top - 15);

    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '11px var(--font-sans)';
    ctx.fillText('Waktu Langkah (Delta T) ──>', w / 2 - 40, h - 15);

    let speed = 800;
    let radius = 32;
    if (window.simulationEngine) {
      speed = window.simulationEngine.bulletSpeed;
      radius = window.simulationEngine.combinedRadius;
    }
    const dtMin = (2 * radius) / speed;
    const dtMinMs = dtMin * 1000;

    const thresholdX = pad.left + (dtMinMs / 200) * chartW;

    if (thresholdX <= pad.left + chartW) {
      ctx.fillStyle = 'rgba(0, 255, 136, 0.04)';
      ctx.fillRect(pad.left, pad.top, thresholdX - pad.left, chartH);

      ctx.fillStyle = 'rgba(255, 51, 102, 0.015)';
      ctx.fillRect(thresholdX, pad.top, pad.left + chartW - thresholdX, chartH);

      ctx.strokeStyle = 'var(--accent-green)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(thresholdX, pad.top);
      ctx.lineTo(thresholdX, h - pad.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'var(--accent-green)';
      ctx.font = '10px var(--font-mono)';
      ctx.textAlign = 'left';
      ctx.fillText(`δ ≈ ${dtMinMs.toFixed(1)}ms`, thresholdX + 6, pad.top + 16);
      ctx.font = '9px var(--font-sans)';
      ctx.fillText('(Batas Teori)', thresholdX + 6, pad.top + 28);
    }

    ctx.strokeStyle = 'var(--accent-green)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left + chartW, pad.top);
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'var(--danger)';
    ctx.lineWidth = 3;

    for (let i = 0; i <= 100; i++) {
      const normX = i / 100;
      const x_ms = normX * 200;
      const x_sec = x_ms / 1000;

      const chartX = pad.left + normX * chartW;

      let hitRate = 1.0;
      if (x_sec > dtMin) {
        hitRate = dtMin / x_sec;
      }

      const chartY = pad.top + (1.0 - hitRate) * chartH;

      if (i === 0) ctx.moveTo(chartX, chartY);
      else ctx.lineTo(chartX, chartY);
    }
    ctx.stroke();

    const legX = w - pad.right + 25;
    let legY = pad.top + 20;

    ctx.textAlign = 'left';
    ctx.font = '11px var(--font-sans)';

    ctx.fillStyle = 'var(--accent-green)';
    ctx.fillRect(legX, legY, 15, 8);
    ctx.fillStyle = 'var(--text-primary)';
    ctx.fillText('Continuous (Swept / UC)', legX + 22, legY + 8);
    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '9px var(--font-sans)';
    ctx.fillText('100% Akurasi Terjamin', legX + 22, legY + 20);

    legY += 40;
    ctx.fillStyle = 'var(--danger)';
    ctx.fillRect(legX, legY, 15, 8);
    ctx.fillStyle = 'var(--text-primary)';
    ctx.font = '11px var(--font-sans)';
    ctx.fillText('Naive Discrete', legX + 22, legY + 8);
    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '9px var(--font-sans)';
    ctx.fillText('Tunneling saat Δt > δ', legX + 22, legY + 20);

    legY += 50;
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.4)';
    ctx.fillStyle = 'rgba(0, 255, 136, 0.03)';
    ctx.lineWidth = 1;
    ctx.fillRect(legX, legY, 140, 60);
    ctx.strokeRect(legX, legY, 140, 60);

    ctx.fillStyle = 'var(--accent-green)';
    ctx.font = '9.5px var(--font-sans)';
    ctx.fillText('Zona Aman (Δt ≤ δ):', legX + 8, legY + 16);
    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '9px var(--font-sans)';
    ctx.fillText('Kedua metode berhasil.', legX + 8, legY + 32);
    ctx.fillText('Tidak ada tunneling.', legX + 8, legY + 46);
  }

  initProofSteps() {
    const steps = document.querySelectorAll('.proof-step');

    const observerOptions = {
      root: null,
      threshold: 0.15,
      rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');

          if (entry.target.dataset.step === '5') {
            entry.target.classList.add('step-highlight');
          }
        }
      });
    }, observerOptions);

    steps.forEach(step => {
      observer.observe(step);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.mathVisualizer = new MathVisualizer();
});
