// === FIXED UTILS.JS - PROPER GLOBAL EXPOSURE ===

// Cached DOM elements for performance
const elementCache = new Map();

// Message display utility
function showMessage(text, type = 'success') {
    const messageBox = document.getElementById('messageBox');
    if (messageBox) {
        messageBox.textContent = text;
        messageBox.className = `message ${type} show`;
        setTimeout(() => messageBox.classList.remove('show'), 3000);
    } else {
        console.log(`${type.toUpperCase()}: ${text}`);
    }
}

// Date formatting utility
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0];
}

// Safe element getter with caching
function safeGetElement(id) {
    if (!elementCache.has(id)) {
        elementCache.set(id, document.getElementById(id));
    }
    return elementCache.get(id);
}

// Clear element cache (useful for dynamic content)
function clearElementCache() {
    elementCache.clear();
}

// Number formatting utilities
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatNumber(num, decimals = 2) {
    return parseFloat(num || 0).toFixed(decimals);
}

// Validation utilities
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(dateString) {
    if (typeof dateString !== 'string') return false;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateString)) return false;
    const date = new Date(dateString + 'T00:00:00Z');
    return date.toISOString().split('T')[0] === dateString;
}

// Function to get initials from email
function getInitialsFromEmail(email) {
    if (!email) return 'U';
    
    const username = email.split('@')[0];
    
    if (username.includes('.') || username.includes('_') || username.includes('-')) {
        const parts = username.split(/[._-]/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
    }
    
    if (username.length >= 2) {
        return username.substring(0, 2).toUpperCase();
    }
    
    return (username[0] + 'U').toUpperCase();
}

// Function to get user name from user data
function getUserDisplayName(user) {
    if (!user) return 'User';
    
    if (user.user_metadata?.full_name) {
        return user.user_metadata.full_name;
    }
    
    if (user.raw_user_meta_data?.full_name) {
        return user.raw_user_meta_data.full_name;
    }
    
    if (user.email) {
        const username = user.email.split('@')[0];
        return username.charAt(0).toUpperCase() + 
               username.slice(1).replace(/[._-]/g, ' ');
    }
    
    return 'User';
}

// Utility function to get calendar dimensions for debugging
function getCalendarDimensions() {
    const calendarGrid = safeGetElement('calendarGrid');
    if (!calendarGrid) return null;
    
    const rect = calendarGrid.getBoundingClientRect();
    const dayCell = calendarGrid.querySelector('.day-cell');
    const dayCellRect = dayCell ? dayCell.getBoundingClientRect() : null;
    
    return {
        calendar: {
            width: rect.width,
            height: rect.height
        },
        dayCell: dayCellRect ? {
            width: dayCellRect.width,
            height: dayCellRect.height
        } : null,
        totalCells: calendarGrid.children.length
    };
}

// Debounce utility for performance
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle utility for performance
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// === CREATE UTILS OBJECT ===
const utils = {
    showMessage,
    formatDate,
    safeGetElement,
    clearElementCache,
    formatCurrency,
    formatNumber,
    isValidEmail,
    isValidDate,
    getInitialsFromEmail,
    getUserDisplayName,
    getCalendarDimensions,
    debounce,
    throttle
};

// === EXPOSE GLOBALLY ===
// Make utils object available globally
window.utils = utils;

// Also expose individual functions for backward compatibility
window.showMessage = showMessage;
window.formatDate = formatDate;
window.safeGetElement = safeGetElement;
window.clearElementCache = clearElementCache;
window.formatCurrency = formatCurrency;
window.formatNumber = formatNumber;
window.isValidEmail = isValidEmail;
window.isValidDate = isValidDate;
window.getInitialsFromEmail = getInitialsFromEmail;
window.getUserDisplayName = getUserDisplayName;
window.getCalendarDimensions = getCalendarDimensions;
window.debounce = debounce;
window.throttle = throttle;

console.log('Utils module loaded and exposed globally');