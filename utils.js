// small utility functions moved out of the big script

export function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

export function populateDateSelector(daysAhead = 14) {
    const container = document.querySelector('.date-selector');
    if (!container) return;
    container.innerHTML = '';
    const today = new Date();
    let added = 0, offset = 0;
    while (added < daysAhead) {
        const d = new Date();
        d.setDate(today.getDate() + offset);
        const weekday = d.getDay();
        offset++;
        if (weekday === 1) continue; // skip Monday
        const iso = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('pt-BR', { weekday: 'short' });
        const dayNum = d.getDate();
        const block = document.createElement('div');
        block.className = 'date-block';
        block.dataset.date = iso;
        block.innerHTML = `<span class="day">${capitalize(dayName)}</span><span class="date">${dayNum}</span>`;
        container.appendChild(block);
        added++;
    }
}

