import axios from 'axios';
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
		const url = `${HOST}/fetch-results-by-month/${formatDate}/Minidiswar/${mode}`;
		
		const response = await axios.get(url, {
			headers: {
				'Content-Type': 'application/json',
			},
		});
		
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
		
		// Merge data: backend updated numbers take priority
		return mergeMinidiswarData(manualData, autoData);
	} catch (error) {
		// If error, try to fetch auto mode as fallback
		try {
			return await fetchMinidiswarDataByMode(formatDate, 'auto');
		} catch (fallbackError) {
			return [];
		}
	}
};

