import httpClient from '../httpClient';
import { HOST } from '../static';
import moment from 'moment';

/**
 * Fetches Minidiswar data for a specific date with mode
 * @param {string} date - Date in YYYY-MM-DD format (optional, defaults to today)
 * @param {string} mode - Mode: 'auto' or 'manual' (optional, defaults to 'auto')
 * @returns {Promise} Promise that resolves to the Minidiswar data
 */
export const fetchMinidiswarDataByMode = async (date = null, mode = 'auto') => {
	try {
		const formatDate = date || moment().format('YYYY-MM-DD');
		const url = `/fetch-results-by-month/${formatDate}/Minidiswar/${mode}`;

		const response = await httpClient.get(url);

		// API returns data in response.data.data format (same as FetchResultsWithDate)
		return response.data.data || response.data || []; // Return the data array
	} catch (error) {
		// Return empty array on error instead of throwing
		return [];
	}
};

/**
 * Merges manual and auto data at time slot level
 * Manual (backend updated) numbers take priority over auto numbers
 */
const mergeMinidiswarData = (manualData, autoData) => {
	if (!manualData || !Array.isArray(manualData) || manualData.length === 0) {
		return autoData || [];
	}

	if (!autoData || !Array.isArray(autoData) || autoData.length === 0) {
		return manualData;
	}

	// Find Minidiswar category in both
	const manualCategory = manualData.find(item => item && item.categoryname === 'Minidiswar');
	const autoCategory = autoData.find(item => item && item.categoryname === 'Minidiswar');

	if (!manualCategory || !autoCategory) {
		// If one doesn't have Minidiswar, return the one that does
		return manualCategory ? manualData : autoData;
	}

	// Merge results by date
	const mergedResult = [];
	const manualResults = manualCategory.result || [];
	const autoResults = autoCategory.result || [];

	// Create a map of dates from manual data
	const manualDatesMap = new Map();
	manualResults.forEach(res => {
		const date = res.date || res.Date || res.DATE;
		if (date) {
			manualDatesMap.set(date, res);
		}
	});

	// Process each date
	const allDates = new Set();
	manualResults.forEach(res => {
		const date = res.date || res.Date || res.DATE;
		if (date) allDates.add(date);
	});
	autoResults.forEach(res => {
		const date = res.date || res.Date || res.DATE;
		if (date) allDates.add(date);
	});

	// Merge for each date
	allDates.forEach(date => {
		const manualRes = manualDatesMap.get(date);
		const autoRes = autoResults.find(res => {
			const resDate = res.date || res.Date || res.DATE;
			return resDate === date;
		});

		if (manualRes && autoRes) {
			// Merge times: manual takes priority
			const manualTimes = manualRes.times || [];
			const autoTimes = autoRes.times || [];

			// Create map of times from manual (priority)
			const timesMap = new Map();
			autoTimes.forEach(timeItem => {
				const time = timeItem.time || timeItem.Time || timeItem.TIME || timeItem.timeStr;
				if (time) {
					const timeKey = time.trim().replace(/\s+/g, '').toUpperCase();
					timesMap.set(timeKey, timeItem);
				}
			});

			// Override with manual times (backend updated numbers)
			manualTimes.forEach(timeItem => {
				const time = timeItem.time || timeItem.Time || timeItem.TIME || timeItem.timeStr;
				if (time) {
					const timeKey = time.trim().replace(/\s+/g, '').toUpperCase();
					timesMap.set(timeKey, timeItem); // Manual takes priority
				}
			});

			mergedResult.push({
				...manualRes,
				times: Array.from(timesMap.values()),
			});
		} else if (manualRes) {
			mergedResult.push(manualRes);
		} else if (autoRes) {
			mergedResult.push(autoRes);
		}
	});

	// Return merged data structure
	return [{
		...manualCategory,
		result: mergedResult,
	}];
};

/**
 * Enforces strict time gating rule: Data is only visible 5 minutes after server timestamp (updatedAt/createdAt)
 * @param {Array} data - The data array to filter
 * @returns {Array} - Filtered data satisfying the time condition
 */
const filterRestrictedData = (data) => {
	if (!data || !Array.isArray(data)) return [];

	const now = moment();

	return data.map(category => {
		if (!category || !category.result || !Array.isArray(category.result)) return category;

		const filteredResult = category.result.map(dayResult => {
			if (!dayResult || !dayResult.times || !Array.isArray(dayResult.times)) return dayResult;

			const filteredTimes = dayResult.times.filter(timeItem => {
				// Check for timestamp fields
				const timestamp = timeItem.updatedAt || timeItem.updated_at || timeItem.createdAt || timeItem.created_at;

				if (timestamp) {
					// STRICT RULE: Current Time >= Record Timestamp + 5 Minutes
					// Using moment to parse ensures timezone safety if string contains offset
					const recordTime = moment(timestamp);
					if (!recordTime.isValid()) return true; // Fallback if invalid

					const visibleTime = recordTime.add(5, 'minutes');

					// If current time is BEFORE visible time, HIDE IT
					if (now.isBefore(visibleTime)) {
						return false;
					}
				}
				// If no timestamp, we cannot enforce the rule, so we allow it (or strictly hide if required, but allowing is safer to avoid empty screens if API lacks field)
				return true;
			});

			return { ...dayResult, times: filteredTimes };
		});

		return { ...category, result: filteredResult };
	});
};

/**
 * Fetches Minidiswar data with priority: backend updated (manual) > auto
 * Merges data at time slot level - if backend has updated number for a time, use it; otherwise use auto
 * @param {string} date - Date in YYYY-MM-DD format (optional, defaults to today)
 * @returns {Promise} Promise that resolves to merged Minidiswar data
 */
export const fetchMinidiswarData = async (date = null) => {
	try {
		const formatDate = date || moment().format('YYYY-MM-DD');

		// Fetch both manual (backend updated) and auto mode data in parallel
		const [manualData, autoData] = await Promise.all([
			fetchMinidiswarDataByMode(formatDate, 'manual'),
			fetchMinidiswarDataByMode(formatDate, 'auto'),
		]);

		// Apply Strict Time Gate Filter BEFORE merging
		// This ensures that "future" or "just added" data is filtered out before it can override anything
		const safeManualData = filterRestrictedData(manualData);
		const safeAutoData = filterRestrictedData(autoData);

		// Merge data: backend updated numbers take priority
		return mergeMinidiswarData(safeManualData, safeAutoData);
	} catch (error) {
		// If error, try to fetch auto mode as fallback
		try {
			const autoData = await fetchMinidiswarDataByMode(formatDate, 'auto');
			return filterRestrictedData(autoData);
		} catch (fallbackError) {
			return [];
		}
	}
};

