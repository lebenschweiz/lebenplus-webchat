/* Lagerraum-Guide: original calculator, tab navigation and session checklist. */
(() => {
    'use strict';
    const nav = document.getElementById('lager-nav');
    const buttons = Array.from(nav.querySelectorAll('button[data-panel]'));
    const panels = Array.from(document.querySelectorAll('.guide-panel'));
    nav.addEventListener('click', event => {
        const button = event.target.closest('button[data-panel]');
        if (!button) return;
        const id = button.dataset.panel;
        if (!panels.some(panel => panel.id === id)) return;
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        panels.forEach(panel => { panel.hidden = panel.id !== id; });
    });

    const slider = document.getElementById('apartment-size');
    const output = document.getElementById('apartment-value');
    const areaOutput = document.getElementById('required-area');
    const volumeOutput = document.getElementById('required-volume');
    const costOutput = document.getElementById('estimated-cost');
    function updateCalculator() {
        const apartmentSize = Number(slider.value);
        const requiredArea = Math.ceil(apartmentSize / 10);
        const requiredVolume = requiredArea * 2.5;
        const estimatedMinCost = requiredArea * 25;
        const estimatedMaxCost = requiredArea * 40;
        output.firstChild.nodeValue = apartmentSize + ' ';
        slider.setAttribute('aria-valuetext', apartmentSize + ' m²');
        slider.style.setProperty('--range-progress', ((apartmentSize - 10) / 240) * 100 + '%');
        areaOutput.textContent = requiredArea + ' m²';
        volumeOutput.textContent = '~' + requiredVolume + ' m³';
        costOutput.textContent = estimatedMinCost + '-' + estimatedMaxCost + ' CHF';
    }
    slider.addEventListener('input', updateCalculator);
    updateCalculator();

    const checks = Array.from(document.querySelectorAll('.check-row input[type="checkbox"]'));
    const progress = document.getElementById('check-progress');
    const progressLabel = document.getElementById('progress-label');
    function updateProgress() {
        const completed = checks.filter(check => check.checked).length;
        progress.value = completed;
        progressLabel.textContent = completed + ' von ' + checks.length + ' erledigt';
    }
    checks.forEach(check => check.addEventListener('change', updateProgress));
    updateProgress();
})();
