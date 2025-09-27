// === FIXED CALENDAR.JS - WITH GLOBAL EXPOSURE ===

// Calendar functions
function setCurrentDate() {
    if (typeof window !== 'undefined') {
        window.currentDate = new Date();
    }
}

// Updated generateCalendar function with better mobile handling
function generateCalendar() {
    const calendarGrid = window.utils?.safeGetElement('calendarGrid');
    const monthYear = window.utils?.safeGetElement('monthYear');
    
    if (!calendarGrid) {
        console.error('Calendar grid element not found');
        return;
    }
    
    const currentDate = window.currentDate || new Date();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    
    if (!account) {
        console.warn('No current account available for calendar generation');
        return;
    }
    
    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    
    if (monthYear) {
        monthYear.textContent = `${monthNames[month]} ${year}`;
    }
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = (firstDay.getDay() + 6) % 7; // Monday = 0
    
    // Clear existing calendar
    calendarGrid.innerHTML = '';
    calendarGrid.className = 'calendar-grid'; // Reset any additional classes
    
    // Calculate total cells needed (always 42 for 6 weeks)
    const totalCells = 42;
    
    // Generate all cells
    for (let cellIndex = 0; cellIndex < totalCells; cellIndex++) {
        const dayOffset = cellIndex - startingDayOfWeek;
        const date = new Date(year, month, dayOffset + 1);
        const isCurrentMonth = date.getMonth() === month;
        
        const dayCell = createDayCell(date, !isCurrentMonth);
        calendarGrid.appendChild(dayCell);
    }
    
    // Update calendar statistics
    updateCalendarStats();
}

// Updated createDayCell function with better mobile optimization
function createDayCell(date, isOtherMonth) {
    const dayCell = document.createElement('div');
    dayCell.className = 'day-cell';
    
    if (isOtherMonth) {
        dayCell.classList.add('other-month');
    }
    
    const dateKey = window.utils?.formatDate(date);
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    const dayData = account?.tradeData?.[dateKey];
    
    // Check if this is today
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    if (isToday) {
        dayCell.classList.add('today');
    }
    
    // Create day content structure
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = date.getDate();
    
    dayCell.appendChild(dayNumber);
    
    if (dayData && dayData.trades > 0) {
        // Add profit/loss styling
        dayCell.classList.add(dayData.profit > 0 ? 'profit' : 'loss');
        
        // Create profit amount element
        const profitAmount = document.createElement('div');
        profitAmount.className = `profit-amount ${dayData.profit > 0 ? 'positive' : 'negative'}`;
        
        // Format profit amount - truncate if too long on mobile
        let profitText = `${dayData.profit > 0 ? '+' : ''}$${dayData.profit.toFixed(2)}`;
        
        // On mobile, show shorter format for large numbers
        if (window.innerWidth <= 479 && Math.abs(dayData.profit) >= 1000) {
            const shortProfit = (dayData.profit / 1000).toFixed(1);
            profitText = `${dayData.profit > 0 ? '+' : ''}$${shortProfit}k`;
        }
        
        profitAmount.textContent = profitText;
        dayCell.appendChild(profitAmount);
        
        // Create trade count element
        const tradeCount = document.createElement('div');
        tradeCount.className = 'trade-count';
        
        // Shorter format on mobile
        let tradeText = `${dayData.trades} trade${dayData.trades !== 1 ? 's' : ''}`;
        if (window.innerWidth <= 479) {
            tradeText = `${dayData.trades}T`; // Abbreviated format
        }
        
        tradeCount.textContent = tradeText;
        dayCell.appendChild(tradeCount);
    }
    
    // Add click handler
    dayCell.addEventListener('click', (e) => {
        e.preventDefault();
        handleDayCellClick(date, dateKey, account);
    });
    
    // Add touch handling for mobile
    if ('ontouchstart' in window) {
        dayCell.addEventListener('touchstart', (e) => {
            dayCell.style.backgroundColor = 'rgba(99, 102, 241, 0.12)';
        });
        
        dayCell.addEventListener('touchend', (e) => {
            setTimeout(() => {
                dayCell.style.backgroundColor = '';
            }, 150);
        });
    }
    
    return dayCell;
}

// Separate function to handle day cell clicks
function handleDayCellClick(date, dateKey, account) {
    window.selectedDate = date;
    const dayTrades = account?.trades?.filter(trade => trade.date === dateKey) || [];
    
    if (dayTrades.length > 0) {
        if (window.openDayTradesModal) {
            window.openDayTradesModal(date);
        }
    } else {
        if (window.openModal) {
            window.openModal('trade');
        }
    }
}

// New function to update calendar statistics
function updateCalendarStats() {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account || !window.currentDate) return;
    
    const currentMonth = window.currentDate.getMonth();
    const currentYear = window.currentDate.getFullYear();
    
    // Calculate monthly statistics
    let monthlyPnL = 0;
    let monthlyTrades = 0;
    
    Object.entries(account.tradeData || {}).forEach(([dateKey, dayData]) => {
        const tradeDate = new Date(dateKey);
        if (tradeDate.getMonth() === currentMonth && tradeDate.getFullYear() === currentYear) {
            monthlyPnL += dayData.profit || 0;
            monthlyTrades += dayData.trades || 0;
        }
    });
    
    // Update any monthly summary elements if they exist
    const monthlyPnLElement = document.querySelector('.monthly-pnl');
    const monthlyTradesElement = document.querySelector('.monthly-trades-count');
    
    if (monthlyPnLElement) {
        monthlyPnLElement.textContent = `${monthlyPnL >= 0 ? '+' : ''}$${monthlyPnL.toFixed(2)}`;
        monthlyPnLElement.className = `monthly-pnl ${monthlyPnL >= 0 ? 'positive' : 'negative'}`;
    }
    
    if (monthlyTradesElement) {
        monthlyTradesElement.textContent = `${monthlyTrades} trades this month`;
    }
}

// Enhanced change month function with better mobile handling
function changeMonth(direction) {
    if (!window.currentDate) {
        window.currentDate = new Date();
    }
    
    window.currentDate.setMonth(window.currentDate.getMonth() + direction);
    
    // Add loading state for better UX
    const calendarGrid = window.utils?.safeGetElement('calendarGrid');
    if (calendarGrid) {
        calendarGrid.style.opacity = '0.7';
        calendarGrid.style.pointerEvents = 'none';
    }
    
    // Small delay to show loading state, then regenerate calendar
    setTimeout(() => {
        generateCalendar();
        if (calendarGrid) {
            calendarGrid.style.opacity = '';
            calendarGrid.style.pointerEvents = '';
        }
    }, 100);
}

// Function to handle window resize and regenerate calendar if needed
function handleCalendarResize() {
    let resizeTimeout;
    
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            // Only regenerate if we're on the dashboard page
            const dashboardPage = document.getElementById('dashboardPage');
            if (dashboardPage && dashboardPage.classList.contains('active')) {
                generateCalendar();
            }
        }, 250);
    });
}

function refreshCalendarAfterTradeUpdate(tradeDate, pnlChange, tradeCountChange) {
    const account = window.getCurrentAccount ? window.getCurrentAccount() : null;
    if (!account) return;
    
    const dateKey = window.utils?.formatDate(new Date(tradeDate));
    if (!dateKey) return;
    
    // Update local trade data
    if (account.tradeData[dateKey]) {
        account.tradeData[dateKey].profit += pnlChange;
        account.tradeData[dateKey].trades += tradeCountChange;
        
        // Remove entry if no trades left
        if (account.tradeData[dateKey].trades <= 0) {
            delete account.tradeData[dateKey];
        }
    } else if (tradeCountChange > 0) {
        account.tradeData[dateKey] = {
            profit: pnlChange,
            trades: tradeCountChange
        };
    }
    
    // Regenerate only the affected day cell instead of entire calendar for better performance
    const affectedCell = document.querySelector(`[data-date="${dateKey}"]`);
    if (affectedCell) {
        const newCell = createDayCell(new Date(tradeDate), false);
        affectedCell.parentNode.replaceChild(newCell, affectedCell);
    } else {
        // Fallback to full regeneration
        generateCalendar();
    }
}

// === EXPOSE GLOBALLY ===
window.setCurrentDate = setCurrentDate;
window.generateCalendar = generateCalendar;
window.createDayCell = createDayCell;
window.handleDayCellClick = handleDayCellClick;
window.updateCalendarStats = updateCalendarStats;
window.changeMonth = changeMonth;
window.handleCalendarResize = handleCalendarResize;
window.refreshCalendarAfterTradeUpdate = refreshCalendarAfterTradeUpdate;

// Initialize calendar resize handler
if (typeof window !== 'undefined') {
    handleCalendarResize();
}

console.log('Calendar module loaded and exposed globally');