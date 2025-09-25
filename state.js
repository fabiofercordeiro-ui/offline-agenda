// shared state and constants

export let bookingData = {
    service: '',
    price: 0,
    time: 0,
    date: '',
    timeSlot: '',
    firstName: '',
    lastName: '',
    whatsapp: ''
};

export let allBookings = [];

// Load bookings from localStorage on initialization
try {
    const savedBookings = localStorage.getItem('fabinho_bookings');
    if (savedBookings) {
        allBookings = JSON.parse(savedBookings);
    }
} catch (e) {
    console.warn('Erro ao carregar agendamentos do localStorage:', e);
    allBookings = [];
}

export const OWNER_PASSWORD = '1234'; // kept for legacy compatibility

// simple helper for WhatsApp message (used by clientEvents)
export function sendWhatsAppMessage() {
    // Function kept for reference but no longer auto-sends
    // WhatsApp messages are now only sent via manual button clicks
    const phoneNumber = '5511999999999'; // Updated to use 55 (Brazil) + 11 (SP)
    const message = `*Fabinho Barbearia Cortes - Novo Agendamento*\n\n` +
                   `*Serviço:* ${bookingData.service}\n` +
                   `*Preço:* R$ ${bookingData.price}\n` +
                   `*Data:* ${bookingData.date}\n` +
                   `*Horário:* ${bookingData.timeSlot}\n` +
                   `*Cliente:* ${bookingData.firstName} ${bookingData.lastName}\n` +
                   `*WhatsApp:* ${bookingData.whatsapp}`;
    const whatsappURL = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    window.open(whatsappURL, '_blank');
}

window.sendClientConfirmation = function sendClientConfirmation(firstName, lastName, whatsapp, service, date, timeSlot, price) {
    // Use parameters if provided, otherwise fall back to bookingData
    const clientFirstName = firstName || bookingData.firstName;
    const clientLastName = lastName || bookingData.lastName;
    const clientWhatsapp = whatsapp || bookingData.whatsapp;
    const clientService = service || bookingData.service;
    const clientDate = date || bookingData.date;
    const clientTimeSlot = timeSlot || bookingData.timeSlot;
    const clientPrice = price || bookingData.price;
    
    // Validate required data exists
    if (!clientFirstName || !clientWhatsapp || !clientService || !clientDate || !clientTimeSlot || !clientPrice) {
        alert('Dados do agendamento incompletos. Por favor, tente novamente.');
        return;
    }
    
    const clientPhone = '5511' + clientWhatsapp.replace(/\D/g, ''); // Add 55 (Brazil) + 11 (SP)
    const formattedDate = new Date(clientDate).toLocaleDateString('pt-BR');
    const message = `*Fabinho Barbearia Cortes - Confirmação de Agendamento*\n\n` +
                   `Olá ${clientFirstName}! Seu agendamento foi confirmado.\n\n` +
                   `*Serviço:* ${clientService}\n` +
                   `*Data:* ${formattedDate}\n` +
                   `*Horário:* ${clientTimeSlot}\n` +
                   `*Preço:* R$ ${clientPrice}\n\n` +
                   `Obrigado pela preferência! Te esperamos no dia combinado.`;
    const whatsappURL = `https://api.whatsapp.com/send?phone=${clientPhone}&text=${encodeURIComponent(message)}`;
    window.open(whatsappURL, '_blank');
};

window.sendOwnerConfirmation = function sendOwnerConfirmation() {
    // Removed - no longer sends confirmation to owner
    console.log('Owner confirmation disabled');
}

export function resetBooking() {
    bookingData = { service: '', price: 0, time: 0, date: '', timeSlot: '', firstName: '', lastName: '', whatsapp: '' };
    document.querySelectorAll('.service-card, .date-block, .time-slot').forEach(el => el.classList.remove('selected'));
    document.getElementById('loginForm')?.reset();
    document.getElementById('clientForm')?.reset();
    document.getElementById('loginError') && (document.getElementById('loginError').style.display = 'none');
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    document.getElementById('step1')?.classList.add('active');
}