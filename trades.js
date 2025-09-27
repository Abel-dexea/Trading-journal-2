// === FIXED TRADES.JS - WITH GLOBAL EXPOSURE ===

async function saveItem(type) {
    const config = window.modalConfig?.[type];
    if (!config) {
        console.error(`Modal config not found for type: ${type}`);
        return;
    }
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) {
        console.error('No current account available');
        return;
    }
    
    const formData = {};
    
    // Collect form data
    Object.entries(config.fields).forEach(([key, elementId]) => {
        const element = window.utils?.safeGetElement(elementId);
        if (element) formData[key] = element.value?.trim() || '';
    });
    
    // Validate required fields
    if (!formData.content && !formData.title && !formData.symbol) {
        console.warn('Missing required form data');
        return;
    }
    
    try {
        let dbData = {};
        let localData = {};
        let dateKey = null;
        
        // Prepare data based on type
        switch (type) {
            case 'note':
                dbData = {
                    id: window.editingItemId || undefined,
                    user_id: window.currentUser?.id,
                    title: formData.content.substring(0, 50) + '...',
                    content: formData.content,
                    note_date: new Date().toISOString().split('T')[0],
                    created_at: new Date().toISOString()
                };
                localData = { 
                    id: dbData.id, 
                    text: formData.content, 
                    date: dbData.created_at 
                };
                break;
                
            case 'strategy':
                dbData = {
                    id: window.editingItemId || undefined,
                    user_id: window.currentUser?.id,
                    title: formData.title,
                    description: formData.text,
                    created_at: new Date().toISOString()
                };
                localData = { 
                    id: dbData.id, 
                    title: formData.title, 
                    text: formData.text, 
                    date: dbData.created_at 
                };
                break;
                
            case 'trade':
                if (!window.selectedDate) {
                    window.selectedDate = new Date();
                }
                
                dateKey = window.utils?.formatDate(window.selectedDate);
                const pnlValue = parseFloat(formData.pnl);
                const safePnL = (!formData.pnl || isNaN(pnlValue)) ? 0 : pnlValue;
                
                dbData = {
                    id: window.editingItemId || undefined,
                    user_id: window.currentUser?.id,
                    account_id: window.currentAccountId,
                    symbol: formData.symbol,
                    entry_price: parseFloat(formData.entryPrice) || 0,
                    exit_price: parseFloat(formData.exitPrice) || 0,
                    position_size: parseFloat(formData.positionSize) || 0,
                    pnl: safePnL,
                    trade_type: formData.tradeType || 'long',
                    notes: formData.notes || '',
                    screenshots: JSON.stringify(window.selectedImages || []),
                    trade_date: dateKey,
                    created_at: new Date().toISOString()
                };
                localData = {
                    id: dbData.id, 
                    symbol: formData.symbol, 
                    entryPrice: dbData.entry_price,
                    exitPrice: dbData.exit_price, 
                    positionSize: dbData.position_size,
                    pnl: safePnL, 
                    tradeType: formData.tradeType || 'long', 
                    notes: formData.notes || '', 
                    date: dateKey, 
                    screenshots: window.selectedImages || []
                };
                break;
                
            case 'checklist':
                dbData = {
                    id: window.editingItemId || undefined,
                    user_id: window.currentUser?.id,
                    title: formData.title,
                    created_at: new Date().toISOString()
                };
                localData = { 
                    id: dbData.id, 
                    title: formData.title, 
                    items: [] 
                };
                break;
        }
        
        // Save to database
        if (window.currentUser && window.currentAccountId !== 'demo') {
            const tableMap = {
                note: 'journal_notes',
                strategy: 'strategies',
                trade: 'trades',
                checklist: 'checklists'
            };
            
            if (window.DatabaseService) {
                const result = await window.DatabaseService.save(tableMap[type], dbData, !!window.editingItemId);
                if (!result) {
                    if (window.utils) {
                        window.utils.showMessage(`Failed to save ${type}`, 'error');
                    }
                    return;
                }
                localData.id = result.id;
                
                // For trades, also update daily_summaries
                if (type === 'trade') {
                    const pnl = parseFloat(formData.pnl) || 0;
                    await updateDailySummary(dateKey, pnl, window.editingItemId ? 0 : 1);
                }
            }
        }
        
        // Update local data
        const arrayMap = {
            note: 'journalNotes',
            strategy: 'strategies',
            trade: 'trades',
            checklist: 'checklists'
        };
        
        const arrayName = arrayMap[type];
        
        if (window.editingItemId) {
            const index = account[arrayName].findIndex(item => item.id == window.editingItemId);
            if (index !== -1) account[arrayName][index] = localData;
        } else {
            if (!account[arrayName]) account[arrayName] = [];
            account[arrayName].unshift(localData);
        }
        
        // Update trade data for calendar
        if (type === 'trade') {
            const dateKey = window.utils?.formatDate(window.selectedDate);
            if (account.tradeData[dateKey]) {
                if (window.editingItemId) {
                    // Handle edit - need to recalculate
                    const dayTrades = account.trades.filter(t => t.date === dateKey);
                    account.tradeData[dateKey] = {
                        profit: dayTrades.reduce((sum, t) => sum + (t.pnl || 0), 0),
                        trades: dayTrades.length
                    };
                } else {
                    account.tradeData[dateKey].profit += localData.pnl;
                    account.tradeData[dateKey].trades += 1;
                }
            } else {
                account.tradeData[dateKey] = { profit: localData.pnl, trades: 1 };
            }
        }
        
        if (window.utils) {
            window.utils.showMessage(`${type.charAt(0).toUpperCase() + type.slice(1)} saved successfully`);
        }
        
        if (window.closeModal) window.closeModal(type);
        if (window.loadAllData) window.loadAllData();
        if (type === 'trade' && window.generateCalendar) window.generateCalendar();
        
    } catch (error) {
        console.error(`Error saving ${type}:`, error);
        if (window.utils) {
            window.utils.showMessage(`Failed to save ${type}: ${error.message}`, 'error');
        }
    }
    
    // Maintain data consistency for trades
    if (type === 'trade') {
        setTimeout(() => {
            const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
            if (account && window.dataConsistencyManager) {
                const rebuiltData = window.dataConsistencyManager.rebuildTradeDataFromTrades(account);
                account.tradeData = rebuiltData;
                if (window.generateCalendar) window.generateCalendar();
                if (window.updateCurrentBalance) window.updateCurrentBalance();
            }
        }, 100);
    }
}

// Generic delete function
async function deleteItem(type, id) {
    if (!window.modalSystem) {
        if (window.utils) {
            window.utils.showMessage('Modal system not initialized', 'error');
        }
        return;
    }
    
    try {
        const confirmed = await window.modalSystem.customConfirm(
            `Are you sure you want to delete this ${type}?`,
            `Delete ${type.charAt(0).toUpperCase() + type.slice(1)}`
        );
        
        if (!confirmed) {
            return; // User cancelled
        }
        
        const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
        if (!account) return;
        
        // Delete from database
        if (window.currentUser && window.currentAccountId !== 'demo') {
            const tableMap = {
                note: 'journal_notes',
                strategy: 'strategies',
                trade: 'trades',
                checklist: 'checklists'
            };
            
            if (window.DatabaseService) {
                const success = await window.DatabaseService.delete(tableMap[type], id);
                if (!success) {
                    if (window.utils) {
                        window.utils.showMessage(`Failed to delete ${type}`, 'error');
                    }
                    return;
                }
            }
        }
        
        // Update local data
        const arrayMap = {
            note: 'journalNotes',
            strategy: 'strategies',
            trade: 'trades',
            checklist: 'checklists'
        };
        
        const arrayName = arrayMap[type];
        const item = account[arrayName].find(item => item.id == id);
        account[arrayName] = account[arrayName].filter(item => item.id != id);
        
        // Update trade data for calendar
        if (type === 'trade' && item) {
            const dateKey = item.date;
            if (account.tradeData[dateKey]) {
                account.tradeData[dateKey].profit -= item.pnl || 0;
                account.tradeData[dateKey].trades -= 1;
                
                if (account.tradeData[dateKey].trades <= 0) {
                    delete account.tradeData[dateKey];
                }
            }
        }
        
        if (window.utils) {
            window.utils.showMessage(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully`);
        }
        
        if (window.loadAllData) window.loadAllData();
        if (type === 'trade' && window.generateCalendar) window.generateCalendar();
        
    } catch (error) {
        console.error(`Error deleting ${type}:`, error);
        if (window.utils) {
            window.utils.showMessage(`Failed to delete ${type}: ${error.message}`, 'error');
        }
    }
}

// Update daily summary for trades
async function updateDailySummary(dateKey, pnl, tradeCountChange) {
    if (!window.currentUser || window.currentAccountId === 'demo' || !window.supabase) return;
    
    try {
        const { data: existing } = await window.supabase
            .from('daily_summaries')
            .select('*')
            .eq('user_id', window.currentUser.id)
            .eq('account_id', window.currentAccountId)
            .eq('trade_date', dateKey)
            .single();
        
        if (existing) {
            await window.supabase
                .from('daily_summaries')
                .update({
                    total_pnl: existing.total_pnl + pnl,
                    trade_count: existing.trade_count + tradeCountChange
                })
                .eq('id', existing.id);
        } else {
            await window.supabase
                .from('daily_summaries')
                .insert({
                    user_id: window.currentUser.id,
                    account_id: window.currentAccountId,
                    trade_date: dateKey,
                    total_pnl: pnl,
                    trade_count: Math.max(0, tradeCountChange)
                });
        }
    } catch (error) {
        console.error('Error updating daily summary:', error);
    }
}

// === CSV IMPORT/EXPORT FUNCTIONALITY ===

// CSV Import Handler - connects the existing button to functionality
function setupCSVImport() {
    console.log('Setting up CSV import/export handlers...');
    
    // Find buttons by scanning all buttons for text content
    const allButtons = document.querySelectorAll('.btn');
    let importFound = false;
    let exportFound = false;
    
    allButtons.forEach((button, index) => {
        const text = button.textContent.trim();
        
        if (text === 'Import CSV') {
            console.log(`Found Import CSV button at index ${index}:`, button);
            button.onclick = (e) => {
                e.preventDefault();
                console.log('Import CSV clicked');
                openCSVImportModal();
            };
            importFound = true;
        }
        
        if (text === 'Export CSV') {
            console.log(`Found Export CSV button at index ${index}:`, button);
            button.onclick = (e) => {
                e.preventDefault();
                console.log('Export CSV clicked');
                exportTradesToCSV();
            };
            exportFound = true;
        }
    });
    
    console.log('CSV setup complete. Import found:', importFound, 'Export found:', exportFound);
}

function exportTradesToCSV() {
    console.log('Exporting trades to CSV...');
    
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const trades = account.trades || [];
    
    if (trades.length === 0) {
        if (window.utils) {
            window.utils.showMessage('No trades to export', 'error');
        }
        return;
    }
    
    // Create CSV header
    const headers = ['Date', 'Symbol', 'Type', 'Entry Price', 'Exit Price', 'Position Size', 'P&L', 'Notes'];
    
    // Convert trades to CSV rows
    const csvRows = [headers.join(',')];
    
    trades.forEach(trade => {
        const row = [
            trade.date || '',
            trade.symbol || '',
            trade.tradeType || 'long',
            trade.entryPrice || 0,
            trade.exitPrice || 0,
            trade.positionSize || 0,
            trade.pnl || 0,
            `"${(trade.notes || '').replace(/"/g, '""')}"` // Escape quotes
        ];
        csvRows.push(row.join(','));
    });
    
    // Create and download file
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-journal-${account.name.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    if (window.utils) {
        window.utils.showMessage(`Exported ${trades.length} trades to CSV`);
    }
    console.log(`Successfully exported ${trades.length} trades`);
}

// Open CSV Import Modal
function openCSVImportModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="modal-title">Import CSV File</h2>
                <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div style="padding: 28px;">
                <div class="form-group">
                    <label class="form-label">Select CSV File</label>
                    <input type="file" accept=".csv" class="form-input" id="csvFileInput">
                    <div style="margin-top: 8px; font-size: 12px; color: var(--muted);">
                        Supported format: Broker CSV exports with columns: Symbol, Qty, BuyPrice, BuyTime, Duration, SellTime, SellPrice, P&L
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Import to Account</label>
                    <div style="display: flex; gap: 12px; align-items: center;">
                        <select class="form-input" id="importAccountSelect" style="flex: 1;">
                            <option value="current">Current Account (${window.getCurrentAccount ? window.getCurrentAccount().name : 'Unknown'})</option>
                            <option value="new">Create New Account</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group" id="newAccountNameGroup" style="display: none;">
                    <label class="form-label">New Account Name</label>
                    <input type="text" class="form-input" id="newAccountName" placeholder="e.g., Broker Account - January 2025">
                </div>
                
                <div id="csvPreview" style="margin-top: 20px; display: none;">
                    <h4>Preview (First 5 rows):</h4>
                    <div id="csvPreviewContent"></div>
                </div>
                
                <div style="margin-top: 30px; display: flex; gap: 12px;">
                    <button class="btn btn-primary" onclick="processCsvImport()" id="importButton" disabled>Import Trades</button>
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Setup file input handler
    const fileInput = document.getElementById('csvFileInput');
    const accountSelect = document.getElementById('importAccountSelect');
    const newAccountGroup = document.getElementById('newAccountNameGroup');
    
    fileInput.addEventListener('change', handleCsvFile);
    accountSelect.addEventListener('change', (e) => {
        if (e.target.value === 'new') {
            newAccountGroup.style.display = 'block';
        } else {
            newAccountGroup.style.display = 'none';
        }
    });
}

// Handle CSV file selection and preview
async function handleCsvFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        const text = await file.text();
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length < 2) {
            if (window.utils) {
                window.utils.showMessage('CSV file appears to be empty or invalid', 'error');
            }
            return;
        }
        
        // Show preview
        const preview = document.getElementById('csvPreview');
        const previewContent = document.getElementById('csvPreviewContent');
        
        const previewLines = lines.slice(0, 6); // Header + 5 data rows
        previewContent.innerHTML = `
            <div style="overflow-x: auto; font-family: monospace; font-size: 12px; background: var(--surface-2); padding: 12px; border-radius: 8px;">
                ${previewLines.map(line => `<div>${line}</div>`).join('')}
            </div>
        `;
        
        preview.style.display = 'block';
        document.getElementById('importButton').disabled = false;
        
        // Store file content for processing
        window.csvData = text;
        
    } catch (error) {
        console.error('Error reading CSV file:', error);
        if (window.utils) {
            window.utils.showMessage('Error reading CSV file: ' + error.message, 'error');
        }
    }
}

// Process CSV Import
async function processCsvImport() {
    if (!window.csvData) {
        if (window.utils) {
            window.utils.showMessage('No CSV data available', 'error');
        }
        return;
    }
    
    const accountSelect = document.getElementById('importAccountSelect');
    const newAccountName = document.getElementById('newAccountName');
    
    try {
        // Determine target account
        let targetAccountId = window.currentAccountId;
        
        if (accountSelect.value === 'new') {
            const accountName = newAccountName.value.trim();
            if (!accountName) {
                if (window.utils) {
                    window.utils.showMessage('Please enter a name for the new account', 'error');
                }
                return;
            }
            
            // Create new account
            if (window.currentUser && window.currentAccountId !== 'demo') {
                if (window.DatabaseService) {
                    const data = await window.DatabaseService.save('trading_accounts', {
                        user_id: window.currentUser.id,
                        name: accountName,
                        initial_balance: 0,
                        current_balance: 0,
                        is_active: true
                    });
                    
                    if (data) {
                        window.accounts[data.id] = {
                            name: data.name,
                            initialBalance: 0,
                            tradeData: {},
                            journalNotes: [],
                            checklists: [],
                            strategies: [],
                            trades: []
                        };
                        targetAccountId = data.id;
                    }
                }
            } else {
                // Demo mode - create local account
                const newId = 'imported_' + Date.now();
                window.accounts[newId] = {
                    name: accountName,
                    initialBalance: 0,
                    tradeData: {},
                    journalNotes: [],
                    checklists: [],
                    strategies: [],
                    trades: []
                };
                targetAccountId = newId;
            }
        }
        
        // Parse CSV data
        const parsedTrades = parseBrokerCsv(window.csvData);
        
        if (parsedTrades.length === 0) {
            if (window.utils) {
                window.utils.showMessage('No valid trades found in CSV file', 'error');
            }
            return;
        }
        
        // Import trades into target account
        let importedCount = 0;
        const targetAccount = window.accounts[targetAccountId];
        
        for (const trade of parsedTrades) {
            // Add to local data
            const localTrade = {
                id: Date.now() + Math.random(), // Temporary ID
                symbol: trade.symbol,
                entryPrice: trade.entryPrice,
                exitPrice: trade.exitPrice,
                positionSize: trade.positionSize,
                pnl: trade.pnl,
                tradeType: 'long', // All broker trades appear to be long
                notes: `Imported from CSV - Duration: ${trade.duration}`,
                date: trade.date,
                screenshots: []
            };
            
            // Save to database if authenticated
            if (window.currentUser && targetAccountId !== 'demo' && window.DatabaseService) {
                const dbData = {
                    user_id: window.currentUser.id,
                    account_id: targetAccountId,
                    symbol: trade.symbol,
                    entry_price: trade.entryPrice,
                    exit_price: trade.exitPrice,
                    position_size: trade.positionSize,
                    pnl: trade.pnl,
                    trade_type: 'long',
                    notes: localTrade.notes,
                    screenshots: '[]',
                    trade_date: trade.date,
                    created_at: new Date().toISOString()
                };
                
                const result = await window.DatabaseService.save('trades', dbData);
                if (result) {
                    localTrade.id = result.id;
                }
            }
            
            targetAccount.trades.push(localTrade);
            
            // Update trade data for calendar
            if (targetAccount.tradeData[trade.date]) {
                targetAccount.tradeData[trade.date].profit += trade.pnl;
                targetAccount.tradeData[trade.date].trades += 1;
            } else {
                targetAccount.tradeData[trade.date] = {
                    profit: trade.pnl,
                    trades: 1
                };
            }
            
            importedCount++;
        }
        
        // Switch to target account if it's new
        if (targetAccountId !== window.currentAccountId) {
            window.currentAccountId = targetAccountId;
            if (window.updateAccountSwitcher) window.updateAccountSwitcher();
            if (window.updateAccountDropdown) window.updateAccountDropdown();
        }
        
        // Refresh UI
        if (window.updateCurrentBalance) window.updateCurrentBalance();
        if (window.generateCalendar) window.generateCalendar();
        if (window.loadAllData) window.loadAllData();
        
        // Close modal and show success
        document.querySelector('.modal').remove();
        if (window.utils) {
            window.utils.showMessage(`Successfully imported ${importedCount} trades!`);
        }
        
        // Clean up
        delete window.csvData;
        
    } catch (error) {
        console.error('Error importing CSV:', error);
        if (window.utils) {
            window.utils.showMessage('Error importing CSV: ' + error.message, 'error');
        }
    }
}

// Parse broker CSV format
function parseBrokerCsv(csvText) {
    const lines = csvText.split('\n').filter(line => line.trim());
    const trades = [];
    
    console.log('CSV parsing started. Total lines:', lines.length);
    
    if (lines.length < 2) {
        console.log('Not enough lines in CSV');
        return trades;
    }
    
    // Skip header row (line 0), process data from line 1 onwards
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        console.log(`Processing line ${i}:`, line);
        
        // Split by comma, handling quoted fields
        const columns = parseCsvLine(line);
        
        if (columns.length < 13) {
            console.log('Line has insufficient columns:', columns.length);
            continue;
        }
        
        try {
            // Map according to your CSV structure:
            // symbol,_priceFormat,_priceFormatType,_tickSize,buyFillId,sellFillId,qty,buyPrice,sellPrice,pnl,boughtTimestamp,soldTimestamp,duration
            const trade = {
                symbol: columns[0].trim(),           // symbol
                positionSize: parseFloat(columns[6]) || 0,  // qty  
                entryPrice: parseFloat(columns[7]) || 0,    // buyPrice
                exitPrice: parseFloat(columns[8]) || 0,     // sellPrice
                pnl: parsePnL(columns[9]),                  // pnl
                buyTimestamp: columns[10].trim(),           // boughtTimestamp
                sellTimestamp: columns[11].trim(),          // soldTimestamp
                duration: columns[12].trim()                // duration
            };
            
            console.log('Parsed trade data:', trade);
            
            // Parse date from buy timestamp
            const buyDate = new Date(trade.buyTimestamp);
            if (isNaN(buyDate.getTime())) {
                console.warn('Invalid date:', trade.buyTimestamp);
                continue;
            }
            
            trade.date = window.utils?.formatDate(buyDate);
            
            // Validate required fields
            if (trade.symbol && trade.entryPrice > 0 && trade.exitPrice > 0) {
                trades.push(trade);
                console.log('Trade added successfully');
            } else {
                console.log('Trade validation failed:', {
                    hasSymbol: !!trade.symbol,
                    hasEntry: trade.entryPrice > 0,
                    hasExit: trade.exitPrice > 0
                });
            }
            
        } catch (error) {
            console.warn('Error parsing line:', line, error);
        }
    }
    
    console.log('CSV parsing complete. Total trades found:', trades.length);
    return trades;
}

// Parse CSV line handling quotes and commas/tabs
function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if ((char === ',' || char === '\t') && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    
    result.push(current);
    return result;
}

// Parse P&L format: $31.00, $(506.00), etc.
function parsePnL(pnlString) {
    if (!pnlString) return 0;
    
    // Remove $ and parentheses, handle negative values
    let cleaned = pnlString.replace(/[\$,]/g, '');
    
    // Handle parentheses format for negative values: $(506.00)
    if (cleaned.includes('(') && cleaned.includes(')')) {
        cleaned = cleaned.replace(/[()]/g, '');
        return -parseFloat(cleaned) || 0;
    }
    
    return parseFloat(cleaned) || 0;
}

// === EXPOSE GLOBALLY ===
window.saveItem = saveItem;
window.deleteItem = deleteItem;
window.updateDailySummary = updateDailySummary;
window.setupCSVImport = setupCSVImport;
window.exportTradesToCSV = exportTradesToCSV;
window.openCSVImportModal = openCSVImportModal;
window.handleCsvFile = handleCsvFile;
window.processCsvImport = processCsvImport;
window.parseBrokerCsv = parseBrokerCsv;
window.parseCsvLine = parseCsvLine;
window.parsePnL = parsePnL;

console.log('Trades module loaded and exposed globally');