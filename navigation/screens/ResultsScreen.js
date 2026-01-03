import {
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
	Modal,
	Button,
	ScrollView,
	ActivityIndicator,
} from 'react-native';
import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import moment from 'moment';
import { useSelector } from 'react-redux';
import FetchResultsWithDate from '../../utils/Apicall/FetchResultsWithDate';
import { roundTimeToSlot } from '../../utils/roundTimeToSlot';
import { getNextIntervalTime } from '../../utils/getNextIntervalTime';

const ResultsScreen = () => {
	const selected = useSelector((state) => state.selectedResult.selected);

	const [show, setShow] = useState(false);
	const [calendarDate, setDate] = useState(new Date());
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(selected?.loadingg ?? true);
	const [selectedMoment, setSelectedMoment] = useState('');

	const defaultMoment = moment().format();

	const { title, item, date, mode } = selected || {};

	useFocusEffect(
		useCallback(() => {
			if (!title) return;
			setLoading(true);
			FetchResultsWithDate(defaultMoment, title, setData, mode, setLoading);
		}, [title])
	);

	const handleChange = (event, selectedDate) => {
		const pickedDate = selectedDate || calendarDate;
		setShow(false);
		setDate(pickedDate);
		setSelectedMoment(pickedDate);
		setLoading(true);
		FetchResultsWithDate(pickedDate, title, setData, mode, setLoading);
	};

	const currentDate = selectedMoment !== '' ? selectedMoment : defaultMoment;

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

					{title === 'Minidiswar' ? (() => {
						// Process and round all Minidiswar times to 15-minute intervals
						const uniqueByTime = new Map();
						const today = moment(currentDate).format('YYYY-MM-DD');

						// Collect all time entries and round them to 15-minute slots
						data?.forEach((itex) => {
							itex.result
								?.filter((i) => i.date === today)
								?.forEach((resItem) => {
									resItem.times?.forEach((timeItem) => {
										if (!timeItem?.time || timeItem.number == null) return;

										const roundedTime = roundTimeToSlot(timeItem.time);
										if (!roundedTime) return;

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
							const hasAMPM = /AM|PM/i.test(timeStr);
							let hours, minutes;
							
							if (hasAMPM) {
								const parts = timeStr.trim().split(/\s+/);
								if (parts.length < 2) return 0;
								const timePart = parts[0];
								const period = parts[1].toUpperCase();
								const [h, m] = timePart.split(':');
								hours = parseInt(h, 10);
								minutes = parseInt(m || '0', 10);
								if (period === 'PM' && hours !== 12) hours += 12;
								else if (period === 'AM' && hours === 12) hours = 0;
							} else {
								const [h, m] = timeStr.split(':');
								hours = parseInt(h, 10);
								minutes = parseInt(m || '0', 10);
							}
							
							if (isNaN(hours) || isNaN(minutes)) return 0;
							return hours * 60 + minutes;
						};

						const sortedData = Array.from(uniqueByTime.values()).sort((a, b) => {
							return parseTimeToMinutes(b.time) - parseTimeToMinutes(a.time); // Descending order
						});

						// Console log table data that shows in ResultsScreen
						console.log('📊 [ResultsScreen] Table Data:', {
							timestamp: new Date().toISOString(),
							title: title,
							date: today,
							tableData: sortedData,
						});

						return (
							<ScrollView style={{ marginTop: 10 }}>
								{sortedData.map((item, idx) => (
									<View
										key={idx}
										style={styles.resultRow}>
										<Text style={styles.resultText}>
											{item.time}
										</Text>
										<Text style={styles.resultText}>
											{item.number}
										</Text>
									</View>
								))}
							</ScrollView>
						);
					})() : (
						(() => {
							// Prepare table data for other categories
							const tableData = [];
							data?.forEach((itex) => {
								itex.result?.forEach((resItem) => {
									tableData.push({
										time: mode === 'scraper' ? resItem.date : resItem.time,
										number: resItem.number,
									});
								});
							});

							// Console log table data that shows in ResultsScreen
							console.log('📊 [ResultsScreen] Table Data:', {
								timestamp: new Date().toISOString(),
								title: title,
								tableData: tableData,
							});

							return (
								<ScrollView style={{ marginTop: 10 }}>
									{tableData.map((item, idx) => (
										<View
											key={idx}
											style={styles.resultRow}>
											<Text style={styles.resultText}>
												{item.time}
											</Text>
											<Text style={styles.resultText}>
												{item.number}
											</Text>
										</View>
									))}
								</ScrollView>
							);
						})()
					)}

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
		marginHorizontal: 20,
		padding: 10,
	},
	resultHeader: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		borderBottomWidth: 1,
		borderBottomColor: 'whitesmoke',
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
