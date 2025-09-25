import { OWNER_PASSWORD } from './state.js';
import { initBookingsCalendar } from './bookingsManager.js';
import { initServiceManager } from './servicesManager.js';

export function setupOwnerEventListeners(){
    const dash=document.getElementById('ownerDashboard');
    const modal=document.getElementById('ownerModal');
    const tabs=document.querySelectorAll('.nav-tab');
    const sections=document.querySelectorAll('.content-section');
    
    function showDash(){
        document.querySelectorAll('.step').forEach(s=>s.classList.remove('active'));
        dash?.classList.add('active');
        modal?.classList.remove('active');
        initServiceManager();
        initBookingsCalendar();
    }
    
    window.showOwnerLogin=showDash;
    window.closeOwnerLogin=()=>{modal?.classList.remove('active');document.getElementById('step1')?.classList.add('active');};
    window.resetToClient=()=>{document.querySelectorAll('.step').forEach(s=>s.classList.remove('active'));document.getElementById('step1')?.classList.add('active');};
    
    document.getElementById('ownerLoginForm')?.addEventListener('submit',e=>{e.preventDefault();showDash();});
    
    tabs.forEach(t=>t.addEventListener('click',()=>{tabs.forEach(x=>x.classList.remove('active'));t.classList.add('active');const id=t.dataset.section;sections.forEach(sec=>sec.classList.toggle('active',sec.id===id+'-section'));}));
}