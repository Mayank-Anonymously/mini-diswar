/**
 * Calculates the next 15-minute interval time from the current time
 * Returns the time in milliseconds until the next interval
 * 
 * Examples:
 * - Current: 2:56 PM -> Next: 3:00 PM -> Returns milliseconds until 3:00 PM
 * - Current: 2:15 PM -> Next: 2:30 PM -> Returns milliseconds until 2:30 PM
 * - Current: 2:30 PM -> Next: 2:45 PM -> Returns milliseconds until 2:45 PM
 * - Current: 2:45 PM -> Next: 3:00 PM -> Returns milliseconds until 3:00 PM
 * - Current: 2:00 PM -> Next: 2:15 PM -> Returns milliseconds until 2:15 PM
 * 
 * @returns {number} Milliseconds until the next 15-minute interval
 */
export const getNextIntervalTime = () => {
	const now = new Date();
	const currentMinutes = now.getMinutes();
	const currentSeconds = now.getSeconds();
	
	// Calculate the next 15-minute slot (00, 15, 30, 45)
	// Always round up to the next slot
	let nextSlotMinutes = Math.ceil((currentMinutes + 1) / 15) * 15;
	
	// If we're already at or past a slot boundary (within same minute), go to next slot
	if (currentMinutes % 15 === 0 && currentSeconds >= 0) {
		// We're at a slot boundary, go to the next slot
		nextSlotMinutes = currentMinutes + 15;
	}
	
	// Calculate the next interval time
	const nextInterval = new Date(now);
	
	if (nextSlotMinutes >= 60) {
		// Move to next hour
		nextInterval.setHours(nextInterval.getHours() + 1);
		nextInterval.setMinutes(0);
	} else {
		nextInterval.setMinutes(nextSlotMinutes);
	}
	
	// Set seconds and milliseconds to 0 for exact timing
	nextInterval.setSeconds(0);
	nextInterval.setMilliseconds(0);
	
	// Calculate milliseconds until next interval
	const millisecondsUntilNext = nextInterval.getTime() - now.getTime();
	
	// Ensure we return at least 1000ms (1 second) to avoid immediate execution
	// But if we're very close (less than 1 second), wait for the next slot
	if (millisecondsUntilNext < 1000) {
		// We're very close to the slot, go to next one
		nextInterval.setMinutes(nextInterval.getMinutes() + 15);
		if (nextInterval.getMinutes() >= 60) {
			nextInterval.setHours(nextInterval.getHours() + 1);
			nextInterval.setMinutes(0);
		}
		return nextInterval.getTime() - now.getTime();
	}
	
	return millisecondsUntilNext;
};

/**
 * Gets the next 15-minute interval as a Date object
 * @returns {Date} Date object representing the next 15-minute interval
 */
export const getNextIntervalDate = () => {
	const now = new Date();
	const currentMinutes = now.getMinutes();
	
	// Calculate minutes until next 15-minute slot
	const nextSlotMinutes = Math.ceil((currentMinutes + 1) / 15) * 15;
	
	// Calculate the next interval time
	const nextInterval = new Date(now);
	
	if (nextSlotMinutes >= 60) {
		// Move to next hour
		nextInterval.setHours(nextInterval.getHours() + 1);
		nextInterval.setMinutes(0);
	} else {
		nextInterval.setMinutes(nextSlotMinutes);
	}
	
	// Set seconds and milliseconds to 0 for exact timing
	nextInterval.setSeconds(0);
	nextInterval.setMilliseconds(0);
	
	return nextInterval;
};

