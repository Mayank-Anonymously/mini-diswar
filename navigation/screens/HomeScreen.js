import React, { useEffect, useCallback, useMemo } from 'react';
import {
	View,
	FlatList,
	StyleSheet,
	Text,
	ImageBackground,
	TouchableOpacity,
	ActivityIndicator,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchResults } from '../../components/redux/slices/resultSlice';
import moment from 'moment';
import LottieView from 'lottie-react-native'; // ✅ Lottie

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

// momentnow will be calculated inside component to ensure it updates

// Map for images
const imageMap = {
	minidiswar: mini,
	delhi: delhi,
	gurgaon: gurgaon,
	ganesh: ganesh,
	faridabad: faridabad,
	desawar: desawar,
	gali: gali,
	ghaziabad: ghaziabad,
};

// Helper function to parse time string to minutes for comparison
const parseTimeToMinutes = (timeStr) => {
	if (!timeStr) return null;
	
	try {
		const hasAMPM = /AM|PM/i.test(timeStr);
		let hours, minutes;
		
		if (hasAMPM) {
			const parts = timeStr.trim().split(/\s+/);
			if (parts.length < 2) return null;
			const timePart = parts[0];
			const period = parts[1].toUpperCase();
			const [hoursStr, minutesStr] = timePart.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);
			
			if (period === 'PM' && hours !== 12) hours += 12;
			else if (period === 'AM' && hours === 12) hours = 0;
		} else {
			const [hoursStr, minutesStr] = timeStr.split(':');
			hours = parseInt(hoursStr, 10);
			minutes = parseInt(minutesStr || '0', 10);
		}
		
		if (isNaN(hours) || isNaN(minutes)) return null;
		return hours * 60 + minutes;
	} catch (error) {
		return null;
	}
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
	const name = useMemo(() => {
		if (!title) return '';
		const key = title.toLowerCase();
		for (let k in imageMap) {
			if (key.includes(k)) {
				return imageMap[k];
			}
		}
		return ''; // fallback
	}, [title]);

	// For Minidiswar, show number for current slot, if not available show previous slot
	const result = useMemo(() => {
		if (title === 'Minidiswar') {
			if (results && Array.isArray(results) && results.length > 0) {
				const currentTimeMinutes = getCurrentTimeInMinutes();
				const currentSlotMinutes = getCurrentSlotTimeInMinutes();
				
				// STRICT filtering: only show numbers if current time has PASSED the result time
				const validResults = results.filter((item) => {
					const itemMinutes = parseTimeToMinutes(item.time);
					// Only show if current time is >= result time (strict comparison)
					return itemMinutes !== null && currentTimeMinutes >= itemMinutes;
				});
				
				if (validResults.length > 0) {
					// Priority: Show number for current slot, if not available show previous slot
					// Example: At 3:15 PM, show 3:15 PM number if available, else show 3:00 PM number
					const currentSlotResult = validResults.find(item => {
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
			// If no processed results, return null to show placeholder
			return null;
		}
		// For other categories, use first result
		return results?.[0];
	}, [title, results]);

	// Calculate next result time for Minidiswar
	const nextResultTime = useMemo(() => {
		if (title === 'Minidiswar' && result?.time) {
			return calculateNextResultTime(result.time);
		}
		return next_result || '--';
	}, [title, result, next_result]);

	return (
		<ImageBackground
			style={styles.item}
			source={name}
			imageStyle={{ borderRadius: 10, resizeMode: 'cover' }}>
			<View style={styles.row}>
				<Text style={styles.title}>{title}</Text>
				{title === 'Minidiswar' && <LiveIndicator />}
			</View>

			<Text style={styles.number}>{result?.number ?? 'XX'}</Text>
			<Text style={styles.time}>{result?.time ?? '--'}</Text>

			<View style={styles.nextResultBox}>
				<Text style={styles.nextResultText}>Next Result: {nextResultTime}</Text>
			</View>
		</ImageBackground>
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
	const { data, status } = useSelector((state) => state.results);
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
				return `minidiswar-${latest?.time}-${latest?.number}`;
			}
		}
		
		// Fallback to regular data
		if (!data || data.length === 0) return 'empty';
		const minidiswarItem = data.find(item => item.categoryname === 'Minidiswar');
		if (minidiswarItem && minidiswarItem.result) {
			// Create key from latest result time and number
			const todayResults = minidiswarItem.result
				.filter((ite) => ite.date === momentnow)
				.flatMap((it) => it.times || []);
			if (todayResults.length > 0) {
				const latest = todayResults[todayResults.length - 1];
				return `${latest?.time}-${latest?.number}`;
			}
		}
		return JSON.stringify(data.map(item => item._id));
	}, [data, momentnow, minidiswarData]);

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
			}
			
			// Ensure we always pass valid processed results
			const finalResults = processedResults && processedResults.length > 0 
				? processedResults 
				: (item.result || []);
			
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
		[handlePress, momentnow, minidiswarData]
	);

	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.container}>
				<Marquee
					text='Welcome to Minidiswar Results!'
					duration={10000}
				/>

				{status === 'loading' && data.length === 0 && (
					<View style={styles.lottieOverlay}>
						<LottieView
							source={require('../../assets/animations/confetti.json')}
							autoPlay
							loop
							style={{ width: 1000, height: 1000, position: 'absolute' }}
						/>
					</View>
				)}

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
					data={data.filter(item => item.categoryname !== 'Minidiswar')}
					renderItem={renderItem}
					keyExtractor={(item) => item._id}
					extraData={dataKey}
					numColumns={2}
					contentContainerStyle={{ paddingBottom: 30 }}
					initialNumToRender={4}
					windowSize={5}
					removeClippedSubviews={true}
					maxToRenderPerBatch={4}
					updateCellsBatchingPeriod={50}
					getItemLayout={(_, index) => ({
						length: 166,
						offset: 166 * Math.floor(index / 2),
						index,
					})}
				/>
			</SafeAreaView>
		</SafeAreaProvider>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#01796F',
		padding: 10,
		justifyContent: 'center',
		alignItems: 'center',
	},
	lottieWrapper: {
		alignItems: 'center',
		justifyContent: 'center',
		marginVertical: 10,
	},
	item: {
		padding: 10,
		margin: 8,
		width: 150,
		height: 150,
		justifyContent: 'space-between',
		borderRadius: 10,
		overflow: 'hidden',
	},
	row: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		alignItems: 'center',
	},
	title: {
		color: 'white',
		fontSize: 12,
		textAlign: 'center',
		fontWeight: 'bold',
	},
	number: {
		color: 'white',
		fontSize: 36,
		textAlign: 'center',
		fontWeight: 'bold',
	},
	time: {
		fontSize: 20,
		fontWeight: 'bold',
		textAlign: 'center',
		color: 'white',
	},
	nextResultBox: {
		backgroundColor: 'yellow',
		borderRadius: 2,
		paddingHorizontal: 2,
	},
	nextResultText: {
		fontSize: 12,
		fontWeight: 'bold',
		textAlign: 'center',
	},
	lottieOverlay: {
		...StyleSheet.absoluteFillObject, // full screen overlay
		backgroundColor: 'rgba(0, 0, 0, 0.43)', // dim background
		justifyContent: 'center',
		alignItems: 'center',
		zIndex: 999, // keep it on top
	},
	minidiswarBox: {
		margin: 10,
		marginBottom: 15,
		width: '100%',
		alignSelf: 'center',
	},
	minidiswarBoxContent: {
		paddingTop: 10,
		width: '100%',
		height: 180,
		justifyContent: 'space-between',
		borderRadius: 10,
		overflow: 'hidden',
		backgroundColor: '#01796F',
	},
	minidiswarBoxBackground: {
		flex: 1,
		justifyContent: 'space-between',
		backgroundColor: 'transparent',
	},
	minidiswarBoxTitle: {
		color: 'white',
		fontSize: 18,
		textAlign: 'center',
		fontWeight: 'bold',
	},
	minidiswarBoxNumber: {
		color: 'white',
		fontSize: 60,
		textAlign: 'center',
		fontWeight: 'Bold',
	},
	minidiswarBoxTime: {
		fontSize: 20,
		fontWeight: 'bold',
		textAlign: 'center',
		color: 'white',
	},
});

export default HomeScreen;
