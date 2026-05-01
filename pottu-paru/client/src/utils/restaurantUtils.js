/**
 * Checks if a restaurant is currently open based on its operating hours,
 * weekly holiday, and emergency close status.
 * 
 * @param {Object} restaurant - The restaurant object from Firestore
 * @returns {Boolean} - True if open, false if closed
 */
export const isRestaurantOpen = (restaurant) => {
  if (!restaurant) return false;
  
  // 1. Check Emergency Close Toggle
  if (restaurant.isTemporarilyClosed) return false;

  const now = new Date();
  
  // 2. Check Weekly Holiday
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDay = days[now.getDay()];
  if (restaurant.weeklyHoliday && restaurant.weeklyHoliday !== 'None') {
    if (restaurant.weeklyHoliday === currentDay) return false;
  }

  // 3. Check Operating Hours
  const currentHour = now.getHours();
  const currentMin = now.getMinutes();
  const currentTimeInMins = currentHour * 60 + currentMin;
  
  const [openH, openM] = (restaurant.openingTime || '09:00').split(':').map(Number);
  const [closeH, closeM] = (restaurant.closingTime || '22:00').split(':').map(Number);
  
  const openTimeInMins = openH * 60 + openM;
  const closeTimeInMins = closeH * 60 + closeM;

  // Handle overnight hours (e.g., 6 PM to 2 AM)
  if (closeTimeInMins < openTimeInMins) {
    return currentTimeInMins >= openTimeInMins || currentTimeInMins <= closeTimeInMins;
  }

  return currentTimeInMins >= openTimeInMins && currentTimeInMins <= closeTimeInMins;
};

/**
 * Returns a human-readable status string for the restaurant.
 * Example: "OPEN NOW • Closes at 10:00 PM"
 */
export const getRestaurantStatusString = (restaurant) => {
  const isOpen = isRestaurantOpen(restaurant);
  
  if (restaurant?.isTemporarilyClosed) {
    return {
      status: 'CLOSED',
      message: 'Temporarily Closed',
      color: '#DC2626'
    };
  }

  if (isOpen) {
    const [closeH, closeM] = (restaurant.closingTime || '22:00').split(':').map(Number);
    const ampm = closeH >= 12 ? 'PM' : 'AM';
    const displayH = closeH % 12 || 12;
    const displayM = closeM.toString().padStart(2, '0');
    
    return {
      status: 'OPEN',
      message: `Open Now • Closes at ${displayH}:${displayM} ${ampm}`,
      color: '#059669'
    };
  } else {
    const [openH, openM] = (restaurant.openingTime || '09:00').split(':').map(Number);
    const ampm = openH >= 12 ? 'PM' : 'AM';
    const displayH = openH % 12 || 12;
    const displayM = openM.toString().padStart(2, '0');
    
    return {
      status: 'CLOSED',
      message: `Closed Now • Opens at ${displayH}:${displayM} ${ampm}`,
      color: '#DC2626'
    };
  }
};
