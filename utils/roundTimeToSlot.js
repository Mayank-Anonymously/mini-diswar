/**
 * Rounds a time string UP to the next 15-minute slot (00, 15, 30, 45)
 * 
 * Examples:
 * - "1:02 PM" -> "1:15 PM" (rounds up)
 * - "1:14 PM" -> "1:15 PM" (rounds up)
 * - "1:16 PM" -> "1:30 PM" (rounds up)
 * - "1:30 PM" -> "1:30 PM" (already on slot)
 * - "2:56 PM" -> "3:00 PM" (rounds up to next hour)
 * - "2:42 PM" -> "2:45 PM" (rounds up)
 * - "2:28 PM" -> "2:30 PM" (rounds up)
 * 
 * @param {string} timeStr - Time string in 12-hour (AM/PM) or 24-hour format
 * @returns {string} Rounded time string in same format as input
 */
export const roundTimeToSlot = (timeStr) => {
	if (!timeStr || typeof timeStr !== 'string') {
		return timeStr || '';
	}

	try {
		let hours, minutes;
		const hasAMPM = /AM|PM/i.test(timeStr);
		
		// Parse time
		if (hasAMPM) {
			// 12-hour format: "1:02 AM" or "12:30 PM"
			const parts = timeStr.trim().split(/\s+/);
			if (parts.length < 2) return timeStr;
			
			const timePart = parts[0];
			const period = parts[1].toUpperCase();
			const [hoursStr, minutesStr] = timePart.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);
			
			if (isNaN(hours) || isNaN(minutes)) return timeStr;
			
			// Convert to 24-hour for calculation
			if (period === 'PM' && hours !== 12) {
				hours += 12;
			} else if (period === 'AM' && hours === 12) {
				hours = 0;
			}
		} else {
			// 24-hour format: "13:28" or "1:15"
			const [hoursStr, minutesStr] = timeStr.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);
			
			if (isNaN(hours) || isNaN(minutes)) return timeStr;
		}

		// Round UP to next 15-minute slot
		let slotMinutes = Math.ceil(minutes / 15) * 15;
		let finalHours = hours;
		
		// If rounding up pushes minutes to 60, move to next hour
		if (slotMinutes >= 60) {
			slotMinutes = 0;
			finalHours = (hours + 1) % 24;
		}

		// Format back to original format
		if (hasAMPM) {
			const period = finalHours >= 12 ? 'PM' : 'AM';
			let displayHours = finalHours;
			
			// Convert back to 12-hour format
			if (finalHours === 0) {
				displayHours = 12; // 12 AM
			} else if (finalHours > 12) {
				displayHours = finalHours - 12;
			}
			
			const formattedMinutes = String(slotMinutes).padStart(2, '0');
			return `${displayHours}:${formattedMinutes} ${period}`;
		} else {
			const formattedHours = String(finalHours).padStart(2, '0');
			const formattedMinutes = String(slotMinutes).padStart(2, '0');
			return `${formattedHours}:${formattedMinutes}`;
		}
	} catch (error) {
		console.error('Error rounding time:', error);
		return timeStr;
	}
};
