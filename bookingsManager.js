import { allBookings } from './state.js';

// populate time slots logic moved here
export async function populateTimeSlots(dateString) {
    const container = document.querySelector('.time-slots');
    if (!container) return;
    container.innerHTML = '';
    const date = new Date(dateString);
    const weekday = date.getDay();
    const now = new Date();
    const isToday = (new Date().toISOString().split('T')[0] === dateString);

    // Load bookings and services with error handling
    const all = allBookings;
    let services = [];
    try {
        services = JSON.parse(localStorage.getItem('fabinho_services') || '[]');
    } catch (e) {
        console.warn('Erro ao carregar serviços do localStorage:', e);
        services = [];
    }
    
    const { bookingData } = await import('./state.js');

    function isSlotOccupied(timeStr) {
        const [h, m] = timeStr.split(':').map(Number);
        const slotStart = h * 60 + m;
        const slotEnd = slotStart + (bookingData.time || 30); // fallback 30min

        return all.some(b => {
            if (b.date !== dateString) return;
            const [bh, bm] = b.timeSlot.split(':').map(Number);
            const bStart = bh * 60 + bm;
            const service = services.find(s => s.name.toLowerCase().replace(/\s+/g, '') === b.service);
            const bEnd = bStart + (service?.duration || 30);
            return (slotStart < bEnd && slotEnd > bStart);
        });
    }

    function addSlot(timeStr) {
        const isOccupied = isSlotOccupied(timeStr);
        if (isOccupied) {
            // Create occupied slot
            const slot = document.createElement('div');
            slot.className = 'time-slot occupied';
            slot.dataset.time = timeStr;
            slot.innerHTML = `
                <span style="text-decoration: line-through; opacity: 0.6;">${timeStr}</span>
                <span style="font-size: 12px; color: #ff6b6b; margin-top: 4px;">Ocupado</span>
            `;
            container.appendChild(slot);
        } else {
            // Create available slot
            const slot = document.createElement('div');
            slot.className = 'time-slot';
            slot.dataset.time = timeStr;
            slot.textContent = timeStr;
            container.appendChild(slot);
        }
    }
    function isLunchHour(h) { return h === 14; }

    if (weekday >= 2 && weekday <= 6) {
        for (let h = 10; h <= 22; h++) {
            if (isLunchHour(h)) continue;
            const timeStr = `${String(h).padStart(2,'0')}:00`;
            if (isToday) {
                const candidate = new Date(dateString + 'T' + timeStr + ':00');
                if (candidate <= now) continue;
            }
            addSlot(timeStr);
        }
    } else if (weekday === 0) {
        let curH = 11, curM = 30;
        while (curH < 16 || (curH === 16 && curM === 0)) {
            if (!isLunchHour(curH)) {
                const timeStr = `${String(curH).padStart(2,'0')}:${String(curM).padStart(2,'0')}`;
                if (isToday) {
                    const candidate = new Date(dateString + 'T' + timeStr + ':00');
                    if (candidate > now) addSlot(timeStr);
                } else addSlot(timeStr);
            }
            curM += 30;
            if (curM >= 60) { curM = 0; curH += 1; }
        }
    }
    if (!container.querySelector('.time-slot')) {
        const msg = document.createElement('div');
        msg.style.color = 'rgba(255,255,255,0.7)';
        msg.style.textAlign = 'center';
        msg.style.padding = '20px';
        msg.textContent = 'Nenhum horário disponível para a data selecionada.';
        container.appendChild(msg);
    }
}

// small calendar helpers used by owner UI
export function initBookingsCalendar() {
    // Try to find elements in main content first, then fallback to sidebar
    let calendarEl = document.querySelector('#appointments-section #appointmentsCalendar') || document.getElementById('appointmentsCalendar');
    let listEl = document.querySelector('#appointments-section #appointmentsList') || document.getElementById('appointmentsList');
    
    if (!calendarEl || !listEl) return;
    
    calendarEl.innerHTML = '';
    listEl.innerHTML = '<p style="color: rgba(255,255,255,0.7); margin-top:10px;">Selecione uma data para ver os agendamentos.</p>';
    renderCalendar(calendarEl, listEl);
}

export function renderCalendar(calendarEl, listEl, days = 30) {
    const today = new Date();
    calendarEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';
    calendarEl.appendChild(grid);
    grid.innerHTML = `
        <div class="calendar-header">
            <div class="calendar-title">Agendamentos</div>
            <div class="calendar-nav">
                <button id="prevMonth" type="button">⬅</button>
                <span id="currentMonth">Mês</span>
                <button id="nextMonth" type="button">➡</button>
            </div>
        </div>
        <div class="calendar-weekdays">
            <div>D</div><div>S</div><div>T</div><div>Q</div><div>Q</div><div>S</div><div>S</div>
        </div>
        <div class="calendar-days" id="calendarDays"></div>
    `;
    
    let currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    function renderMonth() {
        const daysContainer = document.getElementById('calendarDays');
        daysContainer.innerHTML = '';
        const month = currentMonth.getMonth();
        const year = currentMonth.getFullYear();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        // Empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            const empty = document.createElement('div');
            empty.className = 'calendar-day empty';
            daysContainer.appendChild(empty);
        }
        
        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayEl = document.createElement('div');
            dayEl.className = 'calendar-day';
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            dayEl.dataset.date = dateStr;
            
            const count = allBookings.filter(b => b.date === dateStr).length;
            dayEl.innerHTML = `<span class="day-number">${day}</span><span class="day-count">${count}</span>`;
            
            if (count > 0) {
                dayEl.classList.add('has-bookings');
            }
            
            const weekday = new Date(year, month, day).getDay();
            if (weekday === 1) { // Monday
                dayEl.classList.add('monday');
            }
            
            if (dateStr === today.toISOString().split('T')[0]) {
                dayEl.classList.add('today');
            }
            
            dayEl.addEventListener('click', () => {
                document.querySelectorAll('.calendar-day').forEach(el => el.classList.remove('selected'));
                dayEl.classList.add('selected');
                renderAppointmentsForDate(dateStr, listEl);
            });
            
            daysContainer.appendChild(dayEl);
        }
        
        // Update month label
        document.getElementById('currentMonth').textContent = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        
        // Auto-select first day with bookings
        const firstDayWithBooking = Array.from(daysContainer.querySelectorAll('.calendar-day.has-bookings'))[0];
        if (firstDayWithBooking) {
            firstDayWithBooking.click();
        } else if (daysContainer.querySelector('.calendar-day:not(.empty)')) {
            daysContainer.querySelector('.calendar-day:not(.empty)').click();
        }
    }
    
    // Navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderMonth();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderMonth();
    });
    
    renderMonth();

    // Add finance calculation event listener
    document.getElementById('calculateEarnings')?.addEventListener('click', () => {
        const startDate = document.getElementById('financeStartDate').value;
        const endDate = document.getElementById('financeEndDate').value;
        
        if (!startDate || !endDate) {
            alert('Por favor, selecione as datas inicial e final.');
            return;
        }
        
        calculateFinance(startDate, endDate);
    });
}

function calculateFinance(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Filter bookings within date range
    const filteredBookings = allBookings.filter(booking => {
        const bookingDate = new Date(booking.date);
        return bookingDate >= start && bookingDate <= end;
    });
    
    // Calculate totals
    const totalBookings = filteredBookings.length;
    const totalRevenue = filteredBookings.reduce((sum, booking) => sum + parseFloat(booking.price || 0), 0);
    const averageTicket = totalBookings > 0 ? totalRevenue / totalBookings : 0;
    
    // Group by service
    const servicesBreakdown = {};
    filteredBookings.forEach(booking => {
        const serviceName = booking.service || 'Serviço não especificado';
        if (!servicesBreakdown[serviceName]) {
            servicesBreakdown[serviceName] = { count: 0, revenue: 0 };
        }
        servicesBreakdown[serviceName].count++;
        servicesBreakdown[serviceName].revenue += parseFloat(booking.price || 0);
    });
    
    // Update UI
    document.getElementById('totalBookings').textContent = totalBookings;
    document.getElementById('totalRevenue').textContent = `R$ ${totalRevenue.toFixed(2)}`;
    document.getElementById('averageTicket').textContent = `R$ ${averageTicket.toFixed(2)}`;
    
    // Update services breakdown
    const breakdownContainer = document.getElementById('servicesBreakdown');
    breakdownContainer.innerHTML = '';
    
    Object.entries(servicesBreakdown).forEach(([serviceName, data]) => {
        const item = document.createElement('div');
        item.className = 'service-breakdown-item';
        item.innerHTML = `
            <div class="service-breakdown-name">${serviceName}</div>
            <div class="service-breakdown-stats">
                <div class="service-breakdown-count">${data.count} agendamentos</div>
                <div class="service-breakdown-value">R$ ${data.revenue.toFixed(2)}</div>
            </div>
        `;
        breakdownContainer.appendChild(item);
    });
}

function renderAppointmentsForDate(isoDate, listEl) {
    listEl.innerHTML = '';
    const bookings = allBookings.filter(b => b.date === isoDate).sort((a,b)=> a.timeSlot.localeCompare(b.timeSlot));
    if (bookings.length === 0) {
        listEl.innerHTML = `<p style="color: rgba(255,255,255,0.7);">Nenhum agendamento nesta data.</p>`;
        return;
    }
    listEl.innerHTML = bookings.map(b => `
        <div class="ap-item">
            <div class="ap-time">${b.timeSlot}</div>
            <div class="ap-meta">
                <strong>${b.firstName} ${b.lastName}</strong>
                <div class="ap-service">${b.service}</div>
                <div class="ap-phone">${b.whatsapp}</div>
            </div>
        </div>
    `).join('');
}

function awaitBookings() {
    // small shim to import the shared bookings array
    return import('./state.js').then(m => m.allBookings);
}