import { bookingData } from './state.js';
import { showStep } from './clientEvents.js';

// Service manager logic (CRUD) moved here
const SERVICE_KEY = 'fabinho_services';

export function initServiceManager() {
    if (initServiceManager._inited) return;
    initServiceManager._inited = true;
    
    // Try to find elements in main content first, then fallback to sidebar
    let listEl = document.querySelector('#services-section #serviceList') || document.getElementById('serviceList');
    let form = document.querySelector('#services-section #serviceForm') || document.getElementById('serviceForm');
    let photoInput = document.querySelector('#services-section #servicePhoto') || document.getElementById('servicePhoto');
    let photoPreview = document.querySelector('#services-section #photoPreview') || document.getElementById('photoPreview');
    let nameInput = document.querySelector('#services-section #serviceName') || document.getElementById('serviceName');
    let priceInput = document.querySelector('#services-section #servicePrice') || document.getElementById('servicePrice');
    let durInput = document.querySelector('#services-section #serviceDuration') || document.getElementById('serviceDuration');
    let saveBtn = document.querySelector('#services-section #saveService') || document.getElementById('saveService');
    let cancelBtn = document.querySelector('#services-section #cancelEdit') || document.getElementById('cancelEdit');
    
    if (!listEl || !form) return;
    
    let editingId = null;
    function loadServices() { 
        try {
            return JSON.parse(localStorage.getItem(SERVICE_KEY) || '[]');
        } catch (e) {
            console.warn('Erro ao carregar serviços do localStorage:', e);
            return [];
        }
    }
    function saveServices(v) { 
        try {
            localStorage.setItem(SERVICE_KEY, JSON.stringify(v));
            render(); 
        } catch (e) {
            console.warn('Erro ao salvar serviços no localStorage:', e);
            alert('Erro ao salvar serviços. Verifique se o armazenamento está disponível.');
        }
    }
    function render() {
        const services = loadServices();
        listEl.innerHTML = services.map(s => `
            <div class="service-item" data-id="${s.id}">
                <img class="thumb" src="${s.photo||''}" alt="">
                <div class="meta"><div class="name">${s.name}</div><div class="sub">R$ ${s.price} • ${s.duration} min</div></div>
                <div class="actions">
                    <button class="edit">Editar</button>
                    <button class="del">Excluir</button>
                </div>
            </div>
        `).join('') || '<div style="color:rgba(255,255,255,0.6);text-align:center;">Nenhum serviço</div>';

        // Also update client service cards
        updateClientServiceCards(services);
    }

    function resetForm(){ editingId=null; form.reset(); photoPreview.style.backgroundImage=''; saveBtn.textContent='Criar'; cancelBtn.style.display='none'; }
    photoInput.addEventListener('change', (e)=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ photoPreview.style.backgroundImage=`url(${r.result})`; photoPreview.setAttribute('aria-hidden','false'); }; r.readAsDataURL(f); });
    form.addEventListener('submit',(e)=>{ e.preventDefault(); const services=loadServices(); const newItem={ id: editingId || Date.now().toString(36), name: nameInput.value.trim(), price: Number(priceInput.value||0), duration: Number(durInput.value||0), photo: photoPreview.style.backgroundImage ? photoPreview.style.backgroundImage.slice(5,-2) : '' }; if(editingId){ const idx=services.findIndex(s=>s.id===editingId); services[idx]=newItem; } else services.push(newItem); saveServices(services); resetForm(); });
    cancelBtn.addEventListener('click', resetForm);
    listEl.addEventListener('click',(e)=>{ const item=e.target.closest('.service-item'); if(!item) return; const id=item.dataset.id; const services=loadServices(); const target=services.find(s=>s.id===id); if(e.target.classList.contains('edit')){ editingId=id; nameInput.value=target.name; priceInput.value=target.price; durInput.value=target.duration; if(target.photo) photoPreview.style.backgroundImage=`url(${target.photo})`; saveBtn.textContent='Salvar'; cancelBtn.style.display='inline-block'; } else if(e.target.classList.contains('del')){ const filtered=services.filter(s=>s.id!==id); saveServices(filtered); } });
    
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
    
    render();
}

export function updateClientServiceCards(services) {
    const container = document.querySelector('.service-cards');
    if (!container) return;
    
    // Clear existing cards
    container.innerHTML = '';
    
    // Create service card for each service
    services.forEach(service => {
        const card = document.createElement('div');
        card.className = 'service-card';
        card.dataset.service = service.name.toLowerCase().replace(/\s+/g, '');
        card.dataset.price = service.price;
        card.dataset.time = service.duration;
        
        // Use photo if available, otherwise default icon
        let iconContent = '';
        if (service.photo) {
            iconContent = `<img src="${service.photo}" alt="${service.name}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
        } else {
            let icon = '✂️'; // default icon
            if (service.name.toLowerCase().includes('combo')) icon = '💈';
            iconContent = icon;
        }
        
        card.innerHTML = `
            <div class="service-icon">${iconContent}</div>
            <h3>${service.name}</h3>
            <p class="price">R$ ${service.price}</p>
            <p class="duration">${service.duration} min</p>
        `;
        
        // Add click handler
        card.addEventListener('click', function() {
            document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
            this.classList.add('selected');
            bookingData.service = this.dataset.service;
            bookingData.price = this.dataset.price;
            bookingData.time = this.dataset.time;
            setTimeout(() => showStep(3), 300);
        });
        
        container.appendChild(card);
    });
    
    // If no services, show default emoji cards
    if (services.length === 0) {
        container.innerHTML = `
            <div class="service-card" data-service="corte" data-price="30" data-time="30">
                <div class="service-icon">✂️</div>
                <h3>Corte de Cabelo</h3>
                <p class="price">R$ 30</p>
                <p class="duration">30 min</p>
            </div>
            <div class="service-card" data-service="combo" data-price="40" data-time="60">
                <div class="service-icon">💈</div>
                <h3>Combo</h3>
                <p class="price">R$ 40</p>
                <p class="duration">60 min</p>
            </div>
        `;
        
        // Re-add event listeners for default cards
        container.querySelectorAll('.service-card').forEach(card => {
            card.addEventListener('click', function() {
                document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
                this.classList.add('selected');
                bookingData.service = this.dataset.service;
                bookingData.price = this.dataset.price;
                bookingData.time = this.dataset.time;
                setTimeout(() => showStep(3), 300);
            });
        });
    }
}