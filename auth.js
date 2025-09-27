// === FIXED AUTH.JS - WITH GLOBAL EXPOSURE ===

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.currentSession = null;
        this.supabase = null;
        this.isInitialized = false;
        this.authModal = null;
        this.isAuthMode = 'login'; // 'login' or 'signup'
    }

    async initialize() {
        try {
            // Initialize Supabase if available
            if (window.dbService && window.dbService.supabase) {
                this.supabase = window.dbService.supabase;
                
                // Set up auth state listener
                this.supabase.auth.onAuthStateChange((event, session) => {
                    this.handleAuthStateChange(event, session);
                });
                
                // Check current session
                await this.checkCurrentSession();
            }
            
            this.setupAuthModal();
            this.updateAuthDisplay();
            this.isInitialized = true;
            
            console.log('Auth system initialized successfully');
        } catch (error) {
            console.error('Auth initialization failed:', error);
            this.initializeDemoMode();
        }
    }

    // Check if user is currently authenticated
    async checkCurrentSession() {
        if (!this.supabase) return false;
        
        try {
            const { data: { session }, error } = await this.supabase.auth.getSession();
            if (error) throw error;
            
            if (session?.user) {
                this.currentSession = session;
                this.currentUser = session.user;
                
                // Update global variables
                window.currentSession = this.currentSession;
                window.currentUser = this.currentUser;
                
                return true;
            }
            return false;
        } catch (error) {
            console.error('Session check failed:', error);
            return false;
        }
    }

    // Handle authentication state changes
    handleAuthStateChange(event, session) {
        console.log('Auth state changed:', event);
        
        this.currentSession = session;
        this.currentUser = session?.user || null;
        
        // Update global variables for compatibility
        window.currentSession = this.currentSession;
        window.currentUser = this.currentUser;
        
        this.updateAuthDisplay();
        
        if (event === 'SIGNED_IN') {
            this.handleSignInSuccess();
        } else if (event === 'SIGNED_OUT') {
            this.handleSignOut();
        }
    }

    // Setup auth modal event listeners
    setupAuthModal() {
        this.authModal = document.getElementById('authModal');
        
        if (!this.authModal) {
            console.error('Auth modal not found in HTML');
            return;
        }
        
        // Close button
        const closeBtn = document.getElementById('authModalClose');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideAuthModal());
        }
        
        // Click outside to close
        this.authModal.addEventListener('click', (e) => {
            if (e.target === this.authModal) this.hideAuthModal();
        });
        
        // Toggle between login/signup
        const toggleBtns = document.querySelectorAll('.auth-toggle-btn');
        toggleBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.dataset.mode;
                this.switchAuthMode(mode);
            });
        });
        
        // Form submission
        const form = document.getElementById('authForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleAuthSubmit();
            });
        }
        
        // Demo mode button
        const demoBtn = document.getElementById('useDemoMode');
        if (demoBtn) {
            demoBtn.addEventListener('click', () => {
                this.hideAuthModal();
                this.initializeDemoMode();
            });
        }
    }

    // Switch between login and signup modes
    switchAuthMode(mode) {
        this.isAuthMode = mode;
        
        // Update toggle buttons
        const toggleBtns = document.querySelectorAll('.auth-toggle-btn');
        toggleBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
        
        // Get form elements
        const nameGroup = document.getElementById('nameGroup');
        const confirmPasswordGroup = document.getElementById('confirmPasswordGroup');
        const submitBtn = document.getElementById('authSubmit');
        const title = document.getElementById('authModalTitle');
        const nameInput = document.getElementById('authName');
        const confirmPasswordInput = document.getElementById('authConfirmPassword');
        
        if (mode === 'signup') {
            // Show signup fields
            if (nameGroup) nameGroup.style.display = 'block';
            if (confirmPasswordGroup) confirmPasswordGroup.style.display = 'block';
            if (submitBtn) submitBtn.textContent = 'Create Account';
            if (title) title.textContent = 'Create Account';
            if (nameInput) nameInput.required = true;
            if (confirmPasswordInput) confirmPasswordInput.required = true;
        } else {
            // Show login fields only
            if (nameGroup) nameGroup.style.display = 'none';
            if (confirmPasswordGroup) confirmPasswordGroup.style.display = 'none';
            if (submitBtn) submitBtn.textContent = 'Sign In';
            if (title) title.textContent = 'Welcome Back';
            if (nameInput) nameInput.required = false;
            if (confirmPasswordInput) confirmPasswordInput.required = false;
        }
        
        // Clear any previous errors
        this.hideAuthError();
    }

    // Handle form submission
    async handleAuthSubmit() {
        const emailInput = document.getElementById('authEmail');
        const passwordInput = document.getElementById('authPassword');
        const nameInput = document.getElementById('authName');
        const confirmPasswordInput = document.getElementById('authConfirmPassword');
        
        const email = emailInput?.value?.trim() || '';
        const password = passwordInput?.value || '';
        const name = nameInput?.value?.trim() || '';
        const confirmPassword = confirmPasswordInput?.value || '';
        
        // Basic validation
        if (!email || !password) {
            this.showAuthError('Please fill in all required fields');
            return;
        }
        
        if (this.isAuthMode === 'signup') {
            if (!name) {
                this.showAuthError('Please enter your full name');
                return;
            }
            
            if (password !== confirmPassword) {
                this.showAuthError('Passwords do not match');
                return;
            }
            
            if (password.length < 6) {
                this.showAuthError('Password must be at least 6 characters');
                return;
            }
        }
        
        // Show loading
        this.showAuthLoading(true);
        
        try {
            if (this.isAuthMode === 'login') {
                await this.signIn(email, password);
            } else {
                await this.signUp(email, password, name);
            }
        } catch (error) {
            this.showAuthError(error.message || 'Authentication failed');
            this.showAuthLoading(false);
        }
    }

    // Sign in user
    async signIn(email, password) {
        if (!this.supabase) {
            throw new Error('Authentication service not available');
        }
        
        const { data, error } = await this.supabase.auth.signInWithPassword({
            email,
            password
        });
        
        if (error) throw error;
        
        // Success handled by auth state change listener
    }

    // Sign up user
    async signUp(email, password, name) {
        if (!this.supabase) {
            throw new Error('Authentication service not available');
        }
        
        const { data, error } = await this.supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name
                }
            }
        });
        
        if (error) throw error;
        
        // Show success message for signup
        this.showAuthSuccess('Account created! Please check your email to verify your account.');
    }

    // Handle successful sign in
    handleSignInSuccess() {
        this.hideAuthModal();
        this.showAuthLoading(false);
        
        if (window.utils) {
            window.utils.showMessage('Welcome back! Loading your data...', 'success');
        }
        
        // Load user data
        if (window.loadUserData) {
            window.loadUserData().then(() => {
                if (window.loadAllData) window.loadAllData();
                if (window.generateCalendar) window.generateCalendar();
                if (window.updateCurrentBalance) window.updateCurrentBalance();
            }).catch(error => {
                console.error('Error loading user data:', error);
                if (window.utils) {
                    window.utils.showMessage('Welcome back! Some data may not have loaded.', 'error');
                }
            });
        }
    }

    // Handle sign out
    handleSignOut() {
        this.currentUser = null;
        this.currentSession = null;
        
        // Update global variables
        window.currentUser = null;
        window.currentSession = null;
        
        if (window.utils) {
            window.utils.showMessage('Signed out successfully');
        }
        
        // Reset to demo mode
        setTimeout(() => {
            this.initializeDemoMode();
        }, 1000);
    }

    // Sign out user
    async signOut() {
        if (this.supabase) {
            try {
                const { error } = await this.supabase.auth.signOut();
                if (error) {
                    console.error('Sign out error:', error);
                    if (window.utils) {
                        window.utils.showMessage('Error signing out: ' + error.message, 'error');
                    }
                    return;
                }
            } catch (error) {
                console.error('Sign out error:', error);
            }
        }
        
        // Force sign out even if Supabase fails
        this.handleSignOut();
    }

    // Initialize demo mode
    initializeDemoMode() {
        console.log('Initializing demo mode...');
        
        // Set global variables for compatibility
        window.currentUser = null;
        window.currentSession = null;
        
        // Initialize demo data
        if (window.loadUserData) {
            window.loadUserData().then(() => {
                if (window.loadAllData) window.loadAllData();
                if (window.generateCalendar) window.generateCalendar();
                if (window.updateCurrentBalance) window.updateCurrentBalance();
            }).catch(error => {
                console.error('Error loading demo data:', error);
            });
        }
        
        if (window.utils) {
            window.utils.showMessage('Using demo mode - Sign in to save your data', 'success');
        }
    }

    // Show/hide modal
    showAuthModal() {
        if (this.authModal) {
            this.switchAuthMode('login'); // Default to login
            this.authModal.style.display = 'block';
            
            // Focus email input
            const emailInput = document.getElementById('authEmail');
            if (emailInput) {
                setTimeout(() => emailInput.focus(), 100);
            }
        }
    }

    hideAuthModal() {
        if (this.authModal) {
            this.authModal.style.display = 'none';
            this.clearAuthForm();
        }
    }

    // Utility methods for UI feedback
    showAuthLoading(show) {
        const loading = document.getElementById('authLoading');
        const submitBtn = document.getElementById('authSubmit');
        
        if (loading) {
            loading.style.display = show ? 'flex' : 'none';
        }
        
        if (submitBtn) {
            submitBtn.disabled = show;
            submitBtn.style.opacity = show ? '0.6' : '1';
        }
    }

    showAuthError(message) {
        const errorDiv = document.getElementById('authError');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
    }

    hideAuthError() {
        const errorDiv = document.getElementById('authError');
        if (errorDiv) {
            errorDiv.style.display = 'none';
        }
    }

    showAuthSuccess(message) {
        this.hideAuthError();
        if (window.utils) {
            window.utils.showMessage(message, 'success');
        }
        this.showAuthLoading(false);
    }

    clearAuthForm() {
        const form = document.getElementById('authForm');
        if (form) {
            form.reset();
        }
        this.hideAuthError();
        this.showAuthLoading(false);
    }

    // Update auth display in header
    updateAuthDisplay() {
        const authButtons = document.getElementById('authButtons');
        const authUserInfo = document.getElementById('authUserInfo');
        
        if (this.currentUser) {
            // User is signed in
            if (authButtons) authButtons.style.display = 'none';
            if (authUserInfo) authUserInfo.style.display = 'flex';
            
            // Update user avatar
            updateUserAvatar(this.currentUser);
        } else {
            // User is not signed in
            if (authButtons) authButtons.style.display = 'flex';
            if (authUserInfo) authUserInfo.style.display = 'none';
        }
    }

    // Public methods for external use
    isAuthenticated() {
        return !!this.currentUser;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getCurrentSession() {
        return this.currentSession;
    }
}

// === USER AVATAR FUNCTIONS ===

// Update user avatar display
function updateUserAvatar(user) {
    if (!user) return;
    
    const userInitialsElement = document.getElementById('userInitials');
    const userMenuInitialsElement = document.getElementById('userMenuInitials');
    const userMenuNameElement = document.getElementById('userMenuName');
    const userMenuEmailElement = document.getElementById('userMenuEmail');
    
    // Get initials from email
    const initials = window.getInitialsFromEmail ? window.getInitialsFromEmail(user.email) : 'U';
    
    // Get display name
    const displayName = window.getUserDisplayName ? window.getUserDisplayName(user) : user.email;
    
    // Update avatar initials
    if (userInitialsElement) {
        userInitialsElement.textContent = initials;
    }
    
    if (userMenuInitialsElement) {
        userMenuInitialsElement.textContent = initials;
    }
    
    // Update menu info
    if (userMenuNameElement) {
        userMenuNameElement.textContent = displayName;
    }
    
    if (userMenuEmailElement) {
        userMenuEmailElement.textContent = user.email;
    }
}

// Enhanced avatar hover behavior
function setupUserAvatarInteractions() {
    const avatarContainer = document.querySelector('.user-avatar-container');
    const menuSidebar = document.querySelector('.user-menu-sidebar');
    
    if (!avatarContainer || !menuSidebar) return;
    
    let hoverTimeout;
    let isMenuVisible = false;
    
    // Mouse enter avatar container
    avatarContainer.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimeout);
        hoverTimeout = setTimeout(() => {
            isMenuVisible = true;
            menuSidebar.style.opacity = '1';
            menuSidebar.style.visibility = 'visible';
            menuSidebar.style.transform = 'translateX(0)';
        }, 150); // 150ms delay before showing
    });
    
    // Mouse leave avatar container
    avatarContainer.addEventListener('mouseleave', (e) => {
        clearTimeout(hoverTimeout);
        
        // Check if mouse moved to the menu sidebar
        const rect = menuSidebar.getBoundingClientRect();
        const mouseX = e.clientX;
        const mouseY = e.clientY;
        
        // If mouse is not over the sidebar, hide it
        if (mouseX < rect.left || mouseX > rect.right || 
            mouseY < rect.top || mouseY > rect.bottom) {
            
            setTimeout(() => {
                if (!isMenuVisible) return;
                
                isMenuVisible = false;
                menuSidebar.style.opacity = '0';
                menuSidebar.style.visibility = 'hidden';
                menuSidebar.style.transform = 'translateX(20px)';
            }, 1000);
        }
    });
    
    // Keep menu visible when hovering over it
    menuSidebar.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimeout);
        isMenuVisible = true;
    });
    
    // Hide menu when leaving sidebar
    menuSidebar.addEventListener('mouseleave', () => {
        setTimeout(() => {
            isMenuVisible = false;
            menuSidebar.style.opacity = '0';
            menuSidebar.style.visibility = 'hidden';
            menuSidebar.style.transform = 'translateX(20px)';
        }, 100);
    });
    
    // Add keyboard support
    const avatar = document.querySelector('.user-avatar');
    if (avatar) {
        avatar.setAttribute('tabindex', '0');
        avatar.setAttribute('role', 'button');
        avatar.setAttribute('aria-label', 'User menu');
        
        avatar.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                // Toggle menu visibility
                if (isMenuVisible) {
                    isMenuVisible = false;
                    menuSidebar.style.opacity = '0';
                    menuSidebar.style.visibility = 'hidden';
                    menuSidebar.style.transform = 'translateX(20px)';
                } else {
                    isMenuVisible = true;
                    menuSidebar.style.opacity = '1';
                    menuSidebar.style.visibility = 'visible';
                    menuSidebar.style.transform = 'translateX(0)';
                }
            }
        });
    }
}

// Initialize user avatar system
function initializeUserAvatarSystem() {
    // Setup interactions
    setupUserAvatarInteractions();
    
    // Update display with current user if available
    if (window.currentUser) {
        updateUserAvatar(window.currentUser);
    }
    
    console.log('User avatar system initialized');
}

// User menu item functions
function showUserProfile() {
    navigateToSettings();
}

function showUserSettings() {
    navigateToSettings();
}

function showUserAccount() {
    navigateToSettings();
}

function navigateToSettings() {
    const settingsPage = document.getElementById('settingsPage');
    const settingsNav = document.querySelector('.nav-item[data-page="settings"]');
    
    if (settingsPage && settingsNav && window.showPage) {
        window.showPage('settings', settingsNav);
    }
}

// === INITIALIZATION FUNCTIONS ===

// Initialize authentication system
async function initializeAuth() {
    const authManager = new AuthManager();
    await authManager.initialize();
    
    // Expose globally
    window.authManager = authManager;
    
    // Setup existing login button event
    const loginButtons = document.querySelectorAll('[onclick*="loginModal"], .auth-buttons .btn-primary');
    loginButtons.forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            authManager.showAuthModal();
        };
    });
    
    // Setup existing signup button event  
    const signupButtons = document.querySelectorAll('[onclick*="signupModal"], .auth-buttons .btn-secondary');
    signupButtons.forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            authManager.showAuthModal();
            setTimeout(() => authManager.switchAuthMode('signup'), 100);
        };
    });
    
    return authManager;
}
// Compatibility functions for existing code
async function handleAuth(event) {
    console.warn('handleAuth is deprecated, using new auth system');
    if (event) event.preventDefault();
    return false;
}
async function checkAuthStatus() {
    return window.authManager ? await window.authManager.checkCurrentSession() : false;
}
// === FIX AUTHMANAGER SUPABASE CONNECTION ===
function fixAuthConnection() {
    if (window.authManager && window.supabase && !window.authManager.supabase) {
        console.log('Connecting AuthManager to Supabase...');
        
        window.authManager.supabase = window.supabase.createClient(
            'https://oirrlgnxmnoudmyqqibq.supabase.co',
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pcnJsZ254bW5vdWRteXFxaWJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU2MjE1MTUsImV4cCI6MjA3MTE5NzUxNX0.P61sAPavNXTJn4LTm3bK6blKRrZicdW0nMd8NbQcg9A'
        );
        
        window.authManager.isInitialized = true;
        console.log('AuthManager connected successfully');
        return true;
    }
    return false;
}

// Try multiple times to catch Supabase when it loads
fixAuthConnection();
setTimeout(fixAuthConnection, 500);
setTimeout(fixAuthConnection, 1000);
setTimeout(fixAuthConnection, 2000);
// === EXPOSE GLOBALLY ===
window.AuthManager = AuthManager;
window.updateUserAvatar = updateUserAvatar;
window.setupUserAvatarInteractions = setupUserAvatarInteractions;
window.initializeUserAvatarSystem = initializeUserAvatarSystem;
window.showUserProfile = showUserProfile;
window.showUserSettings = showUserSettings;
window.showUserAccount = showUserAccount;
window.navigateToSettings = navigateToSettings;
window.initializeAuth = initializeAuth;
window.handleAuth = handleAuth;
window.checkAuthStatus = checkAuthStatus;
window.logoutUser = () => window.authManager?.signOut();
window.updateAuthDisplay = () => window.authManager?.updateAuthDisplay();

console.log('Auth module loaded and exposed globally');