// === DATABASE.JS - DEBUG VERSION WITH BETTER ERROR HANDLING ===

class DatabaseService {
    constructor() {
        this.supabase = null;
        this.isConnected = false;
        this.isOfflineMode = false;
    }

    // Initialize database connection with better debugging
    async initialize(supabaseUrl, supabaseKey) {
        console.log('DatabaseService.initialize() called');
        console.log('Supabase URL:', supabaseUrl);
        console.log('Checking Supabase availability...');
        
        try {
            // Check if Supabase is loaded
            if (typeof window === 'undefined') {
                throw new Error('Window object not available');
            }
            
            console.log('Window.supabase exists:', !!window.supabase);
            
        if (!window.supabase) {
                console.log('Supabase library not loaded, using offline mode');
                this.isConnected = false;
                return false;
            }
            
            console.log('Window.supabase.createClient exists:', !!window.supabase.createClient);
            
        if (!window.supabase || !window.supabase.createClient) {
            console.log('Supabase not available, continuing in offline mode');
            this.isConnected = false;
            this.isOfflineMode = true;
            return true; // Don't throw error, just continue
             }
            
            // Try to create client
            console.log('Creating Supabase client...');
            this.supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
            
            if (!this.supabase) {
                throw new Error('Failed to create Supabase client');
            }
            
            console.log('Supabase client created successfully');
            window.supabase = this.supabase; // Make globally available
            
            // Test connection
            console.log('Testing database connection...');
            await this.testConnection();
            
            this.isConnected = true;
            console.log('Database connection established successfully');
            return true;
            
        } catch (error) {
            console.error('Database initialization failed:', error);
            console.log('Falling back to offline mode');
            
            this.isConnected = false;
            this.isOfflineMode = true;
            
            // Don't throw error - just continue in offline mode
            return false;
        }
    }

    // Test database connection
    async testConnection() {
        if (!this.supabase) {
            throw new Error('No Supabase client available');
        }
        
        try {
            // Simple query to test connection
            const { data, error } = await this.supabase
                .from('trading_accounts')
                .select('count')
                .limit(1);
            
            if (error) {
                console.log('Database test query error (this is normal if tables don\'t exist):', error.message);
                // Don't throw error for missing tables - this is normal for new setups
                return true;
            }
            
            console.log('Database test successful');
            return true;
        } catch (error) {
            console.error('Connection test failed:', error);
            throw error;
        }
    }

    // Save method with offline fallback
    async save(table, data, isEdit = false) {
        console.log(`Attempting to save to ${table}:`, data);
        
        if (!window.currentUser) {
            console.log('No user authenticated, skipping database save');
            return this.createMockResult(data);
        }

        if (this.isOfflineMode || !this.isConnected) {
            console.log('Offline mode: Returning mock result');
            return this.createMockResult(data);
        }

        try {
            const method = isEdit ? 'upsert' : 'insert';
            console.log(`Using ${method} method for ${table}`);
            
            const { data: result, error } = await this.supabase
                .from(table)
                [method](data)
                .select()
                .single();
            
            if (error) {
                console.error(`Database ${method} error:`, error);
                console.log('Falling back to mock result');
                return this.createMockResult(data);
            }

            console.log(`Successfully saved to ${table}:`, result);
            return result;

        } catch (error) {
            console.error(`Failed to save to ${table}:`, error);
            console.log('Returning mock result due to error');
            return this.createMockResult(data);
        }
    }

    // Delete method with offline fallback
    async delete(table, id) {
        console.log(`Attempting to delete from ${table}, ID:`, id);
        
        if (!window.currentUser || !id) {
            console.log('No user or invalid ID for delete');
            return true; // Return success for UI updates
        }

        if (this.isOfflineMode || !this.isConnected) {
            console.log('Offline mode: Returning success');
            return true;
        }

        try {
            const { error } = await this.supabase
                .from(table)
                .delete()
                .eq('id', id);
            
            if (error) {
                console.error(`Database delete error:`, error);
                return true; // Still return success for UI
            }

            console.log(`Successfully deleted from ${table}`);
            return true;

        } catch (error) {
            console.error(`Failed to delete from ${table}:`, error);
            return true; // Return success for UI updates
        }
    }

    // Load method with offline fallback
    async load(table, filters = {}) {
        console.log(`Attempting to load from ${table}:`, filters);
        
        if (!window.currentUser) {
            console.log('No user authenticated for load');
            return [];
        }

        if (this.isOfflineMode || !this.isConnected) {
            console.log('Offline mode: Returning empty array');
            return [];
        }

        try {
            let query = this.supabase.from(table).select('*');
            
            // Apply filters
            Object.entries(filters).forEach(([key, value]) => {
                query = query.eq(key, value);
            });
            
            const { data, error } = await query;
            
            if (error) {
                console.error(`Database load error:`, error);
                return [];
            }

            console.log(`Successfully loaded from ${table}:`, data?.length || 0, 'records');
            return data || [];

        } catch (error) {
            console.error(`Failed to load from ${table}:`, error);
            return [];
        }
    }

    // Create mock result for offline mode
    createMockResult(data) {
        return {
            id: data.id || Date.now() + Math.random(),
            ...data,
            created_at: new Date().toISOString()
        };
    }

    // Get connection status
    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            isOnline: navigator.onLine,
            isOfflineMode: this.isOfflineMode,
            supabaseAvailable: !!this.supabase
        };
    }

    // Setup basic connection monitoring
    setupConnectionMonitoring() {
        console.log('Setting up connection monitoring');
        
        window.addEventListener('online', () => {
            console.log('Browser came online');
            if (window.utils) {
                window.utils.showMessage('Connection restored', 'success');
            }
        });

        window.addEventListener('offline', () => {
            console.log('Browser went offline');
            if (window.utils) {
                window.utils.showMessage('Offline mode', 'warning');
            }
        });
    }
}

// === SIMPLE DATA CONSISTENCY MANAGER ===
class SimpleDataConsistencyManager {
    constructor() {
        this.isProcessing = false;
    }

    // Simple function to rebuild trade data from trades
    rebuildTradeDataFromTrades(account) {
        if (!account || !account.trades) {
            console.warn('No account or trades to rebuild from');
            return {};
        }

        console.log(`Rebuilding trade data for: ${account.name}`);
        const tradeData = {};
        
        account.trades.forEach(trade => {
            if (trade.date && trade.pnl !== undefined) {
                const dateKey = trade.date;
                if (!tradeData[dateKey]) {
                    tradeData[dateKey] = { profit: 0, trades: 0 };
                }
                tradeData[dateKey].profit += parseFloat(trade.pnl) || 0;
                tradeData[dateKey].trades += 1;
            }
        });

        console.log(`Rebuilt ${Object.keys(tradeData).length} trading days`);
        return tradeData;
    }

    // Simple consistency check
    async fixAllAccountsData() {
        if (this.isProcessing) return;
        
        this.isProcessing = true;
        console.log('Running data consistency check...');
        
        try {
            if (!window.accounts) {
                console.log('No accounts to check');
                return;
            }

            for (const [accountId, account] of Object.entries(window.accounts)) {
                console.log(`Checking account: ${account.name}`);
                const rebuiltData = this.rebuildTradeDataFromTrades(account);
                account.tradeData = rebuiltData;
            }

            // Update UI
            if (window.generateCalendar) window.generateCalendar();
            if (window.updateCurrentBalance) window.updateCurrentBalance();
            
            console.log('Data consistency check complete');
            
        } catch (error) {
            console.error('Data consistency check failed:', error);
        } finally {
            this.isProcessing = false;
        }
    }

    setupPeriodicChecks() {
        // Run consistency check every 30 seconds (reduced for debugging)
        setInterval(() => {
            if (!this.isProcessing) {
                this.fixAllAccountsData();
            }
        }, 30000);
        
        console.log('Periodic consistency checks enabled');
    }

    async forceConsistencyCheck() {
        await this.fixAllAccountsData();
    }
}

// === CREATE GLOBAL INSTANCES ===
const dbService = new DatabaseService();
const dataConsistencyManager = new SimpleDataConsistencyManager();

// === STATIC METHODS FOR BACKWARD COMPATIBILITY ===
DatabaseService.save = async (table, data, isEdit = false) => {
    return await dbService.save(table, data, isEdit);
};

DatabaseService.delete = async (table, id) => {
    return await dbService.delete(table, id);
};

DatabaseService.load = async (table, filters = {}) => {
    return await dbService.load(table, filters);
};

// === INITIALIZATION FUNCTIONS ===
async function initializeDatabaseService() {
    console.log('Initializing database (non-blocking)...');
    
    try {
        if (window.supabase && window.supabase.createClient) {
            window.dbService.supabase = window.supabase.createClient(
                window.SUPABASE_URL, 
                window.SUPABASE_ANON_KEY
            );
            window.dbService.isConnected = true;
            console.log('Database connected successfully');
        } else {
            console.log('Supabase not available, using offline mode');
            window.dbService.isConnected = false;
        }
    } catch (error) {
        console.log('Database initialization failed, continuing in offline mode:', error.message);
        window.dbService.isConnected = false;
    }
    
    return true; // Always return success to not block app initialization
}

async function initializeDataConsistency() {
    console.log('=== INITIALIZING DATA CONSISTENCY ===');
    
    // Initial consistency check
    await dataConsistencyManager.forceConsistencyCheck();
    
    // Setup periodic checks
    dataConsistencyManager.setupPeriodicChecks();
    
    console.log('Data consistency manager initialized');
    return true;
}

// === EXPOSE GLOBALLY ===
window.DatabaseService = DatabaseService;
window.SimpleDataConsistencyManager = SimpleDataConsistencyManager;
window.dbService = dbService;
window.dataConsistencyManager = dataConsistencyManager;
window.initializeDatabaseService = initializeDatabaseService;
window.initializeDataConsistency = initializeDataConsistency;

console.log('Database module loaded with debug logging');