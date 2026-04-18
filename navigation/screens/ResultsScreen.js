import {
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
	Modal,
	FlatList,
	ActivityIndicator,
} from 'react-native';
import React, { useState, useCallback, useEffect } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import moment from 'moment';
import { useSelector } from 'react-redux';
import FetchResultsWithDate from '../../utils/Apicall/FetchResultsWithDate';
import { roundTimeToSlot } from '../../utils/roundTimeToSlot';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Future dates block — max = right now (cannot pick tomorrow). */
const clampDateToToday = (d) => {
	const max = new Date();
	return d > max ? max : d;
};

const ResultsScreen = () => {
	const navigation = useNavigation();
	const selected = useSelector((state) => state.selectedResult.selected);

	const goBack = useCallback(() => {
		if (navigation.canGoBack()) navigation.goBack();
		else navigation.navigate('HomeStack');
	}, [navigation]);

	const [show, setShow] = useState(false);
	const [calendarDate, setDate] = useState(() => clampDateToToday(new Date()));
	const [modalPickerDate, setModalPickerDate] = useState(() =>
		clampDateToToday(new Date()),
	);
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

	const applyDateSelection = useCallback(
		(pickedDate) => {
			const safe = clampDateToToday(pickedDate);
			setDate(safe);
			setSelectedMoment(safe);
			setLoading(true);
			FetchResultsWithDate(safe, title, setData, mode, setLoading);
		},
		[title, mode],
	);

	/** Android: dialog closed or date chosen */
	const onAndroidDateChange = (event, selectedDate) => {
		setShow(false);
		if (event?.type === 'dismissed') return;
		if (!selectedDate) return;
		applyDateSelection(selectedDate);
	};

	const openDatePicker = () => {
		setModalPickerDate(clampDateToToday(calendarDate));
		setShow(true);
	};

	const confirmIOSDate = () => {
		applyDateSelection(modalPickerDate);
		setShow(false);
	};

	const onIOSPickerChange = (_, selectedDate) => {
		if (selectedDate) setModalPickerDate(clampDateToToday(selectedDate));
	};

	const renderItem = useCallback(({ item, index }) => (
		<View
			style={[
				styles.resultRow,
				index % 2 === 0 ? styles.rowEven : styles.rowOdd,
			]}>
			<View style={styles.cellTime}>
				<View style={styles.cellAccent} />
				<Text style={styles.cellTimeText} numberOfLines={2}>
					{item.time}
				</Text>
			</View>
			<View style={styles.cellNumWrap}>
				<Text style={styles.cellNumText}>{item.number}</Text>
			</View>
		</View>
	), []);

	return (
		<SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
			<View style={styles.header}>
				<Pressable
					style={({ pressed }) => [
						styles.backBtn,
						pressed && styles.backBtnPressed,
					]}
					onPress={goBack}
					hitSlop={10}
					accessibilityLabel='Go back'>
					<Text style={styles.backChevron}>‹</Text>
				</Pressable>
				<View style={styles.titleBlock}>
					<Text style={styles.title}>{title || 'Results'}</Text>
					<Text style={styles.titleHint}>Live chart</Text>
				</View>
				<Pressable
					style={({ pressed }) => [
						styles.dateButton,
						pressed && styles.dateButtonPressed,
					]}
					onPress={openDatePicker}
					accessibilityLabel='Choose date'>
					<Text style={styles.dateIcon}>📅</Text>
					<View>
						<Text style={styles.dateButtonText}>
							{moment(calendarDate).format('DD MMM YYYY')}
						</Text>
						<Text style={styles.dateButtonHint}>Up to today</Text>
					</View>
				</Pressable>
			</View>

			{loading ? (
				<View style={styles.loaderWrap}>
					<ActivityIndicator size='large' color='#00f5d4' />
					<Text style={styles.loaderLabel}>Loading results…</Text>
				</View>
			) : (
				<View style={styles.resultBox}>
					<View style={styles.tableCard}>
						<View style={styles.resultHeader}>
							<Text style={[styles.resultHeaderText, styles.colTime]}>
								Time / Date
							</Text>
							<View style={styles.headerDivider} />
							<Text style={[styles.resultHeaderText, styles.colNum]}>Number</Text>
						</View>

						<View style={styles.headerUnderline} />

						<FlatList
							data={displayData}
							renderItem={renderItem}
							keyExtractor={(item, index) =>
								`${item.time}-${item.number}-${index}`
							}
							contentContainerStyle={styles.listContent}
							showsVerticalScrollIndicator={false}
							onEndReached={loadMoreData}
							onEndReachedThreshold={0.5}
							initialNumToRender={20}
							maxToRenderPerBatch={20}
							windowSize={10}
							removeClippedSubviews={true}
							ListEmptyComponent={
								<View style={styles.emptyWrap}>
									<Text style={styles.emptyTitle}>No records</Text>
									<Text style={styles.emptySub}>
										Try another date or check back later.
									</Text>
								</View>
							}
						/>
					</View>

					{Platform.OS === 'android' && show && (
						<DateTimePicker
							value={clampDateToToday(calendarDate)}
							mode='date'
							display='calendar'
							maximumDate={new Date()}
							onChange={onAndroidDateChange}
						/>
					)}

					{Platform.OS === 'ios' && (
						<Modal
							transparent
							visible={show}
							animationType='fade'
							onRequestClose={() => setShow(false)}>
							<View style={styles.modalOuter}>
								<Pressable
									style={styles.modalBackdrop}
									onPress={() => setShow(false)}
									accessibilityLabel='Close'
								/>
								<View style={styles.modalContent} pointerEvents='box-none'>
									<Text style={styles.modalTitle}>Select date</Text>
									<Text style={styles.modalSubtitle}>
										Future dates are not available
									</Text>
									<View style={styles.pickerWrap}>
										<DateTimePicker
											value={modalPickerDate}
											mode='date'
											display='inline'
											maximumDate={new Date()}
											onChange={onIOSPickerChange}
											textColor='#e8eef5'
											themeVariant='dark'
											style={styles.inlinePicker}
										/>
									</View>
									<View style={styles.modalActions}>
										<Pressable
											style={({ pressed }) => [
												styles.modalBtnSecondary,
												pressed && styles.modalBtnPressed,
											]}
											onPress={() => setShow(false)}>
											<Text style={styles.modalBtnSecondaryText}>Cancel</Text>
										</Pressable>
										<Pressable
											style={({ pressed }) => [
												styles.modalBtnPrimary,
												pressed && styles.modalBtnPressed,
											]}
											onPress={confirmIOSDate}>
											<Text style={styles.modalBtnPrimaryText}>Apply</Text>
										</Pressable>
									</View>
								</View>
							</View>
						</Modal>
					)}
				</View>
			)}
		</SafeAreaView>
	);
};

export default ResultsScreen;

const NEON = '#00f5d4';
const GOLD = '#ffd700';
const BG = '#0a1628';

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: BG,
	},
	backBtn: {
		width: 42,
		height: 42,
		borderRadius: 12,
		backgroundColor: 'rgba(255,255,255,0.06)',
		borderWidth: 1,
		borderColor: 'rgba(0,245,212,0.35)',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 10,
	},
	backBtnPressed: {
		opacity: 0.88,
		backgroundColor: 'rgba(255,255,255,0.12)',
	},
	backChevron: {
		color: '#fff',
		fontSize: 30,
		fontWeight: '300',
		marginTop: -2,
		lineHeight: 34,
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingHorizontal: 12,
		paddingTop: 12,
		paddingBottom: 14,
		borderBottomWidth: 1,
		borderBottomColor: 'rgba(0, 245, 212, 0.2)',
		backgroundColor: '#0d1f33',
	},
	titleBlock: {
		flex: 1,
		minWidth: 0,
		marginRight: 8,
	},
	title: {
		fontSize: 22,
		fontWeight: '900',
		color: '#fff',
		letterSpacing: 0.5,
	},
	titleHint: {
		marginTop: 4,
		fontSize: 11,
		fontWeight: '700',
		color: NEON,
		letterSpacing: 1.5,
		textTransform: 'uppercase',
	},
	dateButton: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#152238',
		paddingVertical: 10,
		paddingHorizontal: 14,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: 'rgba(255, 215, 0, 0.4)',
		gap: 8,
	},
	dateButtonPressed: {
		opacity: 0.85,
		backgroundColor: '#1a2d45',
	},
	dateIcon: {
		fontSize: 16,
	},
	dateButtonText: {
		color: GOLD,
		fontSize: 13,
		fontWeight: '800',
	},
	dateButtonHint: {
		marginTop: 2,
		fontSize: 9,
		fontWeight: '600',
		color: 'rgba(0, 245, 212, 0.7)',
		letterSpacing: 0.3,
	},
	loaderWrap: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 24,
	},
	loaderLabel: {
		marginTop: 14,
		fontSize: 14,
		color: 'rgba(255,255,255,0.55)',
		fontWeight: '600',
	},
	resultBox: {
		flex: 1,
		paddingHorizontal: 12,
		paddingTop: 12,
	},
	tableCard: {
		flex: 1,
		backgroundColor: '#0f1c2e',
		borderRadius: 16,
		borderWidth: 1,
		borderColor: 'rgba(0, 245, 212, 0.22)',
		overflow: 'hidden',
		shadowColor: NEON,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 8,
	},
	resultHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 14,
		paddingHorizontal: 12,
		backgroundColor: '#132436',
	},
	colTime: {
		flex: 1.15,
	},
	colNum: {
		flex: 0.85,
		textAlign: 'right',
		paddingRight: 8,
	},
	headerDivider: {
		width: 1,
		height: 22,
		backgroundColor: 'rgba(0, 245, 212, 0.25)',
		marginHorizontal: 6,
	},
	resultHeaderText: {
		fontSize: 12,
		fontWeight: '800',
		color: 'rgba(255,255,255,0.85)',
		letterSpacing: 1,
		textTransform: 'uppercase',
	},
	headerUnderline: {
		height: 2,
		backgroundColor: 'rgba(255, 215, 0, 0.45)',
	},
	listContent: {
		paddingBottom: 28,
		flexGrow: 1,
	},
	resultRow: {
		flexDirection: 'row',
		alignItems: 'center',
		minHeight: 52,
		paddingVertical: 10,
		paddingHorizontal: 10,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: 'rgba(255,255,255,0.08)',
	},
	rowEven: {
		backgroundColor: 'rgba(18, 36, 54, 0.65)',
	},
	rowOdd: {
		backgroundColor: 'rgba(12, 26, 42, 0.85)',
	},
	cellTime: {
		flex: 1.15,
		flexDirection: 'row',
		alignItems: 'center',
		paddingRight: 8,
	},
	cellAccent: {
		width: 3,
		height: 28,
		borderRadius: 2,
		backgroundColor: NEON,
		marginRight: 10,
	},
	cellTimeText: {
		flex: 1,
		fontSize: 15,
		fontWeight: '700',
		color: '#e8eef5',
	},
	cellNumWrap: {
		flex: 0.85,
		alignItems: 'flex-end',
		paddingRight: 6,
	},
	cellNumText: {
		fontSize: 22,
		fontWeight: '900',
		color: GOLD,
		textShadowColor: 'rgba(0,0,0,0.9)',
		textShadowOffset: { width: 0, height: 1 },
		textShadowRadius: 4,
	},
	emptyWrap: {
		paddingVertical: 48,
		paddingHorizontal: 24,
		alignItems: 'center',
	},
	emptyTitle: {
		fontSize: 17,
		fontWeight: '800',
		color: 'rgba(255,255,255,0.75)',
		marginBottom: 8,
	},
	emptySub: {
		fontSize: 13,
		color: 'rgba(255,255,255,0.45)',
		textAlign: 'center',
		lineHeight: 20,
	},
	modalOuter: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 20,
	},
	modalBackdrop: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: 'rgba(0,0,0,0.78)',
	},
	modalContent: {
		width: '100%',
		maxWidth: 380,
		backgroundColor: '#101b2c',
		paddingTop: 20,
		paddingBottom: 16,
		paddingHorizontal: 12,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(0, 245, 212, 0.4)',
		zIndex: 2,
		shadowColor: NEON,
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.25,
		shadowRadius: 20,
		elevation: 16,
	},
	modalTitle: {
		fontSize: 20,
		fontWeight: '900',
		color: '#fff',
		textAlign: 'center',
		letterSpacing: 0.3,
	},
	modalSubtitle: {
		marginTop: 6,
		marginBottom: 8,
		fontSize: 12,
		fontWeight: '600',
		color: 'rgba(255,255,255,0.5)',
		textAlign: 'center',
	},
	pickerWrap: {
		borderRadius: 14,
		overflow: 'hidden',
		backgroundColor: 'rgba(0,0,0,0.25)',
		marginTop: 4,
	},
	inlinePicker: {
		width: '100%',
		height: 360,
	},
	modalActions: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
		paddingHorizontal: 4,
	},
	modalBtnPrimary: {
		flex: 1,
		backgroundColor: NEON,
		paddingVertical: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	modalBtnPrimaryText: {
		fontSize: 16,
		fontWeight: '900',
		color: '#0a1628',
	},
	modalBtnSecondary: {
		flex: 1,
		backgroundColor: 'rgba(255,255,255,0.08)',
		paddingVertical: 14,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.2)',
	},
	modalBtnSecondaryText: {
		fontSize: 16,
		fontWeight: '800',
		color: 'rgba(255,255,255,0.9)',
	},
	modalBtnPressed: {
		opacity: 0.88,
	},
});
