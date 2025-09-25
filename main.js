// Entry point for the refactored app
import { populateDateSelector } from './utils.js';
import { setupEventListeners } from './clientEvents.js';
import { setupOwnerEventListeners } from './ownerUI.js';
import { resetBooking } from './state.js';
import { showStep } from './clientEvents.js';

// Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then(registration => {
        console.log('SW registered: ', registration);
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// PWA Install Prompt
let deferredPrompt;
const installButton = document.createElement('button');
installButton.textContent = 'Instalar App';
installButton.className = 'install-button';
installButton.style.display = 'none';
document.body.appendChild(installButton);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installButton.style.display = 'block';
});

installButton.addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    }
    deferredPrompt = null;
    installButton.style.display = 'none';
  }
});

// initialize app on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    populateDateSelector(14);
    setupEventListeners();
    setupOwnerEventListeners();
    
    // Initialize client service cards from saved services
    import('./servicesManager.js').then(module => {
        const services = JSON.parse(localStorage.getItem('fabinho_services') || '[]');
        if (services.length > 0) {
            // updateClientServiceCards is internal to initServiceManager
            // we will call initServiceManager to ensure the services are rendered
            module.initServiceManager();
        }
        // Also update client cards immediately
        module.updateClientServiceCards(services);
    });
    
    // Add PWA install button visibility check
    if (window.matchMedia('(display-mode: standalone)').matches) {
        installButton.style.display = 'none';
    }
});

// expose resetBooking to global scope for inline onclick handlers
window.resetBooking = resetBooking;
window.showStep = showStep;