/* Native tool navigation and original franchise calculation, independent of theme. */
(() => {
    'use strict';
    const nav = document.getElementById('insurance-nav');
    const buttons = Array.from(nav.querySelectorAll('button[data-panel]'));
    const panels = Array.from(document.querySelectorAll('.guide-panel'));

    function showPanel(id, jump = false) {
        if (!panels.some(panel => panel.id === id)) return;
        for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.panel === id));
        for (const panel of panels) panel.hidden = panel.id !== id;
        if (jump) {
            const heading = document.getElementById(id + '-heading');
            heading?.focus({ preventScroll: true });
            nav.scrollIntoView({ block: 'start', behavior: 'auto' });
        }
    }
    nav.addEventListener('click', event => {
        const button = event.target.closest('button[data-panel]');
        if (button) showPanel(button.dataset.panel);
    });
    document.querySelectorAll('button[data-jump]').forEach(button => {
        button.addEventListener('click', () => showPanel(button.dataset.jump, true));
    });

    const slider = document.getElementById('annual-costs');
    const cost = document.getElementById('cost-display');
    const advice = document.getElementById('franchise-advice');
    const result = document.getElementById('franchise-result');
    const text = document.getElementById('franchise-text');

    function updateFranchise() {
        const expectedCosts = Number(slider.value);
        cost.firstChild.nodeValue = expectedCosts + ' ';
        slider.setAttribute('aria-valuetext', expectedCosts + ' CHF');
        slider.style.setProperty('--range-progress', `${(expectedCosts / 5000) * 100}%`);
        if (expectedCosts < 1200) {
            advice.dataset.level = 'good';
            result.textContent = 'Empfehlung: 2500er Franchise';
            text.textContent = 'Wähle 2500! Mathematisch die beste Wahl bei geringen Kosten.';
        } else if (expectedCosts > 2000) {
            advice.dataset.level = 'bad';
            result.textContent = 'Empfehlung: 300er Franchise';
            text.textContent = 'Wähle 300! Deine Kosten sind hoch genug, um die niedrige Franchise zu rechtfertigen.';
        } else {
            advice.dataset.level = 'warn';
            result.textContent = 'Empfehlung: Rechenfall';
            text.textContent = 'In diesem Bereich lohnt sich oft die 2500er eher, sofern man Reserven für den Notfall hat.';
        }
    }
    slider.addEventListener('input', updateFranchise);
    updateFranchise();
})();
