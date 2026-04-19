import React, { useEffect, useCallback, useMemo } from 'react';
import {
	View,
	FlatList,
	StyleSheet,
	Text,
	ImageBackground,
	TouchableOpacity,
	ActivityIndicator,
	Platform,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchResults } from '../../components/redux/slices/resultSlice';
import moment from 'moment';

// Image imports
import mini from '../../assets/tiles/minidisawar.png';
import ghaziabad from '../../assets/tiles/ghaziabad.png';
import delhi from '../../assets/tiles/delhi.png';
import gurgaon from '../../assets/tiles/gurgaon.png';
import ganesh from '../../assets/tiles/ganesh.png';
import faridabad from '../../assets/tiles/faridabad.png';
import desawar from '../../assets/tiles/deshwar.png';
import gali from '../../assets/tiles/gali.png';

import LiveIndicator from '../../components/LiveIndicator';
import { setSelectedResult } from '../../components/redux/slices/selectedResultSlice';
import Marquee from '../../components/marquee';
import { roundTimeToSlot } from '../../utils/roundTimeToSlot';
import { getNextIntervalTime } from '../../utils/getNextIntervalTime';
import { fetchMinidiswarData } from '../../utils/Apicall/fetchMinidiswarData';
import LotteryView from './LotteryView';
import SpinWheelView from './SpinWheelView';

// momentnow will be calculated inside component to ensure it updates

// Map for images (substring match on category name, lowercased)
const imageMap = {
	minidiswar: mini,
	delhi: delhi,
	gurgaon: gurgaon,
	ganesh: ganesh,
	faridabad: faridabad,
	desawar: desawar,
	dishawar: desawar,
	diswar: desawar,
	gali: gali,
	ghaziabad: ghaziabad,
};

/** Home grid always shows these markets (order). No API row → blank tile */
const HOME_MARKET_SLOTS = [
	'Gali',
	'Ghaziabad',
	'Faridabad',
	'Delhi',
	'Gurgaon',
	'Ganesh',
	'Desawar',
];

const normalizeMarketKey = (s) =>
	String(s || '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '');

const apiRowMatchesSlot = (apiCategoryName, slotLabel) => {
	const a = normalizeMarketKey(apiCategoryName);
	const b = normalizeMarketKey(slotLabel);
	if (!a || !b) return false;
	return a === b || a.includes(b) || b.includes(a);
};

/** Merge API categories with fixed slots — placeholders use empty `result` */
function buildHomeGridData(apiData) {
	const list = Array.isArray(apiData)
		? apiData.filter((x) => x?.categoryname && x.categoryname !== 'Minidiswar')
		: [];
	const consumed = new Set();
	const rows = [];

	const takeForSlot = (slot) => {
		for (let i = 0; i < list.length; i++) {
			if (consumed.has(i)) continue;
			if (apiRowMatchesSlot(list[i].categoryname, slot)) {
				consumed.add(i);
				return list[i];
			}
		}
		return null;
	};

	HOME_MARKET_SLOTS.forEach((slot) => {
		const m = takeForSlot(slot);
		if (m) rows.push(m);
		else {
			rows.push({
				categoryname: slot,
				result: [],
				date: null,
				mode: 'auto',
				_id: `home-slot-${normalizeMarketKey(slot)}`,
				__homePlaceholder: true,
			});
		}
	});

	list.forEach((it, idx) => {
		if (consumed.has(idx)) return;
		rows.push(it);
	});

	return rows;
}

/** Resolve tile background image or null → fallback View is used */
const getTileImageSource = (categoryName) => {
	if (!categoryName) return null;
	const key = String(categoryName).toLowerCase();
	for (const k in imageMap) {
		if (key.includes(k)) return imageMap[k];
	}
	return null;
};

/** Unwrap [{ result: [...] }] one level if API nests categories */
const unwrapCategoryResultArray = (rawResult) => {
	if (!Array.isArray(rawResult) || rawResult.length === 0) return rawResult;
	const first = rawResult[0];
	if (
		first &&
		typeof first === 'object' &&
		Array.isArray(first.result) &&
		!Array.isArray(first.times) &&
		first.time == null
	) {
		return unwrapCategoryResultArray(first.result);
	}
	return rawResult;
};

/**
 * API often returns [{ date, times: [{ time, number }] }]; home was only reading flat [0].time.
 */
const flattenCategoryResultsForHome = (rawResult, todayStr, mode) => {
	const unwrapped = unwrapCategoryResultArray(rawResult);
	if (!Array.isArray(unwrapped)) return [];

	const rows = [];
	const relaxedRows = [];

	unwrapped.forEach((entry) => {
		if (!entry || typeof entry !== 'object') return;

		if (Array.isArray(entry.times) && entry.times.length > 0) {
			const dayRaw = entry.date || entry.Date || entry.DATE;
			const dayOk =
				!dayRaw ||
				dayRaw === todayStr ||
				moment(dayRaw).format('YYYY-MM-DD') === todayStr;

			entry.times.forEach((t) => {
				const tm = t?.time ?? t?.Time ?? t?.TIME ?? t?.timeStr;
				const num = t?.number ?? t?.Number ?? t?.NUMBER;
				if (tm == null || num == null || num === '') return;
				const row = { time: String(tm), number: num };
				if (dayOk) rows.push(row);
				relaxedRows.push(row);
			});
			return;
		}

		const timeVal =
			mode === 'scraper'
				? entry.date || entry.time || entry.Time
				: entry.time || entry.Time;
		const numVal = entry.number ?? entry.Number ?? entry.NUMBER;
		if (timeVal != null && numVal != null && numVal !== '') {
			const row = { time: String(timeVal), number: numVal };
			rows.push(row);
			relaxedRows.push(row);
		}
	});

	return rows.length > 0 ? rows : relaxedRows;
};

// Helper function to parse time string to minutes for comparison
const parseTimeToMinutes = (timeStr) => {
	if (!timeStr) return null;
	try {
		const timeFormat = timeStr.match(/AM|PM/i) ? 'h:mm A' : 'H:mm';
		const m = moment(timeStr, timeFormat);
		if (!m.isValid()) return null;
		return m.hours() * 60 + m.minutes();
	} catch (error) {
		return null;
	}
};

const pickLatestResultRow = (rows) => {
	if (!rows || rows.length === 0) return null;
	const sorted = [...rows].sort((a, b) => {
		const am = parseTimeToMinutes(a.time);
		const bm = parseTimeToMinutes(b.time);
		return (am || 0) - (bm || 0);
	});
	return sorted[sorted.length - 1];
};

// Helper function to get current time in minutes for comparison
// Includes seconds for more accurate comparison to prevent early display
const getCurrentTimeInMinutes = () => {
	const now = new Date();
	const hours = now.getHours();
	const minutes = now.getMinutes();
	const seconds = now.getSeconds();
	// Convert to total minutes with seconds as decimal for precision
	return hours * 60 + minutes + (seconds / 60);
};

// Helper function to get the current 15-minute slot (rounds DOWN)
// Example: 3:14 PM -> 3:00 PM slot, 3:15 PM -> 3:15 PM slot
const getCurrentSlotTime = () => {
	const now = new Date();
	const hours = now.getHours();
	const minutes = now.getMinutes();

	// Round DOWN to 15-minute slot (00, 15, 30, 45)
	const slotMinutes = Math.floor(minutes / 15) * 15;

	// Format as "HH:MM AM/PM"
	const period = hours >= 12 ? 'PM' : 'AM';
	let displayHours = hours;

	if (hours === 0) {
		displayHours = 12; // 12 AM
	} else if (hours > 12) {
		displayHours = hours - 12;
	}

	const formattedMinutes = String(slotMinutes).padStart(2, '0');
	return `${displayHours}:${formattedMinutes} ${period}`;
};

// Helper function to get current slot time in minutes for comparison
const getCurrentSlotTimeInMinutes = () => {
	const now = new Date();
	const hours = now.getHours();
	const minutes = now.getMinutes();

	// Round DOWN to 15-minute slot
	const slotMinutes = Math.floor(minutes / 15) * 15;

	return hours * 60 + slotMinutes;
};

// Helper function to calculate next result time (current time + 15 minutes)
const calculateNextResultTime = (currentTimeStr) => {
	if (!currentTimeStr) return '';

	try {
		const hasAMPM = /AM|PM/i.test(currentTimeStr);
		let hours, minutes;

		if (hasAMPM) {
			const parts = currentTimeStr.trim().split(/\s+/);
			if (parts.length < 2) return '';
			const timePart = parts[0];
			const period = parts[1].toUpperCase();
			const [hoursStr, minutesStr] = timePart.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);

			if (period === 'PM' && hours !== 12) hours += 12;
			else if (period === 'AM' && hours === 12) hours = 0;
		} else {
			const [hoursStr, minutesStr] = currentTimeStr.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);
		}

		if (isNaN(hours) || isNaN(minutes)) return '';

		// Add 15 minutes
		let totalMinutes = hours * 60 + minutes + 15;
		let nextHours = Math.floor(totalMinutes / 60) % 24;
		let nextMinutes = totalMinutes % 60;

		// Format back
		if (hasAMPM) {
			const period = nextHours >= 12 ? 'PM' : 'AM';
			let displayHours = nextHours;
			if (nextHours === 0) displayHours = 12;
			else if (nextHours > 12) displayHours = nextHours - 12;
			return `${displayHours}:${String(nextMinutes).padStart(2, '0')} ${period}`;
		} else {
			return `${String(nextHours).padStart(2, '0')}:${String(nextMinutes).padStart(2, '0')}`;
		}
	} catch (error) {
		return '';
	}
};

// Single item (memoized for performance)
// Custom comparison to ensure updates when results change
const Item = React.memo(({ title, next_result, results }) => {
	const tileSource = useMemo(() => getTileImageSource(title), [title]);

	const result = useMemo(() => {
		if (title === 'Minidiswar') {
			if (results && Array.isArray(results) && results.length > 0) {
				const currentTimeMinutes = getCurrentTimeInMinutes();
				const currentSlotMinutes = getCurrentSlotTimeInMinutes();

				const validResults = results.filter((item) => {
					const itemMinutes = parseTimeToMinutes(item.time);
					return itemMinutes !== null && currentTimeMinutes >= itemMinutes;
				});

				if (validResults.length > 0) {
					const currentSlotResult = validResults.find((item) => {
						const itemMinutes = parseTimeToMinutes(item.time);
						return itemMinutes !== null && itemMinutes === currentSlotMinutes;
					});

					const topResult = currentSlotResult || validResults[0];

					if (topResult && topResult.time && topResult.number !== undefined) {
						return {
							time: topResult.time,
							number: topResult.number,
						};
					}
				}
			}
			return null;
		}
		return pickLatestResultRow(results);
	}, [title, results]);

	const nextResultTime = useMemo(() => {
		if (title === 'Minidiswar' && result?.time) {
			return calculateNextResultTime(result.time);
		}
		return next_result || '--';
	}, [title, result, next_result]);

	const cardBody = (
		<View style={styles.cardBody}>
			<View style={styles.row}>
				<Text style={styles.title} numberOfLines={2}>
					{title}
				</Text>
				{title === 'Minidiswar' && <LiveIndicator />}
			</View>

			<Text style={styles.number}>{result?.number ?? 'XX'}</Text>
			<Text style={styles.time}>{result?.time ?? '--'}</Text>

			<View style={styles.nextResultBox}>
				<Text style={styles.nextResultText}>Next Result: {nextResultTime}</Text>
			</View>
		</View>
	);

	if (tileSource) {
		return (
			<ImageBackground
				style={styles.item}
				source={tileSource}
				imageStyle={{ borderRadius: 12, resizeMode: 'cover' }}>
				{cardBody}
			</ImageBackground>
		);
	}

	return (
		<View style={[styles.item, styles.itemFallback]}>
			<Text style={styles.fallbackWaterMark} pointerEvents='none'>
				{(title || '?').trim().slice(0, 4).toUpperCase()}
			</Text>
			{cardBody}
		</View>
	);
}, (prevProps, nextProps) => {
	// Custom comparison: only re-render if title, next_result, or results actually changed
	if (prevProps.title !== nextProps.title) return false;
	if (prevProps.next_result !== nextProps.next_result) return false;

	// For Minidiswar, check if results changed
	if (prevProps.title === 'Minidiswar' && nextProps.title === 'Minidiswar') {
		const prevTop = prevProps.results?.[0];
		const nextTop = nextProps.results?.[0];

		// Re-render if top result changed (time or number)
		if (!prevTop && !nextTop) return true; // Both null, no change
		if (!prevTop || !nextTop) return false; // One is null, change detected
		if (prevTop.time !== nextTop.time) return false; // Time changed
		if (prevTop.number !== nextTop.number) return false; // Number changed
		return true; // No change
	}

	// For other items, simple comparison
	return prevProps.results === nextProps.results;
});

const HomeScreen = () => {
	const navigation = useNavigation();
	const dispatch = useDispatch();
	const { data, status, error } = useSelector((state) => state.results);

	const gridData = useMemo(() => buildHomeGridData(data), [data]);
	const momentnow = moment().format('YYYY-MM-DD');

	// State to force re-render every minute for time-based filtering
	const [currentMinute, setCurrentMinute] = React.useState(new Date().getMinutes());

	// Update current minute every minute to trigger re-renders for time filtering
	React.useEffect(() => {
		const interval = setInterval(() => {
			setCurrentMinute(new Date().getMinutes());
		}, 60000); // Update every minute

		return () => clearInterval(interval);
	}, []);

	// State for Minidiswar data from specific API
	const [minidiswarData, setMinidiswarData] = React.useState(null);
	const [activeTab, setActiveTab] = React.useState('Minidiswar');

	// Create a unique key from data to force FlatList updates
	// This ensures Minidiswar data updates when new data arrives
	const dataKey = useMemo(() => {
		// If Minidiswar data from API is available, use it for the key
		if (minidiswarData && Array.isArray(minidiswarData)) {
			const todayResults = minidiswarData
				.filter((ite) => ite && ite.date === momentnow)
				.flatMap((it) => it.times || []);
			if (todayResults.length > 0) {
				const latest = todayResults[todayResults.length - 1];
				return `minidiswar-${latest?.time}-${latest?.number}-${currentMinute}`;
			}
		}

		// Fallback to regular data
		if (!data || data.length === 0) return `empty-${currentMinute}`;
		const minidiswarItem = data.find(item => item.categoryname === 'Minidiswar');
		if (minidiswarItem && minidiswarItem.result) {
			// Create key from latest result time and number
			const todayResults = minidiswarItem.result
				.filter((ite) => ite.date === momentnow)
				.flatMap((it) => it.times || []);
			if (todayResults.length > 0) {
				const latest = todayResults[todayResults.length - 1];
				return `${latest?.time}-${latest?.number}-${currentMinute}`;
			}
		}
		return JSON.stringify(data.map(item => item._id)) + `-${currentMinute}`;
	}, [data, momentnow, minidiswarData, currentMinute]);

	// Process Minidiswar data for box display
	// Logic: Show number for current 15-minute slot, if not available show previous slot's number
	const minidiswarBoxData = useMemo(() => {
		let topResult = null;
		let nextResultTime = '--';

		// Try API data first, then fallback to Redux data
		const apiData = minidiswarData;
		const reduxData = data?.find(item => item.categoryname === 'Minidiswar')?.result;
		const today = momentnow;
		const currentTimeMinutes = getCurrentTimeInMinutes();
		const currentSlotMinutes = getCurrentSlotTimeInMinutes();

		// Extract times array from the correct structure
		// API structure: [{ categoryname: "Minidiswar", result: [{ date: "2025-12-01", times: [...] }] }]
		// Redux structure: [{ date: "2025-12-01", times: [...] }]

		let timesArray = [];

		if (apiData && Array.isArray(apiData) && apiData.length > 0) {
			// Find Minidiswar category object
			const minidiswarCategory = apiData.find(item =>
				item && item.categoryname === 'Minidiswar'
			);

			if (minidiswarCategory && minidiswarCategory.result && Array.isArray(minidiswarCategory.result)) {
				// Find today's result in the result array
				const todayResult = minidiswarCategory.result.find(resItem => {
					const itemDate = resItem.date || resItem.Date || resItem.DATE;
					return itemDate === today ||
						moment(itemDate).format('YYYY-MM-DD') === today;
				});

				if (todayResult && todayResult.times && Array.isArray(todayResult.times)) {
					timesArray = todayResult.times;
				} else {
					// If today not found, use the latest result (first or last)
					const latestResult = minidiswarCategory.result[0] || minidiswarCategory.result[minidiswarCategory.result.length - 1];
					if (latestResult && latestResult.times && Array.isArray(latestResult.times)) {
						timesArray = latestResult.times;
					}
				}
			}
		} else if (reduxData && Array.isArray(reduxData) && reduxData.length > 0) {
			// Redux structure: [{ date: "2025-12-01", times: [...] }]
			const todayResult = reduxData.find(resItem => {
				const itemDate = resItem.date || resItem.Date || resItem.DATE;
				return itemDate === today ||
					moment(itemDate).format('YYYY-MM-DD') === today;
			});

			if (todayResult && todayResult.times && Array.isArray(todayResult.times)) {
				timesArray = todayResult.times;
			} else {
				// Use latest result
				const latestResult = reduxData[0] || reduxData[reduxData.length - 1];
				if (latestResult && latestResult.times && Array.isArray(latestResult.times)) {
					timesArray = latestResult.times;
				}
			}
		}

		// Process times array
		if (timesArray && timesArray.length > 0) {
			const uniqueByTime = new Map();

			timesArray.forEach((timeItem) => {
				const time = timeItem.time || timeItem.Time || timeItem.TIME || timeItem.timeStr;
				const number = timeItem.number !== undefined ? timeItem.number :
					(timeItem.Number !== undefined ? timeItem.Number :
						(timeItem.NUMBER !== undefined ? timeItem.NUMBER : null));

				if (!time || number == null || number === undefined) {
					return;
				}

				const roundedTime = roundTimeToSlot(time);
				if (!roundedTime) {
					return;
				}

				// STRICT filtering: only show if current time has PASSED the result time
				// A 3:00 PM number should only show at 3:00 PM or later, NOT at 2:57 PM
				const roundedTimeMinutes = parseTimeToMinutes(roundedTime);
				if (roundedTimeMinutes !== null && currentTimeMinutes < roundedTimeMinutes) {
					// Current time has NOT reached this time slot yet - skip it
					return;
				}

				const timeKey = roundedTime
					.trim()
					.replace(/\s+/g, '')
					.toUpperCase();

				uniqueByTime.set(timeKey, {
					time: roundedTime.trim(),
					number: String(number),
				});
			});

			// Get all valid results (past/current times only)
			const allValidResults = Array.from(uniqueByTime.values())
				.filter((item) => {
					const itemMinutes = parseTimeToMinutes(item.time);
					// STRICT: Only show if current time >= result time
					return itemMinutes !== null && currentTimeMinutes >= itemMinutes;
				})
				.sort((a, b) => {
					const aMinutes = parseTimeToMinutes(a.time);
					const bMinutes = parseTimeToMinutes(b.time);
					return (bMinutes || 0) - (aMinutes || 0); // Descending (newest first)
				});

			// Priority logic: Show number for current slot, if not available show previous slot
			// Example: At 3:15 PM, show 3:15 PM number if available, else show 3:00 PM number
			if (allValidResults.length > 0) {
				// First, try to find the number for the current slot
				const currentSlotResult = allValidResults.find(item => {
					const itemMinutes = parseTimeToMinutes(item.time);
					return itemMinutes !== null && itemMinutes === currentSlotMinutes;
				});

				if (currentSlotResult) {
					// Current slot has a number - use it
					topResult = currentSlotResult;
				} else {
					// Current slot doesn't have a number - use the most recent available number
					// This will be the previous slot's number (since results are sorted descending)
					topResult = allValidResults[0];
				}

				nextResultTime = topResult ? calculateNextResultTime(topResult.time) : '--';
			}
		}

		return { topResult, nextResultTime };
	}, [minidiswarData, data, momentnow, currentMinute]);

	// Fetch Minidiswar data from specific API at exact 15-minute intervals
	useEffect(() => {
		let timeoutId;
		let intervalId;

		const fetchMinidiswar = async () => {
			try {
				const result = await fetchMinidiswarData(momentnow);
				let mappedData = null;

				if (result) {
					if (Array.isArray(result) && result.length > 0) {
						mappedData = result;
					} else if (result.data && Array.isArray(result.data)) {
						mappedData = result.data;
					} else if (typeof result === 'object') {
						mappedData = result.result || result.data || [];
					}

					if (mappedData && Array.isArray(mappedData) && mappedData.length > 0) {
						setMinidiswarData(mappedData);
					} else {
						setMinidiswarData([]);
					}
				} else {
					setMinidiswarData([]);
				}
			} catch (error) {
				setMinidiswarData([]);
			}
		};

		const scheduleNextFetch = () => {
			// Calculate time until next 15-minute interval
			const msUntilNext = getNextIntervalTime();

			// Schedule fetch at the next interval
			timeoutId = setTimeout(() => {
				fetchMinidiswar();

				// After first fetch, set up recurring interval for every 15 minutes
				intervalId = setInterval(() => {
					fetchMinidiswar();
				}, 900000); // 15 minutes = 900000ms
			}, msUntilNext);
		};

		// Initial fetch
		fetchMinidiswar();

		// Schedule next fetch at the next 15-minute interval
		scheduleNextFetch();

		return () => {
			if (timeoutId) clearTimeout(timeoutId);
			if (intervalId) clearInterval(intervalId);
		};
	}, [momentnow]);

	// Fetch other results at exact 15-minute intervals (1:15, 1:30, 1:45, 2:00, etc.)
	useEffect(() => {
		let timeoutId;
		let intervalId;

		const scheduleNextFetch = () => {
			// Calculate time until next 15-minute interval
			const msUntilNext = getNextIntervalTime();

			// Schedule fetch at the next interval (background update - no loading)
			timeoutId = setTimeout(() => {
				dispatch(fetchResults(true)); // true = background update

				// After first fetch, set up recurring interval for every 15 minutes
				intervalId = setInterval(() => {
					dispatch(fetchResults(true)); // true = background update
				}, 900000); // 15 minutes = 900000ms
			}, msUntilNext);
		};

		// Initial fetch (show loading only on first load)
		dispatch(fetchResults(false));

		// Schedule next fetch at the next 15-minute interval
		scheduleNextFetch();

		return () => {
			if (timeoutId) clearTimeout(timeoutId);
			if (intervalId) clearInterval(intervalId);
		};
	}, [dispatch]);

	const handlePress = useCallback(
		(item) => {
			dispatch(
				setSelectedResult({
					title: item.categoryname,
					item: item.result,
					date: item.date,
					mode: item.mode,
					loadingg: false,
				})
			);
			navigation.navigate('Results');
		},
		[dispatch, navigation]
	);

	const renderItem = useCallback(
		({ item }) => {
			// For Minidiswar, use data from specific API if available
			let itemToProcess = item;
			if (item.categoryname === 'Minidiswar' && minidiswarData && Array.isArray(minidiswarData) && minidiswarData.length > 0) {
				// Use Minidiswar data from API - it's already in the correct format (array of result objects)
				itemToProcess = {
					...item,
					result: minidiswarData,
				};
			}

			// Process Minidiswar data with 15-minute time slots - same logic as ResultsScreen table
			let processedResults = itemToProcess.result;

			if (item.categoryname === 'Minidiswar') {
				const uniqueByTime = new Map();
				const today = momentnow;
				const currentTimeMinutes = getCurrentTimeInMinutes();

				// Process data exactly like ResultsScreen does
				if (itemToProcess.result && Array.isArray(itemToProcess.result)) {
					itemToProcess.result
						?.filter((ite) => ite && ite.date === today)
						?.forEach((resItem) => {
							if (resItem && resItem.times && Array.isArray(resItem.times)) {
								resItem.times.forEach((timeItem) => {
									if (!timeItem?.time || timeItem.number == null || timeItem.number === undefined) return;

									const roundedTime = roundTimeToSlot(timeItem.time);
									if (!roundedTime) return;

									// STRICT filtering: only show if current time has PASSED the result time
									// A 3:00 PM number should only show at 3:00 PM or later, NOT at 2:57 PM
									const roundedTimeMinutes = parseTimeToMinutes(roundedTime);
									if (roundedTimeMinutes !== null && currentTimeMinutes < roundedTimeMinutes) {
										// Current time has NOT reached this time slot yet - skip it
										return;
									}

									// Use rounded time as unique key
									const timeKey = roundedTime
										.trim()
										.replace(/\s+/g, '')
										.toUpperCase();

									// Keep the most recent entry for each time slot
									// Process in order so last one wins (most recent)
									uniqueByTime.set(timeKey, {
										time: roundedTime.trim(),
										number: timeItem.number,
									});
								});
							}
						});
				}

				// Convert to array and sort by time (descending - newest first)
				// STRICT filtering: only show if current time >= result time
				const allValidResults = Array.from(uniqueByTime.values())
					.filter((item) => {
						const itemMinutes = parseTimeToMinutes(item.time);
						// STRICT: Only show if current time >= result time
						return itemMinutes !== null && currentTimeMinutes >= itemMinutes;
					})
					.sort((a, b) => {
						const aMinutes = parseTimeToMinutes(a.time);
						const bMinutes = parseTimeToMinutes(b.time);
						return (bMinutes || 0) - (aMinutes || 0); // Descending order (newest first)
					});

				// Priority logic: Show number for current slot, if not available show previous slot
				// Example: At 3:15 PM, show 3:15 PM number if available, else show 3:00 PM number
				if (allValidResults.length > 0) {
					const currentSlotResult = allValidResults.find(item => {
						const itemMinutes = parseTimeToMinutes(item.time);
						return itemMinutes !== null && itemMinutes === currentSlotMinutes;
					});

					// Use current slot number if available, otherwise use most recent (previous slot)
					processedResults = currentSlotResult ? [currentSlotResult, ...allValidResults.filter(r => r !== currentSlotResult)] : allValidResults;
				} else {
					processedResults = [];
				}
			} else {
				processedResults = flattenCategoryResultsForHome(
					itemToProcess.result,
					momentnow,
					item.mode,
				);
			}

			const finalResults =
				processedResults && processedResults.length > 0
					? processedResults
					: item.categoryname === 'Minidiswar'
						? item.result || []
						: [];

			return (
				<TouchableOpacity onPress={() => handlePress(itemToProcess)}>
					<Item
						title={item.categoryname}
						next_result={item.next_result}
						results={finalResults}
					/>
				</TouchableOpacity>
			);
		},
		[handlePress, momentnow, minidiswarData, currentMinute]
	);

	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.container}>
				<View style={styles.tickerBar}>
					<View style={styles.tickerGlow} />
					<Marquee
						text='⚡ LIVE — Mini Diswar Results — Fast & accurate — Tap a card for full chart ⚡'
						duration={12000}
						style={styles.tickerText}
					/>
				</View>

				{status === 'failed' && (
					<View style={styles.errorBanner}>
						<Text style={styles.errorTitle}>Connection issue</Text>
						<Text style={styles.errorSub}>
							{error ? String(error) : 'Could not load results. Try again.'}
						</Text>
					</View>
				)}

				{status === 'loading' && data.length === 0 && (
					<View style={styles.loadingOverlay}>
						<ActivityIndicator size='large' color='#00f5d4' />
					</View>
				)}

				<View style={styles.tabContainer}>
					<TouchableOpacity style={[styles.tabBtn, activeTab === 'Minidiswar' && styles.tabBtnActive]} onPress={() => setActiveTab('Minidiswar')}>
						<Text style={[styles.tabText, activeTab === 'Minidiswar' && styles.tabTextActive]}>MiniDiswar</Text>
					</TouchableOpacity>
					<TouchableOpacity style={[styles.tabBtn, activeTab === 'Lottery' && styles.tabBtnActive]} onPress={() => setActiveTab('Lottery')}>
						<Text style={[styles.tabText, activeTab === 'Lottery' && styles.tabTextActive]}>Lottery</Text>
					</TouchableOpacity>
					<TouchableOpacity style={[styles.tabBtn, activeTab === 'Spin Wheel' && styles.tabBtnActive]} onPress={() => setActiveTab('Spin Wheel')}>
						<Text style={[styles.tabText, activeTab === 'Spin Wheel' && styles.tabTextActive]}>Spin Wheel</Text>
					</TouchableOpacity>
				</View>

				{activeTab === 'Lottery' ? <LotteryView /> : null}
				{activeTab === 'Spin Wheel' ? <SpinWheelView /> : null}

				{activeTab === 'Minidiswar' && (
					<>
				{/* Top Minidiswar Box */}
				{(() => {
					const { topResult, nextResultTime } = minidiswarBoxData;
					const dataForNavigation = minidiswarData || (data?.find(item => item.categoryname === 'Minidiswar')?.result);

					return (
						<TouchableOpacity
							style={styles.minidiswarBox}
							onPress={() => {
								if (dataForNavigation) {
									dispatch(
										setSelectedResult({
											title: 'Minidiswar',
											item: dataForNavigation,
											date: momentnow,
											mode: 'auto',
											loadingg: false,
										})
									);
									navigation.navigate('Results');
								}
							}}>
							<ImageBackground
								style={styles.minidiswarBoxContent}
								source={mini}
								imageStyle={{ borderRadius: 10, resizeMode: 'cover' }}>
								<View style={styles.row}>
									<Text style={styles.minidiswarBoxTitle}>Minidiswar</Text>
									<LiveIndicator />
								</View>

								<Text style={styles.minidiswarBoxNumber}>
									{topResult?.number ?? 'XX'}
								</Text>
								<Text style={styles.minidiswarBoxTime}>
									{topResult?.time ?? '--'}
								</Text>

								<View style={styles.nextResultBox}>
									<Text style={styles.nextResultText}>
										Next Result: {nextResultTime}
									</Text>
								</View>
							</ImageBackground>
						</TouchableOpacity>
					);
				})()}

				<FlatList
					data={gridData}
					renderItem={renderItem}
					keyExtractor={(item, index) =>
						item?._id != null
							? String(item._id)
							: `grid-${item?.categoryname ?? 'cat'}-${index}`
					}
					ListEmptyComponent={
						status === 'loading' ? null : (
							<View style={styles.emptyGrid}>
								<Text style={styles.emptyGridTitle}>No extra boards here</Text>
								<Text style={styles.emptyGridSub}>
									Open the menu — all categories are listed there. Minidiswar
									is above.
								</Text>
							</View>
						)
					}
					extraData={dataKey}
					numColumns={2}
					contentContainerStyle={{ paddingBottom: 30 }}
					initialNumToRender={6}
					windowSize={10}
					removeClippedSubviews={Platform.OS === 'ios'}
					maxToRenderPerBatch={8}
					updateCellsBatchingPeriod={50}
				/>
				</>)}
			</SafeAreaView>
		</SafeAreaProvider>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0a1628',
		paddingHorizontal: 10,
		paddingTop: 6,
	},
	tabContainer: {
		flexDirection: 'row',
		backgroundColor: '#0f1f2e',
		borderRadius: 10,
		borderWidth: 1,
		borderColor: 'rgba(0, 245, 212, 0.35)',
		padding: 4,
		marginBottom: 12,
		justifyContent: 'space-between',
	},
	tabBtn: {
		flex: 1,
		paddingVertical: 10,
		alignItems: 'center',
		borderRadius: 6,
	},
	tabBtnActive: {
		backgroundColor: 'rgba(0, 245, 212, 0.15)',
	},
	tabText: {
		color: 'rgba(255,255,255,0.6)',
		fontWeight: '600',
		fontSize: 14,
	},
	tabTextActive: {
		color: '#7fffd4',
		fontWeight: 'bold',
	},
	tickerBar: {
		width: '100%',
		overflow: 'hidden',
		backgroundColor: '#0f1f2e',
		borderRadius: 10,
		borderWidth: 1,
		borderColor: 'rgba(0, 245, 212, 0.35)',
		paddingVertical: 10,
		marginBottom: 10,
	},
	tickerGlow: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: 'rgba(0, 245, 212, 0.06)',
		borderRadius: 10,
	},
	tickerText: {
		color: '#7fffd4',
		fontSize: 13,
		fontWeight: '700',
		letterSpacing: 0.3,
	},
	errorBanner: {
		width: '100%',
		padding: 12,
		marginBottom: 10,
		borderRadius: 10,
		backgroundColor: 'rgba(180, 40, 40, 0.25)',
		borderWidth: 1,
		borderColor: 'rgba(255, 120, 120, 0.45)',
	},
	errorTitle: {
		color: '#ffb4b4',
		fontWeight: '800',
		fontSize: 14,
		marginBottom: 4,
	},
	errorSub: {
		color: 'rgba(255,255,255,0.75)',
		fontSize: 12,
		lineHeight: 18,
	},
	emptyGrid: {
		paddingVertical: 28,
		paddingHorizontal: 16,
		alignItems: 'center',
	},
	emptyGridTitle: {
		color: 'rgba(255,255,255,0.85)',
		fontWeight: '700',
		fontSize: 15,
		marginBottom: 6,
	},
	emptyGridSub: {
		color: 'rgba(255,255,255,0.45)',
		fontSize: 12,
		textAlign: 'center',
		lineHeight: 18,
	},
	item: {
		padding: 10,
		margin: 8,
		width: 150,
		height: 150,
		justifyContent: 'space-between',
		borderRadius: 14,
		overflow: 'hidden',
		borderWidth: 2,
		borderColor: 'rgba(255, 215, 0, 0.45)',
		shadowColor: '#00f5d4',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.35,
		shadowRadius: 8,
		elevation: 10,
	},
	itemFallback: {
		backgroundColor: '#152238',
		borderColor: 'rgba(0, 245, 212, 0.35)',
	},
	cardBody: {
		flex: 1,
		justifyContent: 'space-between',
		zIndex: 1,
	},
	fallbackWaterMark: {
		position: 'absolute',
		right: 6,
		top: 8,
		fontSize: 36,
		fontWeight: '900',
		color: 'rgba(255,255,255,0.08)',
		zIndex: 0,
	},
	row: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		alignItems: 'center',
	},
	title: {
		color: '#fff',
		fontSize: 13,
		textAlign: 'center',
		fontWeight: '900',
		textShadowColor: 'rgba(0,0,0,0.85)',
		textShadowOffset: { width: 0, height: 1 },
		textShadowRadius: 4,
	},
	number: {
		color: '#ffd700',
		fontSize: 38,
		textAlign: 'center',
		fontWeight: '900',
		textShadowColor: '#000',
		textShadowOffset: { width: 0, height: 2 },
		textShadowRadius: 6,
	},
	time: {
		fontSize: 20,
		fontWeight: 'bold',
		textAlign: 'center',
		color: 'white',
	},
	nextResultBox: {
		backgroundColor: 'rgba(0, 0, 0, 0.55)',
		borderRadius: 8,
		paddingHorizontal: 6,
		paddingVertical: 4,
		borderWidth: 1,
		borderColor: 'rgba(0, 245, 212, 0.4)',
	},
	nextResultText: {
		fontSize: 11,
		fontWeight: '700',
		textAlign: 'center',
		color: '#7fffd4',
	},
	loadingOverlay: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: 'rgba(0, 0, 0, 0.43)',
		justifyContent: 'center',
		alignItems: 'center',
		zIndex: 999,
	},
	minidiswarBox: {
		marginBottom: 12,
		width: '100%',
		alignSelf: 'center',
	},
	minidiswarBoxContent: {
		paddingTop: 12,
		width: '100%',
		height: 188,
		justifyContent: 'space-between',
		borderRadius: 16,
		overflow: 'hidden',
		backgroundColor: '#0f2847',
		borderWidth: 2,
		borderColor: 'rgba(255, 215, 0, 0.55)',
		shadowColor: '#ffd700',
		shadowOffset: { width: 0, height: 6 },
		shadowOpacity: 0.35,
		shadowRadius: 12,
		elevation: 14,
	},
	minidiswarBoxBackground: {
		flex: 1,
		justifyContent: 'space-between',
		backgroundColor: 'transparent',
	},
	minidiswarBoxTitle: {
		color: '#fff',
		fontSize: 19,
		textAlign: 'center',
		fontWeight: '900',
		letterSpacing: 0.5,
		textShadowColor: 'rgba(0,0,0,0.9)',
		textShadowOffset: { width: 0, height: 1 },
		textShadowRadius: 4,
	},
	minidiswarBoxNumber: {
		color: '#ffd700',
		fontSize: 64,
		textAlign: 'center',
		fontWeight: '900',
		textShadowColor: '#000',
		textShadowOffset: { width: 0, height: 2 },
		textShadowRadius: 8,
	},
	minidiswarBoxTime: {
		fontSize: 20,
		fontWeight: '800',
		textAlign: 'center',
		color: '#e0f7ff',
		textShadowColor: 'rgba(0,0,0,0.8)',
		textShadowOffset: { width: 0, height: 1 },
		textShadowRadius: 3,
	},
});

export default HomeScreen;
