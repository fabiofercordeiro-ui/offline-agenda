import { bookingData, allBookings } from './state.js';
import { populateTimeSlots } from './bookingsManager.js';

// client-side event wiring
export function setupEventListeners() {
    // service selection (static cards)
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('click', function() {
            document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
            this.classList.add('selected');
            bookingData.service = this.dataset.service;
            bookingData.price = this.dataset.price;
            bookingData.time = this.dataset.time;
            setTimeout(() => showStep(3), 300);
        });
    });

    // delegate date clicks (date blocks are populated dynamically)
    document.body.addEventListener('click', (e) => {
        const dateBlock = e.target.closest('.date-block');
        if (dateBlock) {
            document.querySelectorAll('.date-block').forEach(b => b.classList.remove('selected'));
            dateBlock.classList.add('selected');
            bookingData.date = dateBlock.dataset.date;
            populateTimeSlots(bookingData.date);
            setTimeout(() => showStep(4), 200);
        }
    });

    // time slot selection
    const timeContainer = document.querySelector('.time-slots');
    if (timeContainer) {
        timeContainer.addEventListener('click', function(e) {
            const slot = e.target.closest('.time-slot');
            if (!slot) return;
            document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
            slot.classList.add('selected');
            bookingData.timeSlot = slot.dataset.time;
            setTimeout(() => showStep(5), 300);
        });
    }

    // client form submit
    const clientForm = document.getElementById('clientForm');
    if (clientForm) {
        clientForm.addEventListener('submit', function(e) {
            e.preventDefault();
            bookingData.firstName = document.getElementById('firstName').value;
            bookingData.lastName = document.getElementById('lastName').value;
            bookingData.whatsapp = document.getElementById('whatsapp').value;
            allBookings.push({...bookingData});
            
            // Save to localStorage
            try {
                localStorage.setItem('fabinho_bookings', JSON.stringify(allBookings));
            } catch (err) {
                console.warn('Erro ao salvar agendamento:', err);
            }
            
            // Also update owner calendar if open
            const cal = document.getElementById('appointmentsCalendar');
            if (cal) {
                import('./bookingsManager.js').then(m => m.renderCalendar(cal, document.getElementById('appointmentsList')));
            }
            
            // Removed automatic WhatsApp send
            showStep('success');
            
            // Add send confirmation button to success step
            setTimeout(() => {
                const successStep = document.getElementById('success');
                let buttonsContainer = successStep.querySelector('.confirmation-buttons');
                if (!buttonsContainer) {
                    buttonsContainer = document.createElement('div');
                    buttonsContainer.className = 'confirmation-buttons';
                    buttonsContainer.style.display = 'flex';
                    buttonsContainer.style.flexDirection = 'column';
                    buttonsContainer.style.gap = '10px';
                    buttonsContainer.style.marginTop = '20px';
                    
                    const clientButton = document.createElement('button');
                    clientButton.className = 'send-confirmation';
                    clientButton.textContent = 'Enviar Comprovante ao Cliente';
                    clientButton.style.background = 'linear-gradient(135deg, #25d366 0%, #128c7e 100%)';
                    clientButton.style.color = '#fff';
                    clientButton.addEventListener('click', () => {
                        import('./state.js').then(m => m.sendClientConfirmation());
                    });
                    
                    const ownerButton = document.createElement('button');
                    ownerButton.className = 'send-owner-confirmation';
                    ownerButton.textContent = 'Enviar Comprovante ao Proprietário';
                    ownerButton.style.background = 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)';
                    ownerButton.style.color = '#1a1a1a';
                    ownerButton.addEventListener('click', () => {
                        import('./state.js').then(m => m.sendOwnerConfirmation());
                    });
                    
                    buttonsContainer.appendChild(clientButton);
                    buttonsContainer.appendChild(ownerButton);
                    
                    const novoAgendamentoBtn = successStep.querySelector('button[onclick="resetBooking()"]');
                    novoAgendamentoBtn.parentNode.insertBefore(buttonsContainer, novoAgendamentoBtn);
                }
            }, 100);
        });
    }

    // Client selection functionality
    setupClientSelection();
}

function setupClientSelection() {
    const toggleBtn = document.getElementById('toggleClientMode');
    const selectContainer = document.getElementById('clientSelectContainer');
    const clientForm = document.getElementById('clientForm');
    const clientSearchInput = document.getElementById('clientSearchInput');
    const registerBtn = document.getElementById('registerNewClient');
    const clientModeText = document.getElementById('clientModeText');
    const searchResults = document.getElementById('clientSearchResults');
    
    let isSelectMode = false;
    let allClients = [];
    
    function loadClients() {
        try {
            allClients = JSON.parse(localStorage.getItem('fabinho_clients') || '[]');
            return allClients;
        } catch (e) {
            console.warn('Erro ao carregar clientes:', e);
            return [];
        }
    }
    
    function renderSearchResults(results) {
        if (results.length === 0) {
            searchResults.style.display = 'none';
            return;
        }
        
        searchResults.innerHTML = results.map(client => `
            <div class="client-result-item" style="display: flex; align-items: center; padding: 12px 15px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;">
                <img src="${client.photo || ''}" alt="${client.firstName}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; margin-right: 12px; background: rgba(255,255,255,0.1);">
                <div style="flex: 1;">
                    <div style="font-weight: 500; color: #fff;">${client.firstName} ${client.lastName}</div>
                    <div style="font-size: 12px; color: rgba(255,255,255,0.6);">${client.whatsapp}</div>
                </div>
            </div>
        `).join('');
        
        searchResults.style.display = 'block';
        
        // Add click handlers to results - auto-fill and proceed to next step
        searchResults.querySelectorAll('.client-result-item').forEach((item, index) => {
            item.addEventListener('click', () => {
                const client = results[index];
                document.getElementById('firstName').value = client.firstName;
                document.getElementById('lastName').value = client.lastName;
                document.getElementById('whatsapp').value = client.whatsapp;
                searchResults.style.display = 'none';
                clientSearchInput.value = '';
                
                // Automatically switch to manual mode and show the form
                isSelectMode = false;
                selectContainer.style.display = 'none';
                clientForm.style.display = 'flex';
                clientForm.style.flexDirection = 'column';
                clientForm.style.gap = '20px';
                clientModeText.textContent = 'Escolher Cliente Cadastrado';
            });
        });
    }
    
    function filterClients(searchTerm) {
        if (!searchTerm) {
            searchResults.style.display = 'none';
            return;
        }
        
        const filtered = allClients.filter(client => 
            `${client.firstName} ${client.lastName} ${client.whatsapp}`.toLowerCase()
                .includes(searchTerm.toLowerCase())
        );
        renderSearchResults(filtered);
    }
    
    function toggleMode() {
        isSelectMode = !isSelectMode;
        if (isSelectMode) {
            selectContainer.style.display = 'block';
            clientForm.style.display = 'none';
            clientModeText.textContent = 'Preencher Manualmente';
            loadClients();
        } else {
            selectContainer.style.display = 'none';
            clientForm.style.display = 'flex';
            clientForm.style.flexDirection = 'column';
            clientForm.style.gap = '20px';
            searchResults.style.display = 'none';
        }
    }
    
    toggleBtn.addEventListener('click', toggleMode);
    
    // Real-time search as user types
    clientSearchInput.addEventListener('input', (e) => {
        filterClients(e.target.value);
    });
    
    // Add click handler for search icon
    const searchIcon = clientSearchInput.nextElementSibling;
    if (searchIcon) {
        searchIcon.style.cursor = 'pointer';
        searchIcon.addEventListener('click', () => {
            clientSearchInput.focus();
        });
    }
    
    // Hide results when clicking outside
    document.addEventListener('click', (e) => {
        if (!selectContainer.contains(e.target)) {
            searchResults.style.display = 'none';
        }
    });
    
    registerBtn.addEventListener('click', () => {
        const firstName = prompt('Nome do cliente:');
        if (!firstName) return;
        
        const lastName = prompt('Sobrenome do cliente:');
        if (!lastName) return;
        
        const whatsapp = prompt('WhatsApp do cliente (somente números):');
        if (!whatsapp) return;
        
        try {
            const clients = JSON.parse(localStorage.getItem('fabinho_clients') || '[]');
            const newClient = { firstName, lastName, whatsapp, id: Date.now().toString() };
            clients.push(newClient);
            localStorage.setItem('fabinho_clients', JSON.stringify(clients));
            
            alert('Cliente cadastrado com sucesso!');
            loadClients();
        } catch (e) {
            console.warn('Erro ao salvar cliente:', e);
            alert('Erro ao cadastrar cliente. Tente novamente.');
        }
    });
    
    // Initially hide select container
    selectContainer.style.display = 'none';
    searchResults.style.display = 'none';
}

// helper used from clientEvents (kept globally referenced in original code)
export function showStep(step) {
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    const stepId = step === 'success' ? 'success' : `step${step}`;
    const element = document.getElementById(stepId);
    if (element) element.classList.add('active');
}