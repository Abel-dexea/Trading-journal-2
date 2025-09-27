// === FIXED MODALS.JS - PROPER GLOBAL EXPOSURE ===

// Custom Modal System for Prompts and Confirmations
class CustomModalSystem {
    constructor() {
        this.promptModal = null;
        this.confirmModal = null;
        this.currentPromptResolver = null;
        this.currentConfirmResolver = null;
        this.init();
    }
    
    init() {
        // Initialize modal elements
        this.promptModal = document.getElementById('promptModal');
        this.confirmModal = document.getElementById('confirmModal');
        
        if (!this.promptModal || !this.confirmModal) {
            console.warn('Modal elements not found in DOM');
            return;
        }
        
        // Set up event listeners
        this.setupPromptModal();
        this.setupConfirmModal();
    }
    
    setupPromptModal() {
        const form = document.getElementById('promptForm');
        const input = document.getElementById('promptInput');
        const closeButtons = this.promptModal.querySelectorAll('.close-modal');
        
        if (!form || !input) {
            console.warn('Prompt modal form elements not found');
            return;
        }
        
        // Form submission
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const value = input.value.trim();
            if (value && this.currentPromptResolver) {
                this.currentPromptResolver(value);
                this.hidePromptModal();
            }
        });
        
        // Close button handlers
        closeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.currentPromptResolver) {
                    this.currentPromptResolver(null);
                    this.hidePromptModal();
                }
            });
        });
        
        // Close on backdrop click
        this.promptModal.addEventListener('click', (e) => {
            if (e.target === this.promptModal) {
                if (this.currentPromptResolver) {
                    this.currentPromptResolver(null);
                    this.hidePromptModal();
                }
            }
        });
        
        // Escape key handling
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.currentPromptResolver) {
                    this.currentPromptResolver(null);
                    this.hidePromptModal();
                }
            }
        });
    }
    
    setupConfirmModal() {
        const confirmBtn = document.getElementById('confirmSubmit');
        const cancelBtn = document.getElementById('confirmCancel');
        const closeButtons = this.confirmModal.querySelectorAll('.close-modal');
        
        if (!confirmBtn || !cancelBtn) {
            console.warn('Confirm modal buttons not found');
            return;
        }
        
        // Confirm button
        confirmBtn.addEventListener('click', () => {
            if (this.currentConfirmResolver) {
                this.currentConfirmResolver(true);
                this.hideConfirmModal();
            }
        });
        
        // Cancel and close buttons
        [...closeButtons, cancelBtn].forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.currentConfirmResolver) {
                    this.currentConfirmResolver(false);
                    this.hideConfirmModal();
                }
            });
        });
        
        // Close on backdrop click
        this.confirmModal.addEventListener('click', (e) => {
            if (e.target === this.confirmModal) {
                if (this.currentConfirmResolver) {
                    this.currentConfirmResolver(false);
                    this.hideConfirmModal();
                }
            }
        });
    }
    
    // Custom prompt function
    customPrompt(message, defaultValue = '', title = 'Enter Information') {
        return new Promise((resolve) => {
            const titleElement = document.getElementById('promptModalTitle');
            const labelElement = document.getElementById('promptLabel');
            const inputElement = document.getElementById('promptInput');
            
            if (!titleElement || !labelElement || !inputElement) {
                console.error('Prompt modal elements not found');
                resolve(null);
                return;
            }
            
            titleElement.textContent = title;
            labelElement.textContent = message;
            inputElement.value = defaultValue;
            inputElement.placeholder = defaultValue || 'Enter value...';
            
            this.currentPromptResolver = resolve;
            this.showPromptModal();
            
            // Focus input after modal animation
            setTimeout(() => {
                inputElement.focus();
                inputElement.select();
            }, 100);
        });
    }
    
    // Custom confirm function
    customConfirm(message, title = 'Confirm Action') {
        return new Promise((resolve) => {
            const titleElement = document.getElementById('confirmModalTitle');
            const messageElement = document.getElementById('confirmMessage');
            
            if (!titleElement || !messageElement) {
                console.error('Confirm modal elements not found');
                resolve(false);
                return;
            }
            
            titleElement.textContent = title;
            messageElement.textContent = message;
            
            this.currentConfirmResolver = resolve;
            this.showConfirmModal();
        });
    }
    
    showPromptModal() {
        if (this.promptModal) {
            this.promptModal.style.display = 'block';
            this.promptModal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    }
    
    hidePromptModal() {
        if (this.promptModal) {
            this.promptModal.classList.remove('show');
            setTimeout(() => {
                this.promptModal.style.display = 'none';
                document.body.style.overflow = '';
            }, 300);
        }
        this.currentPromptResolver = null;
    }
    
    showConfirmModal() {
        if (this.confirmModal) {
            this.confirmModal.style.display = 'block';
            this.confirmModal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    }
    
    hideConfirmModal() {
        if (this.confirmModal) {
            this.confirmModal.classList.remove('show');
            setTimeout(() => {
                this.confirmModal.style.display = 'none';
                document.body.style.overflow = '';
            }, 300);
        }
        this.currentConfirmResolver = null;
    }
}

// === MODAL CONFIGURATION ===
const modalConfig = {
    note: {
        modal: 'noteModal',
        form: 'noteForm',
        title: 'noteModalTitle',
        fields: { content: 'noteContent' }
    },
    strategy: {
        modal: 'strategyModal',
        form: 'strategyForm',
        title: 'strategyModalTitle',
        fields: { title: 'strategyTitle', text: 'strategyDescription' }
    },
    checklist: {
        modal: 'checklistModal',
        form: 'checklistForm',
        title: 'checklistModalTitle',
        fields: { title: 'checklistTitle' }
    },
    trade: {
        modal: 'tradeModal',
        form: 'tradeForm',
        title: 'modalTitle',
        fields: { 
            symbol: 'symbol', 
            entryPrice: 'entryPrice', 
            exitPrice: 'exitPrice', 
            positionSize: 'positionSize', 
            pnl: 'pnl', 
            tradeType: 'tradeType', 
            notes: 'notes' 
        }
    }
};

// === MODAL MANAGEMENT FUNCTIONS ===
function openModal(type, data = null) {
    const config = modalConfig[type];
    if (!config) {
        console.error(`Modal config not found for type: ${type}`);
        return;
    }
    
    // Set editing state
    window.editingItemId = data?.id || null;
    window.editingItemType = type;
    
    const modal = window.utils?.safeGetElement(config.modal);
    const title = window.utils?.safeGetElement(config.title);
    
    if (!modal) {
        console.error(`Modal element not found: ${config.modal}`);
        return;
    }
    
    if (title) {
        title.textContent = `${data ? 'Edit' : 'Add'} ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    }
    
    // Populate fields
    Object.entries(config.fields).forEach(([key, elementId]) => {
        const element = window.utils?.safeGetElement(elementId);
        if (element) {
            element.value = data?.[key] || '';
        }
    });
    
    // Handle trade-specific logic
    if (type === 'trade') {
        if (data) {
            window.selectedDate = new Date(data.date);
            window.selectedImages = data.screenshots || [];
            displayExistingImages();
        } else {
            window.selectedImages = [];
            const imagePreview = window.utils?.safeGetElement('imagePreview');
            if (imagePreview) imagePreview.innerHTML = '';
        }
    }
    
    modal.style.display = 'block';
}

function closeModal(type) {
    const config = modalConfig[type];
    if (!config) return;
    
    const modal = window.utils?.safeGetElement(config.modal);
    const form = window.utils?.safeGetElement(config.form);
    
    if (modal) modal.style.display = 'none';
    if (form) form.reset();
    
    // Clear image data
    window.selectedImages = [];
    const imagePreview = window.utils?.safeGetElement('imagePreview');
    if (imagePreview) imagePreview.innerHTML = '';
    
    window.editingItemId = null;
    window.editingItemType = null;
}

// === IMAGE HANDLING ===
function displayExistingImages() {
    const imagePreview = window.utils?.safeGetElement('imagePreview');
    if (!imagePreview || !window.selectedImages?.length) return;
    
    imagePreview.innerHTML = window.selectedImages.map((img, index) => `
        <div style="position: relative; display: inline-block; margin: 4px;">
            <img src="${img.data}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border);">
            <button onclick="removeImage(${index})" style="position: absolute; top: -8px; right: -8px; background: var(--danger); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px;">×</button>
        </div>
    `).join('');
}

function removeImage(index) {
    if (window.selectedImages) {
        window.selectedImages.splice(index, 1);
        displayExistingImages();
    }
}

function openImageModal(imageSrc) {
    // Create modal if it doesn't exist
    let imageModal = document.getElementById('imageModal');
    if (!imageModal) {
        imageModal = document.createElement('div');
        imageModal.id = 'imageModal';
        imageModal.className = 'modal';
        imageModal.innerHTML = `
            <div class="modal-content" style="max-width: 90vw; max-height: 90vh;">
                <div class="modal-header">
                    <h2 class="modal-title">Trade Screenshot</h2>
                    <button class="close-btn close-modal">&times;</button>
                </div>
                <div style="padding: 20px; text-align: center;">
                    <img id="modalImage" style="max-width: 100%; max-height: 70vh; border-radius: 8px;">
                </div>
            </div>
        `;
        document.body.appendChild(imageModal);
        
        // Add close functionality
        imageModal.addEventListener('click', (e) => {
            if (e.target === imageModal || e.target.classList.contains('close-modal')) {
                imageModal.style.display = 'none';
            }
        });
    }
    
    // Set image and show modal
    const modalImage = document.getElementById('modalImage');
    if (modalImage) {
        modalImage.src = imageSrc;
        imageModal.style.display = 'block';
    }
}

// === DAY TRADES MODAL ===
function openDayTradesModal(date) {
    window.selectedDate = date;
    const dateKey = window.utils?.formatDate(date);
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    
    if (!account || !dateKey) {
        console.error('Cannot open day trades modal: missing account or date');
        return;
    }
    
    const modal = window.utils?.safeGetElement('dayTradesModal');
    const title = window.utils?.safeGetElement('dayTradesModalTitle');
    const pnlElement = window.utils?.safeGetElement('dayTotalPnL');
    const countElement = window.utils?.safeGetElement('dayTradeCount');
    const listContainer = window.utils?.safeGetElement('dayTradesList');
    
    if (!modal) {
        console.error('Day trades modal not found');
        return;
    }
    
    const dayTrades = account.trades ? account.trades.filter(trade => trade.date === dateKey) : [];
    const totalPnL = dayTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    
    if (title) title.textContent = `Trades for ${date.toLocaleDateString()}`;
    
    if (pnlElement) {
        pnlElement.textContent = `Total P&L: ${totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}`;
        pnlElement.className = `day-pnl ${totalPnL >= 0 ? 'profit' : 'loss'}`;
    }
    
    if (countElement) {
        countElement.textContent = `${dayTrades.length} trade${dayTrades.length !== 1 ? 's' : ''}`;
    }
    
    if (listContainer) {
        if (dayTrades.length === 0) {
            listContainer.innerHTML = `
                <div class="day-trades-empty">
                    <h3>No trades for this day</h3>
                    <p>Click "Add New Trade" to add your first trade.</p>
                </div>
            `;
        } else {
            listContainer.innerHTML = dayTrades.map(trade => `
                <div class="day-trade-item">
                    <div class="day-trade-info">
                        <div class="day-trade-symbol">${trade.symbol}</div>
                        <div class="day-trade-details">
                            ${trade.tradeType.toUpperCase()} | Entry: ${trade.entryPrice} | Exit: ${trade.exitPrice}
                            ${trade.notes ? ' | ' + trade.notes.substring(0, 50) + (trade.notes.length > 50 ? '...' : '') : ''}
                            ${trade.screenshots && trade.screenshots.length > 0 ? ` | ${trade.screenshots.length} screenshot(s)` : ''}
                        </div>
                        ${trade.screenshots && trade.screenshots.length > 0 ? `
                            <div class="trade-screenshots" style="margin-top: 8px;">
                                ${trade.screenshots.map(img => `
                                    <img src="${img.data}" onclick="openImageModal('${img.data}')" 
                                         style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px; margin-right: 8px; cursor: pointer; border: 1px solid var(--border);">
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    <div class="day-trade-pnl ${trade.pnl >= 0 ? 'profit' : 'loss'}">
                        ${trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                    </div>
                </div>
            `).join('');
        }
    }
    
    modal.style.display = 'block';
}

// === EXPOSE GLOBALLY ===
window.CustomModalSystem = CustomModalSystem;
window.modalConfig = modalConfig;
window.openModal = openModal;
window.closeModal = closeModal;
window.displayExistingImages = displayExistingImages;
window.removeImage = removeImage;
window.openImageModal = openImageModal;
window.openDayTradesModal = openDayTradesModal;

console.log('Modals module loaded and exposed globally');