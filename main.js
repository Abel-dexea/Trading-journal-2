// === FIXED MAIN.JS - PROPER MODULE INITIALIZATION ===

// === GLOBAL VARIABLES ===
const SUPABASE_URL = 'https://oirrlgnxmnoudmyqqibq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pcnJsZ254bW5vdWRteXFxaWJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU2MjE1MTUsImV4cCI6MjA3MTE5NzUxNX0.P61sAPavNXTJn4LTm3bK6blKRrZicdW0nMd8NbQcg9A';

// Global variables - properly declared
window.supabase = null;
window.currentUser = null;
window.currentSession = null;
window.accounts = {};
window.currentAccountId = 'demo';
window.editingItemId = null;
window.editingItemType = null;
window.selectedImages = [];
window.selectedDate = new Date();
window.currentDate = new Date();

// Module instances - properly exposed
window.modalSystemInstance = null;
window.authManager = null;
window.dbService = null;
window.dataConsistencyManager = null;

// === INITIALIZATION MANAGER ===
class AppInitializer {
    constructor() {
        this.modules = [];
        this.initialized = false;
        this.initPromise = null;
    }
    
    // Register a module with its initialization function
    registerModule(name, initFn, dependencies = []) {
        this.modules.push({ name, initFn, dependencies, initialized: false });
    }
    
    // Initialize all modules in dependency order
    async initializeModules() {
        if (this.initPromise) return this.initPromise;
        
        this.initPromise = this._doInitialize();
        return this.initPromise;
    }
    
    async _doInitialize() {
        console.log('Starting module initialization...');
        
        const initOrder = this._topologicalSort();
        
        for (const moduleName of initOrder) {
            const module = this.modules.find(m => m.name === moduleName);
            if (module && !module.initialized) {
                try {
                    console.log(`Initializing module: ${moduleName}`);
                    await module.initFn();
                    module.initialized = true;
                    console.log(`✓ Module ${moduleName} initialized`);
                } catch (error) {
                    console.error(`✗ Module ${moduleName} failed:`, error);
                    throw new Error(`Module ${moduleName} initialization failed: ${error.message}`);
                }
            }
        }
        
        this.initialized = true;
        console.log('All modules initialized successfully');
    }
    
    // Simple topological sort for dependency resolution
    _topologicalSort() {
        const visited = new Set();
        const result = [];
        
        const visit = (moduleName) => {
            if (visited.has(moduleName)) return;
            visited.add(moduleName);
            
            const module = this.modules.find(m => m.name === moduleName);
            if (module) {
                module.dependencies.forEach(dep => visit(dep));
                result.push(moduleName);
            }
        };
        
        this.modules.forEach(module => visit(module.name));
        return result;
    }
}

// Create global initializer
window.appInitializer = new AppInitializer();

// === MODULE INITIALIZATION FUNCTIONS ===

async function initializeUtils() {
    // Utils module should already be loaded
    if (typeof window.utils === 'undefined') {
        throw new Error('Utils module not loaded');
    }
    console.log('Utils module ready');
}

async function initializeDatabase() {
    if (typeof dbService !== 'undefined') {
        window.dbService = dbService;
        const success = await dbService.initialize(SUPABASE_URL, SUPABASE_ANON_KEY);
        if (success) {
            dbService.setupConnectionMonitoring();
        }
        return success;
    }
    return false;
}

async function initializeAuth() {
    if (typeof AuthManager !== 'undefined') {
        window.authManager = new AuthManager();
        await authManager.initialize();
        return true;
    }
    return false;
}

async function initializeModals() {
    if (typeof CustomModalSystem !== 'undefined') {
        window.modalSystemInstance = new CustomModalSystem();
        window.modalSystem = modalSystemInstance; // Alias for backward compatibility
        return true;
    }
    return false;
}

async function initializeCalendar() {
    if (typeof setCurrentDate === 'function') {
        setCurrentDate();
        return true;
    }
    return false;
}

async function initializeUI() {
    // UI module functions should be available
    if (typeof setupMobileMenu === 'function') {
        setupMobileMenu();
    }
    if (typeof setupImageUpload === 'function') {
        setupImageUpload();
    }
    if (typeof setupClipboardPaste === 'function') {
        setupClipboardPaste();
    }
    return true;
}

async function initializeTrades() {
    if (typeof setupCSVImport === 'function') {
        setupCSVImport();
    }
    return true;
}

async function initializeDataConsistency() {
    if (typeof DataConsistencyManager !== 'undefined') {
        window.dataConsistencyManager = new DataConsistencyManager();
        await dataConsistencyManager.forceConsistencyCheck();
        dataConsistencyManager.setupPeriodicChecks();
        return true;
    }
    return false;
}

// === REGISTER ALL MODULES ===
function registerModules() {
    const init = window.appInitializer;
    
    init.registerModule('utils', initializeUtils, []);
    init.registerModule('database', initializeDatabase, ['utils']);
    init.registerModule('auth', initializeAuth, ['database']);
    init.registerModule('modals', initializeModals, ['utils']);
    init.registerModule('calendar', initializeCalendar, ['utils']);
    init.registerModule('ui', initializeUI, ['utils', 'modals']);
    init.registerModule('trades', initializeTrades, ['ui', 'modals']);
    init.registerModule('dataConsistency', initializeDataConsistency, ['database']);
}

// === USER DATA MANAGEMENT ===
async function loadUserData() {
    console.log('Loading user data...');
    
    if (!window.currentUser) {
        loadDemoData();
        return Promise.resolve();
    }

    return new Promise(async (resolve) => {
        try {
            // Load authenticated user data here
            loadDemoData(); // Temporary fallback
            resolve();
        } catch (error) {
            console.error('Error loading user data:', error);
            loadDemoData();
            resolve();
        }
    });
}

function loadDemoData() {
    console.log('Loading demo data...');
    
    window.accounts = {
        demo: {
            name: 'Demo Account (Login to Save)',
            initialBalance: 10000,
            tradeData: {
                '2025-01-15': { profit: 150.50, trades: 2 },
                '2025-01-16': { profit: -75.25, trades: 1 },
                '2025-01-19': { profit: 200.00, trades: 3 }
            },
            journalNotes: [
                { id: 1, text: 'Demo note - Login to save data', date: new Date().toISOString() }
            ],
            checklists: [
                { 
                    id: 1, 
                    title: 'Pre-Market Checklist', 
                    items: [
                        { id: 101, text: 'Check economic calendar', completed: false },
                        { id: 102, text: 'Review overnight news', completed: false },
                        { id: 103, text: 'Check market sentiment', completed: false }
                    ]
                }
            ],
            strategies: [
                { 
                    id: 1, 
                    title: 'Demo Strategy', 
                    text: 'This is a demo strategy. Login to save your own strategies.', 
                    date: new Date().toISOString() 
                }
            ],
            trades: [
                { 
                    id: 1, 
                    symbol: 'EURUSD', 
                    entryPrice: 1.0950, 
                    exitPrice: 1.0975, 
                    positionSize: 100000, 
                    pnl: 250, 
                    tradeType: 'long', 
                    notes: 'Demo trade - breakout strategy', 
                    date: '2025-01-15', 
                    screenshots: [] 
                }
            ]
        }
    };
    
    window.currentAccountId = 'demo';
    window.currentUser = null;
    window.currentSession = null;
}

// === UTILITY FUNCTIONS ===
function getCurrentAccount() {
    return window.accounts[window.currentAccountId] || {
        name: 'Demo Account',
        initialBalance: 10000,
        tradeData: {},
        journalNotes: [],
        checklists: [],
        strategies: [],
        trades: []
    };
}

function loadAllData() {
    console.log('Loading all data...');
    
    // Call UI loading functions safely
    safeCall('loadJournalNotes');
    safeCall('loadStrategies');
    safeCall('loadChecklists');
    safeCall('loadTradeLog');
    safeCall('updateCurrentBalance');
    safeCall('updateQuickStats');
    safeCall('updateMonthlyOverview');
}

function safeCall(functionName, ...args) {
    if (typeof window[functionName] === 'function') {
        try {
            return window[functionName](...args);
        } catch (error) {
            console.error(`Error calling ${functionName}:`, error);
        }
    } else {
        console.warn(`Function ${functionName} not available`);
    }
}

function showPage(pageId, navElement) {
    console.log('Showing page:', pageId);
    
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.remove('active');
    });
    
    // Remove active from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected page
    const page = document.getElementById(pageId + 'Page');
    if (page) {
        page.classList.add('active');
    }
    
    // Add active to nav item
    if (navElement) {
        navElement.classList.add('active');
    }
    
    // Load page-specific data
    loadPageData(pageId);
    
    // Close mobile menu if open
    closeMobileMenu();
}

function loadPageData(pageId) {
    switch (pageId) {
        case 'dashboard':
            safeCall('updateQuickStats');
            safeCall('generateCalendar');
            break;
        case 'trades':
            safeCall('loadTradeLog');
            break;
        case 'journal':
            safeCall('loadJournalNotes');
            break;
        case 'strategies':
            safeCall('loadStrategies');
            break;
        case 'checklists':
            safeCall('loadChecklists');
            break;
        case 'settings':
            safeCall('loadSettingsAccountData');
            break;
    }
}

function closeMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (overlay) overlay.classList.remove('show');
}

// === EVENT LISTENERS ===
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Use event delegation for efficiency
    document.addEventListener('click', handleGlobalClick);
    document.addEventListener('submit', handleGlobalSubmit);
    
    // Calendar navigation
    const prevMonth = document.getElementById('prevMonth');
    const nextMonth = document.getElementById('nextMonth');
    
    if (prevMonth) {
        prevMonth.addEventListener('click', () => safeCall('changeMonth', -1));
    }
    if (nextMonth) {
        nextMonth.addEventListener('click', () => safeCall('changeMonth', 1));
    }
    
    // Page navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const pageId = this.getAttribute('data-page');
            showPage(pageId, this);
        });
    });
}

function handleGlobalClick(e) {
    const { target } = e;
    const type = target.dataset.type;
    const id = target.dataset.id;
    
    // Handle edit buttons
    if (target.classList.contains('edit-btn') && type && id) {
        const account = getCurrentAccount();
        const arrayMap = { 
            note: 'journalNotes', 
            strategy: 'strategies', 
            trade: 'trades', 
            checklist: 'checklists' 
        };
        const item = account[arrayMap[type]]?.find(item => item.id == id);
        if (item) {
            if (type === 'trade') {
                window.selectedDate = new Date(item.date);
            }
            safeCall('openModal', type, item);
        }
    }
    
    // Handle delete buttons
    if (target.classList.contains('delete-btn') && type && id) {
        safeCall('deleteItem', type, id);
    }
    
    // Handle add buttons
    if (target.classList.contains('add-btn') && type) {
        if (type === 'trade') {
            window.selectedDate = window.selectedDate || new Date();
        }
        safeCall('openModal', type);
    }
    
    // Handle close modal buttons
    if (target.classList.contains('close-modal')) {
        const modal = target.closest('[id$="Modal"]');
        if (modal) modal.style.display = 'none';
    }
    
    // Close dropdowns when clicking outside
    if (!target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown-content').forEach(dropdown => {
            dropdown.classList.remove('show');
        });
    }
}

function handleGlobalSubmit(e) {
    e.preventDefault();
    const formId = e.target.id;
    const type = formId.replace('Form', '');
    
    if (typeof window.modalConfig !== 'undefined' && window.modalConfig[type]) {
        safeCall('saveItem', type);
    }
}

// === MAIN INITIALIZATION ===
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM loaded, starting app initialization...');
    
    try {
        // Register all modules
        registerModules();
        
        // Initialize all modules in dependency order
        await window.appInitializer.initializeModules();
        
        // Load user data
        await loadUserData();
        
        // Setup event listeners
        setupEventListeners();
        
        // Initial UI setup
        safeCall('generateCalendar');
        loadAllData();
        safeCall('updateAuthDisplay');
        
        // Setup connection monitoring
        setupConnectionStatusMonitoring();
        
        // Show success message
        if (window.utils) {
            window.utils.showMessage('App initialized successfully', 'success');
        }
        
        console.log('App initialization complete');
        
    } catch (error) {
        console.error('Critical initialization failure:', error);
        
        // Fallback initialization
        try {
            loadDemoData();
            setupEventListeners();
            if (window.utils) {
                window.utils.showMessage('App started in limited mode', 'warning');
            }
        } catch (fallbackError) {
            console.error('Even fallback initialization failed:', fallbackError);
            alert('Critical error: App failed to start. Please refresh the page.');
        }
    }
});

// === CONNECTION STATUS MONITORING ===
function setupConnectionStatusMonitoring() {
    // Create connection status indicator
    const statusIndicator = document.createElement('div');
    statusIndicator.id = 'connectionStatus';
    statusIndicator.className = 'connection-status';
    statusIndicator.style.cssText = `
        position: fixed;
        top: 10px;
        left: 50%;
        transform: translateX(-50%);
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        z-index: 2000;
        transition: all 0.3s ease;
        display: none;
    `;
    document.body.appendChild(statusIndicator);
    
    function updateConnectionStatus() {
        if (!window.dbService) return;
        
        const status = window.dbService.getConnectionStatus();
        const isOnline = navigator.onLine;
        
        if (!isOnline) {
            statusIndicator.textContent = 'Offline Mode';
            statusIndicator.style.backgroundColor = '#f59e0b';
            statusIndicator.style.color = '#fff';
            statusIndicator.style.display = 'block';
        } else if (!status.isConnected && status.supabaseAvailable) {
            statusIndicator.textContent = 'Connection Issues';
            statusIndicator.style.backgroundColor = '#ef4444';
            statusIndicator.style.color = '#fff';
            statusIndicator.style.display = 'block';
        } else if (status.queuedOperations > 0) {
            statusIndicator.textContent = `Syncing ${status.queuedOperations} changes...`;
            statusIndicator.style.backgroundColor = '#3b82f6';
            statusIndicator.style.color = '#fff';
            statusIndicator.style.display = 'block';
        } else {
            statusIndicator.style.display = 'none';
        }
    }
    
    // Update status every few seconds
    setInterval(updateConnectionStatus, 3000);
    
    // Update on connection events
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
}

// === EXPOSE GLOBAL FUNCTIONS ===
window.getCurrentAccount = getCurrentAccount;
window.loadAllData = loadAllData;
window.showPage = showPage;
window.safeCall = safeCall;