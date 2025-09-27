// === FIXED UI.JS - PROPER GLOBAL FUNCTION EXPOSURE ===

// === MOBILE MENU FUNCTIONALITY ===
function setupMobileMenu() {
    console.log('Setting up mobile menu...');
    
    let mobileToggle = document.getElementById('mobileMenuToggle');
    let sidebarOverlay = document.getElementById('sidebarOverlay');
    const sidebar = document.getElementById('sidebar');
    
    // Create mobile toggle button if it doesn't exist
    if (!mobileToggle) {
        mobileToggle = document.createElement('button');
        mobileToggle.id = 'mobileMenuToggle';
        mobileToggle.className = 'mobile-menu-toggle';
        mobileToggle.innerHTML = '☰';
        mobileToggle.setAttribute('aria-label', 'Toggle mobile menu');
        document.body.appendChild(mobileToggle);
        console.log('Created mobile toggle button');
    }
    
    // Create sidebar overlay if it doesn't exist
    if (!sidebarOverlay) {
        sidebarOverlay = document.createElement('div');
        sidebarOverlay.id = 'sidebarOverlay';
        sidebarOverlay.className = 'sidebar-overlay';
        document.body.appendChild(sidebarOverlay);
        console.log('Created sidebar overlay');
    }
    
    // Remove existing event listeners to prevent duplicates
    const newMobileToggle = mobileToggle.cloneNode(true);
    mobileToggle.parentNode.replaceChild(newMobileToggle, mobileToggle);
    mobileToggle = newMobileToggle;
    
    const newSidebarOverlay = sidebarOverlay.cloneNode(true);
    sidebarOverlay.parentNode.replaceChild(newSidebarOverlay, sidebarOverlay);
    sidebarOverlay = newSidebarOverlay;
    
    // Mobile toggle click handler
    mobileToggle.addEventListener('click', function(e) {
        e.preventDefault();
        console.log('Mobile toggle clicked');
        
        if (sidebar) {
            const isOpen = sidebar.classList.contains('mobile-open');
            
            if (isOpen) {
                sidebar.classList.remove('mobile-open');
                sidebarOverlay.classList.remove('show');
                console.log('Mobile menu closed');
            } else {
                sidebar.classList.add('mobile-open');
                sidebarOverlay.classList.add('show');
                console.log('Mobile menu opened');
            }
        }
    });
    
    // Sidebar overlay click handler
    sidebarOverlay.addEventListener('click', function(e) {
        e.preventDefault();
        console.log('Overlay clicked, closing menu');
        
        if (sidebar) {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('show');
        }
    });
    
    // Close mobile menu when clicking on navigation items
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                console.log('Nav item clicked, closing mobile menu');
                if (sidebar) {
                    sidebar.classList.remove('mobile-open');
                    sidebarOverlay.classList.remove('show');
                }
            }
        });
    });
    
    // Handle window resize
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function() {
            if (window.innerWidth > 768) {
                if (sidebar) {
                    sidebar.classList.remove('mobile-open');
                    sidebarOverlay.classList.remove('show');
                }
                console.log('Switched to desktop, mobile menu closed');
            }
        }, 250);
    });
    
    console.log('Mobile menu setup complete');
}

function checkMobileMenuVisibility() {
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.getElementById('sidebar');
    
    if (window.innerWidth <= 768) {
        if (mobileToggle) mobileToggle.style.display = 'block';
        console.log('Mobile view activated');
    } else {
        if (mobileToggle) mobileToggle.style.display = 'none';
        if (sidebar) {
            sidebar.classList.remove('mobile-open');
            const overlay = document.getElementById('sidebarOverlay');
            if (overlay) overlay.classList.remove('show');
        }
        console.log('Desktop view activated');
    }
}

// === IMAGE HANDLING ===
function setupImageUpload() {
    const imageUpload = window.utils?.safeGetElement('imageUpload');
    const imageInput = window.utils?.safeGetElement('imageInput');
    
    if (imageUpload && imageInput) {
        imageUpload.addEventListener('click', () => {
            imageInput.click();
        });
        
        imageInput.addEventListener('change', handleImageSelection);
    }
}

function setupClipboardPaste() {
    document.addEventListener('paste', (e) => {
        const tradeModal = document.getElementById('tradeModal');
        if (!tradeModal || tradeModal.style.display !== 'block') {
            return;
        }
        
        const items = e.clipboardData.items;
        
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                e.preventDefault();
                
                const file = items[i].getAsFile();
                const reader = new FileReader();
                
                reader.onload = (event) => {
                    if (!window.selectedImages) window.selectedImages = [];
                    
                    window.selectedImages.push({
                        name: `pasted-image-${Date.now()}.png`,
                        data: event.target.result,
                        type: file.type
                    });
                    
                    if (window.displayExistingImages) {
                        window.displayExistingImages();
                    }
                    
                    if (window.utils) {
                        window.utils.showMessage('Image pasted successfully!');
                    }
                };
                
                reader.readAsDataURL(file);
                break;
            }
        }
    });
}

function handleImageSelection(event) {
    const files = Array.from(event.target.files);
    const imagePreview = window.utils?.safeGetElement('imagePreview');
    
    if (!imagePreview) return;
    
    // Initialize selectedImages if not exists
    if (!window.selectedImages) window.selectedImages = [];
    
    // Clear previous selections
    window.selectedImages = [];
    imagePreview.innerHTML = '';
    
    files.forEach((file, index) => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                window.selectedImages.push({
                    name: file.name,
                    data: e.target.result,
                    type: file.type
                });
                
                // Create preview
                const imgContainer = document.createElement('div');
                imgContainer.style.cssText = 'position: relative; display: inline-block; margin: 4px;';
                
                const img = document.createElement('img');
                img.src = e.target.result;
                img.style.cssText = 'width: 100px; height: 100px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border);';
                
                const removeBtn = document.createElement('button');
                removeBtn.innerHTML = '×';
                removeBtn.style.cssText = 'position: absolute; top: -8px; right: -8px; background: var(--danger); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px; display: flex; align-items: center; justify-content: center;';
                removeBtn.onclick = (e) => {
                    e.preventDefault();
                    window.selectedImages.splice(index, 1);
                    imgContainer.remove();
                };
                
                imgContainer.appendChild(img);
                imgContainer.appendChild(removeBtn);
                imagePreview.appendChild(imgContainer);
            };
            reader.readAsDataURL(file);
        }
    });
}

// === DATA LOADING FUNCTIONS ===
function loadAllData() {
    console.log('Loading all UI data...');
    
    loadJournalNotes();
    loadStrategies();
    loadChecklists();
    loadTradeLog();
    updateCurrentBalance();
    updateQuickStats();
    updateMonthlyOverview();
}

function loadJournalNotes() {
    const container = window.utils?.safeGetElement('journalNotes');
    if (!container) return;
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    if (!account.journalNotes?.length) {
        container.innerHTML = '<div class="empty-state"><h3>No notes yet</h3><p>Click "Add Note" to start journaling.</p></div>';
        return;
    }
    
    container.innerHTML = account.journalNotes.map(note => `
        <div class="note-card">
            <div class="note-header">
                <div class="note-date">${new Date(note.date).toLocaleString()}</div>
                <div class="note-actions">
                    <button class="btn btn-secondary btn-small edit-btn" data-type="note" data-id="${note.id}">Edit</button>
                    <button class="btn btn-danger btn-small delete-btn" data-type="note" data-id="${note.id}">Delete</button>
                </div>
            </div>
            <div class="note-content">${note.text.replace(/\n/g, '<br>')}</div>
        </div>
    `).join('');
}

function loadStrategies() {
    const container = window.utils?.safeGetElement('strategiesContainer');
    if (!container) return;
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    if (!account.strategies?.length) {
        container.innerHTML = '<div class="empty-state"><h3>No strategies yet</h3><p>Click "Add Strategy" to document your trading strategies.</p></div>';
        return;
    }
    
    container.innerHTML = account.strategies.map(strategy => `
        <div class="note-card">
            <div class="note-header">
                <div class="note-title">${strategy.title}</div>
                <div class="note-actions">
                    <button class="btn btn-secondary btn-small edit-btn" data-type="strategy" data-id="${strategy.id}">Edit</button>
                    <button class="btn btn-danger btn-small delete-btn" data-type="strategy" data-id="${strategy.id}">Delete</button>
                </div>
            </div>
            <div class="note-date">${new Date(strategy.date).toLocaleString()}</div>
            <div class="note-content">${strategy.text.replace(/\n/g, '<br>')}</div>
        </div>
    `).join('');
}

function loadChecklists() {
    const container = window.utils?.safeGetElement('checklistsContainer');
    if (!container) return;
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    if (!account.checklists?.length) {
        container.innerHTML = '<div class="empty-state"><h3>No checklists yet</h3><p>Click "Add Checklist" to create your trading checklists.</p></div>';
        return;
    }
    
    container.innerHTML = account.checklists.map(checklist => `
        <div class="checklist-card">
            <div class="checklist-header">
                <div class="checklist-title">${checklist.title}</div>
                <div class="checklist-actions">
                    <button class="btn btn-secondary btn-small add-btn" data-type="checklistItem" data-checklist-id="${checklist.id}">+ Add Item</button>
                    <button class="btn btn-secondary btn-small edit-btn" data-type="checklist" data-id="${checklist.id}">Edit</button>
                    <button class="btn btn-danger btn-small delete-btn" data-type="checklist" data-id="${checklist.id}">Delete</button>
                </div>
            </div>
            <div class="checklist-items">
                ${checklist.items.map(item => `
                    <div class="checklist-item ${item.completed ? 'completed' : ''}">
                        <input type="checkbox" ${item.completed ? 'checked' : ''} onchange="toggleChecklistItem(${checklist.id}, ${item.id})">
                        <label onclick="toggleChecklistItem(${checklist.id}, ${item.id})">${item.text}</label>
                        <div class="checklist-item-actions">
                            <button class="btn btn-secondary btn-small edit-btn" data-type="checklistItem" data-id="${item.id}">Edit</button>
                            <button class="btn btn-danger btn-small delete-btn" data-type="checklistItem" data-id="${item.id}">Delete</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function loadTradeLog() {
    const container = window.utils?.safeGetElement('tradeLogBody');
    const countElement = window.utils?.safeGetElement('tradeCount');
    if (!container) return;
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    if (!account.trades?.length) {
        container.innerHTML = '<div class="empty-state"><h3>No trades yet</h3><p>Click "Add Trade" to start logging your trades.</p></div>';
        if (countElement) countElement.textContent = '0';
        return;
    }
    
    if (countElement) countElement.textContent = account.trades.length;
    
    container.innerHTML = account.trades.map(trade => `
        <div class="trade-row">
            <div class="trade-info">
                <div class="trade-symbol">${trade.symbol}</div>
                <div class="trade-details">
                    ${trade.tradeType.toUpperCase()} | Entry: ${trade.entryPrice} | Exit: ${trade.exitPrice} | ${new Date(trade.date).toLocaleDateString()}
                    ${trade.screenshots && trade.screenshots.length > 0 ? ` | ${trade.screenshots.length} screenshot(s)` : ''}
                </div>
                ${trade.screenshots && trade.screenshots.length > 0 ? `
                    <div class="trade-screenshots" style="margin-top: 8px;">
                        ${trade.screenshots.map(img => `
                            <img src="${img.data}" onclick="openImageModal('${img.data}')" 
                                 style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px; margin-right: 8px; cursor: pointer; border: 1px solid var(--border);">
                        `).join('')}
                    </div>
                ` : ''}
            </div>
            <div class="trade-pnl ${trade.pnl >= 0 ? 'profit' : 'loss'}">
                ${trade.pnl >= 0 ? '+' : ''}$${trade.pnl.toFixed(2)}
            </div>
            <div class="trade-actions">
                <button class="btn btn-secondary btn-small edit-btn" data-type="trade" data-id="${trade.id}">Edit</button>
                <button class="btn btn-danger btn-small delete-btn" data-type="trade" data-id="${trade.id}">Delete</button>
            </div>
        </div>
    `).join('');
}

// === BALANCE AND STATS FUNCTIONS ===
function updateAccountSwitcher() {
    const currentAccountNameEl = window.utils?.safeGetElement('currentAccountName');
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    
    if (currentAccountNameEl && account) {
        currentAccountNameEl.textContent = account.name || 'Unnamed Account';
    }
}

function updateCurrentBalance() {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const initialBalance = account.initialBalance || 0;
    const totalPnL = Object.values(account.tradeData || {}).reduce((sum, dayData) => sum + (dayData.profit || 0), 0);
    const currentBalance = initialBalance + totalPnL;
    
    // Update balance display elements
    const initialEl = window.utils?.safeGetElement('balanceDisplay');
    const pnlEl = window.utils?.safeGetElement('pnlDisplay');
    const currentEl = window.utils?.safeGetElement('currentBalanceDisplay');
    
    if (initialEl) initialEl.textContent = `${initialBalance.toFixed(2)}`;
    if (pnlEl) {
        pnlEl.textContent = `${totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}`;
        pnlEl.style.color = totalPnL >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    if (currentEl) {
        currentEl.textContent = `${currentBalance.toFixed(2)}`;
        currentEl.style.color = currentBalance >= initialBalance ? 'var(--success)' : 'var(--danger)';
    }
}

function updateQuickStats() {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const trades = account.trades || [];
    
    // Total trades
    const totalTrades = trades.length;
    const totalTradesEl = document.getElementById('totalTradesCount');
    if (totalTradesEl) totalTradesEl.textContent = totalTrades;
    
    // Win rate
    const winningTrades = trades.filter(trade => trade.pnl > 0).length;
    const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : 0;
    const winRateEl = document.getElementById('winRate');
    if (winRateEl) winRateEl.textContent = `${winRate}%`;
    
    // Total P&L
    const totalPnL = trades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const totalPnLEl = document.getElementById('totalPnL');
    if (totalPnLEl) {
        totalPnLEl.textContent = `${totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}`;
        totalPnLEl.style.color = totalPnL >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    
    // Best day
    const dailyPnL = {};
    trades.forEach(trade => {
        if (!dailyPnL[trade.date]) dailyPnL[trade.date] = 0;
        dailyPnL[trade.date] += trade.pnl || 0;
    });
    
    const bestDayPnL = Object.keys(dailyPnL).length > 0 ? Math.max(...Object.values(dailyPnL)) : 0;
    const bestDayEl = document.getElementById('bestDay');
    if (bestDayEl) {
        bestDayEl.textContent = `${bestDayPnL >= 0 ? '+' : ''}${bestDayPnL.toFixed(2)}`;
        bestDayEl.style.color = bestDayPnL >= 0 ? 'var(--success)' : 'var(--danger)';
    }
}

function updateMonthlyOverview() {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const trades = account.trades || [];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // This month
    const thisMonthTrades = trades.filter(trade => {
        const tradeDate = new Date(trade.date);
        return tradeDate.getMonth() === currentMonth && tradeDate.getFullYear() === currentYear;
    });
    const thisMonthPnL = thisMonthTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    
    const thisMonthPnLEl = document.getElementById('thisMonthPnL');
    const thisMonthTradesEl = document.getElementById('thisMonthTrades');
    
    if (thisMonthPnLEl) {
        thisMonthPnLEl.textContent = `${thisMonthPnL >= 0 ? '+' : ''}${thisMonthPnL.toFixed(2)}`;
        thisMonthPnLEl.style.color = thisMonthPnL >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    if (thisMonthTradesEl) {
        thisMonthTradesEl.textContent = `${thisMonthTrades.length} trades`;
    }
    
    // Last month
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    const lastMonthTrades = trades.filter(trade => {
        const tradeDate = new Date(trade.date);
        return tradeDate.getMonth() === lastMonth && tradeDate.getFullYear() === lastMonthYear;
    });
    const lastMonthPnL = lastMonthTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    
    const lastMonthPnLEl = document.getElementById('lastMonthPnL');
    const lastMonthTradesEl = document.getElementById('lastMonthTrades');
    
    if (lastMonthPnLEl) {
        lastMonthPnLEl.textContent = `${lastMonthPnL >= 0 ? '+' : ''}${lastMonthPnL.toFixed(2)}`;
        lastMonthPnLEl.style.color = lastMonthPnL >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    if (lastMonthTradesEl) {
        lastMonthTradesEl.textContent = `${lastMonthTrades.length} trades`;
    }
    
    // Best month
    const monthlyData = {};
    trades.forEach(trade => {
        const tradeDate = new Date(trade.date);
        const monthKey = `${tradeDate.getFullYear()}-${tradeDate.getMonth()}`;
        const monthName = tradeDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { pnl: 0, trades: 0, name: monthName };
        }
        monthlyData[monthKey].pnl += trade.pnl || 0;
        monthlyData[monthKey].trades += 1;
    });
    
    let bestMonth = { pnl: 0, trades: 0, name: 'No data' };
    Object.values(monthlyData).forEach(month => {
        if (month.pnl > bestMonth.pnl) {
            bestMonth = month;
        }
    });
    
    const bestMonthPnLEl = document.getElementById('bestMonthPnL');
    const bestMonthTradesEl = document.getElementById('bestMonthTrades');
    
    if (bestMonthPnLEl) {
        bestMonthPnLEl.textContent = `${bestMonth.pnl >= 0 ? '+' : ''}${bestMonth.pnl.toFixed(2)}`;
        bestMonthPnLEl.style.color = bestMonth.pnl >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    if (bestMonthTradesEl) {
        bestMonthTradesEl.textContent = `${bestMonth.trades} trades`;
    }
}

// === ACCOUNT MANAGEMENT ===
function updateAccountDropdown() {
    const dropdown = document.getElementById('accountDropdownContent');
    if (!dropdown || !window.accounts) return;
    
    dropdown.innerHTML = Object.entries(window.accounts).map(([id, account]) => 
        `<div class="dropdown-item" onclick="switchAccount('${id}')">
            ${account.name || 'Unnamed Account'}
        </div>`
    ).join('');
}

function switchAccount(accountId) {
    if (window.accounts && window.accounts[accountId]) {
        window.currentAccountId = accountId;
        updateAccountSwitcher();
        updateCurrentBalance();
        loadSettingsAccountData();
        
        if (window.generateCalendar) window.generateCalendar();
        
        loadAllData();
        
        // Close dropdowns
        document.querySelectorAll('.dropdown-content').forEach(d => d.classList.remove('show'));
        
        if (window.utils) {
            window.utils.showMessage('Account switched successfully');
        }
    }
}

function loadSettingsAccountData() {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const nameInput = window.utils?.safeGetElement('settingsAccountName');
    const balanceInput = window.utils?.safeGetElement('settingsInitialBalance');
    
    if (nameInput) nameInput.value = account.name || '';
    if (balanceInput) balanceInput.value = account.initialBalance || '';
    
    loadSettingsAccountsList();
}

function loadSettingsAccountsList() {
    const container = window.utils?.safeGetElement('settingsAccountsList');
    if (!container || !window.accounts) return;
    
    container.innerHTML = Object.entries(window.accounts).map(([id, account]) => `
        <div class="account-list-item">
            <div class="account-list-info">
                <div class="account-list-name">${account.name || 'Unnamed Account'}</div>
                <div class="account-list-balance">Balance: ${(account.initialBalance || 0).toFixed(2)}</div>
            </div>
            <div class="account-list-actions">
                <button class="btn btn-secondary btn-small" onclick="switchAccount('${id}')">Select</button>
                <button class="btn btn-danger btn-small" onclick="deleteAccount('${id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

async function saveAccountSettings() {
    const nameInput = window.utils?.safeGetElement('settingsAccountName');
    const balanceInput = window.utils?.safeGetElement('settingsInitialBalance');
    
    const newName = nameInput?.value?.trim();
    const newBalance = parseFloat(balanceInput?.value) || 0;
    
    if (!newName) {
        if (window.utils) {
            window.utils.showMessage('Account name is required', 'error');
        }
        return;
    }
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    account.name = newName;
    account.initialBalance = newBalance;
    
    // Save to database if available
    if (window.currentUser && window.currentAccountId !== 'demo' && window.DatabaseService) {
        const result = await window.DatabaseService.save('trading_accounts', {
            id: window.currentAccountId,
            user_id: window.currentUser.id,
            name: newName,
            initial_balance: newBalance,
            is_active: true
        }, true);
        
        if (!result) {
            if (window.utils) {
                window.utils.showMessage('Failed to save account settings', 'error');
            }
            return;
        }
    }
    
    updateAccountSwitcher();
    updateCurrentBalance();
    loadSettingsAccountsList();
    
    if (window.utils) {
        window.utils.showMessage('Account settings saved successfully');
    }
}

// === UTILITY FUNCTIONS ===
function toggleDropdown(dropdownId) {
    // Close all other dropdowns
    document.querySelectorAll('.dropdown-content').forEach(dropdown => {
        if (dropdown.parentElement.id !== dropdownId) {
            dropdown.classList.remove('show');
        }
    });
    
    // Toggle the target dropdown
    const dropdown = document.getElementById(dropdownId)?.querySelector('.dropdown-content');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

async function toggleChecklistItem(checklistId, itemId) {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const checklist = account.checklists?.find(c => c.id == checklistId);
    if (!checklist) return;
    
    const item = checklist.items?.find(i => i.id == itemId);
    if (!item) return;
    
    item.completed = !item.completed;
    
    // Update database if available
    if (window.currentUser && window.currentAccountId !== 'demo' && window.DatabaseService) {
        await window.DatabaseService.save('checklist_items', {
            id: itemId,
            is_completed: item.completed
        }, true);
    }
    
    loadChecklists();
}

// === EXPOSE GLOBALLY ===
window.setupMobileMenu = setupMobileMenu;
window.checkMobileMenuVisibility = checkMobileMenuVisibility;
window.setupImageUpload = setupImageUpload;
window.setupClipboardPaste = setupClipboardPaste;
window.handleImageSelection = handleImageSelection;
window.loadAllData = loadAllData;
window.loadJournalNotes = loadJournalNotes;
window.loadStrategies = loadStrategies;
window.loadChecklists = loadChecklists;
window.loadTradeLog = loadTradeLog;
window.updateAccountSwitcher = updateAccountSwitcher;
window.updateCurrentBalance = updateCurrentBalance;
window.updateQuickStats = updateQuickStats;
window.updateMonthlyOverview = updateMonthlyOverview;
window.updateAccountDropdown = updateAccountDropdown;
window.switchAccount = switchAccount;
window.loadSettingsAccountData = loadSettingsAccountData;
window.loadSettingsAccountsList = loadSettingsAccountsList;
window.saveAccountSettings = saveAccountSettings;
window.toggleDropdown = toggleDropdown;
window.toggleChecklistItem = toggleChecklistItem;

console.log('UI module loaded and exposed globally');