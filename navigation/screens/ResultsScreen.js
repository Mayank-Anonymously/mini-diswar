import {
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
	Modal,
	Button,
	FlatList,
	ActivityIndicator,
} from 'react-native';
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import moment from 'moment';
import { useSelector } from 'react-redux';
import FetchResultsWithDate from '../../utils/Apicall/FetchResultsWithDate';
import { roundTimeToSlot } from '../../utils/roundTimeToSlot';

const ResultsScreen = () => {
	const selected = useSelector((state) => state.selectedResult.selected);

	const [show, setShow] = useState(false);
	const [calendarDate, setDate] = useState(new Date());
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(selected?.loadingg ?? true);
	const [selectedMoment, setSelectedMoment] = useState('');

	// Pagination state
	const [displayData, setDisplayData] = useState([]);
	const [page, setPage] = useState(1);
	const [allProcessedData, setAllProcessedData] = useState([]);
	const ITEMS_PER_PAGE = 20;

	const defaultMoment = moment().format();

	const { title, item, date, mode } = selected || {};

	useFocusEffect(
		useCallback(() => {
			if (!title) return;
			setLoading(true);
			FetchResultsWithDate(defaultMoment, title, setData, mode, setLoading);
		}, [title])
	);

	// Reset pagination when raw data changes
	useEffect(() => {
		if (data) {
			processData(data);
		}
	}, [data]);

	// Process data once and store in state
	const processData = (rawData) => {
		let processed = [];
		const currentDate = selectedMoment !== '' ? selectedMoment : defaultMoment;

		if (title === 'Minidiswar') {
			// Process and round all Minidiswar times to 15-minute intervals
			const uniqueByTime = new Map();
			const today = moment(currentDate).format('YYYY-MM-DD');

			// Collect all time entries and round them to 15-minute slots
			const now = new Date();
			const currentTimeMinutes = now.getHours() * 60 + now.getMinutes();

			rawData?.forEach((itex) => {
				itex.result
					?.filter((i) => i.date === today)
					?.forEach((resItem) => {
						resItem.times?.forEach((timeItem) => {
							if (!timeItem?.time || timeItem.number == null) return;

							const roundedTime = roundTimeToSlot(timeItem.time);
							if (!roundedTime) return;

							// STRICT Filtering: Check if time has passed
							// Only show if Current Time >= Result Time
							const timeFormat = roundedTime.match(/AM|PM/i) ? 'h:mm A' : 'H:mm';
							const m = moment(roundedTime, timeFormat);

							if (m.isValid()) {
								const resultMinutes = m.hours() * 60 + m.minutes();

								// If result time is in the future relative to current time, SKIP it
								// e.g., if result is 10:15 (615) and now is 10:10 (610), 610 < 615, so skip
								if (currentTimeMinutes < resultMinutes) {
									return;
								}
							}

							// Use rounded time as unique key
							const timeKey = roundedTime
								.trim()
								.replace(/\s+/g, '')
								.toUpperCase();

							// Keep the most recent entry for each time slot
							uniqueByTime.set(timeKey, {
								time: roundedTime.trim(),
								number: timeItem.number,
							});
						});
					});
			});

			// Convert to array and sort by time (descending - newest first)
			const parseTimeToMinutes = (timeStr) => {
				if (!timeStr) return 0;
				try {
					const timeFormat = timeStr.match(/AM|PM/i) ? 'h:mm A' : 'H:mm';
					const m = moment(timeStr, timeFormat);
					return m.isValid() ? m.hours() * 60 + m.minutes() : 0;
				} catch (e) { return 0; }
			};

			processed = Array.from(uniqueByTime.values()).sort((a, b) => {
				return parseTimeToMinutes(b.time) - parseTimeToMinutes(a.time); // Descending order
			});
		} else {
			// Prepare table data for other categories
			rawData?.forEach((itex) => {
				itex.result?.forEach((resItem) => {
					processed.push({
						time: mode === 'scraper' ? resItem.date : resItem.time,
						number: resItem.number,
					});
				});
			});
		}

		setAllProcessedData(processed);
		setDisplayData(processed.slice(0, ITEMS_PER_PAGE));
		setPage(1);
	};

	// Load more data function
	const loadMoreData = () => {
		if (displayData.length >= allProcessedData.length) return;

		const nextPage = page + 1;
		const endIndex = nextPage * ITEMS_PER_PAGE;
		const newChunk = allProcessedData.slice(0, endIndex);

		setDisplayData(newChunk);
		setPage(nextPage);
	};

	const handleChange = (event, selectedDate) => {
		const pickedDate = selectedDate || calendarDate;
		setShow(false);
		setDate(pickedDate);
		setSelectedMoment(pickedDate);
		setLoading(true);
		FetchResultsWithDate(pickedDate, title, setData, mode, setLoading);
	};

	const renderItem = useCallback(({ item }) => (
		<View style={styles.resultRow}>
			<Text style={styles.resultText}>
				{item.time}
			</Text>
			<Text style={styles.resultText}>
				{item.number}
			</Text>
		</View>
	), []);

	return (
		<View style={{ flex: 1, backgroundColor: '#01796F' }}>
			<View style={styles.header}>
				<Text style={styles.title}>{title}</Text>
				<Pressable onPress={() => setShow(true)}>
					<Text style={styles.dateButton}>
						{moment(calendarDate).format('DD-MM-YYYY')}
					</Text>
				</Pressable>
			</View>

			{loading ? (
				<ActivityIndicator
					size='large'
					color='#0000ff'
				/>
			) : (
				<View style={styles.resultBox}>
					<View style={styles.resultHeader}>
						<Text style={styles.resultHeaderText}>Date/Time</Text>
						<Text style={styles.resultHeaderText}>Number</Text>
					</View>

					<FlatList
						data={displayData}
						renderItem={renderItem}
						keyExtractor={(item, index) => index.toString()}
						contentContainerStyle={{ paddingBottom: 20 }}
						showsVerticalScrollIndicator={false}
						onEndReached={loadMoreData}
						onEndReachedThreshold={0.5}
						initialNumToRender={20}
						maxToRenderPerBatch={20}
						windowSize={10}
						removeClippedSubviews={true}
						ListEmptyComponent={
							<Text style={{ textAlign: 'center', color: 'white', marginTop: 20 }}>No records found</Text>
						}
					/>

					{Platform.OS === 'android' && show && (
						<DateTimePicker
							value={calendarDate}
							mode='date'
							display='default'
							onChange={handleChange}
						/>
					)}

					{Platform.OS === 'ios' && (
						<Modal
							transparent={true}
							visible={show}
							animationType='slide'
							onRequestClose={() => setShow(false)}>
							<View style={styles.modalBackground}>
								<View style={styles.modalContent}>
									<DateTimePicker
										value={calendarDate}
										mode='date'
										display='spinner'
										onChange={handleChange}
									/>
									<Button
										title='Done'
										onPress={() => setShow(false)}
									/>
								</View>
							</View>
						</Modal>
					)}
				</View>
			)}
		</View>
	);
};

export default ResultsScreen;

const styles = StyleSheet.create({
	title: {
		fontSize: 25,
		fontWeight: 'bold',
		color: 'white',
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginHorizontal: 20,
		marginVertical: 20,
		alignItems: 'center',
	},
	dateButton: {
		backgroundColor: 'darkblue',
		color: 'white',
		padding: 10,
		borderRadius: 10,
		fontSize: 16,
	},
	resultBox: {
		flex: 1, // Crucial for FlatList to scroll
		marginHorizontal: 20,
		padding: 10,
	},
	resultHeader: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		borderBottomWidth: 1,
		borderBottomColor: 'whitesmoke',
		marginBottom: 10,
	},
	resultHeaderText: {
		textAlign: 'center',
		fontSize: 18,
		fontWeight: 'bold',
		color: 'white',
	},
	resultRow: {
		flexDirection: 'row',
		justifyContent: 'space-around',

		borderBottomWidth: 1,
		borderBottomColor: 'whitesmoke',

		backgroundColor: 'white',
		padding: 10,
	},
	resultText: {
		textAlign: 'center',
		fontSize: 18,
	},
	modalBackground: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(0,0,0,0.5)',
	},
	modalContent: {
		backgroundColor: 'white',
		padding: 20,
		borderRadius: 10,
		alignItems: 'center',
	},
});
