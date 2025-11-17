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

const momentnow = moment().format('YYYY-MM-DD');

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

// Single item (memoized for performance)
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

	const result =
		title === 'Minidiswar' ? results?.[results.length - 1] : results?.[0];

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
				<Text style={styles.nextResultText}>Next Result: {next_result}</Text>
			</View>
		</ImageBackground>
	);	
});

const HomeScreen = () => {
	const navigation = useNavigation();
	const dispatch = useDispatch();
	const { data, status } = useSelector((state) => state.results);

	// Fetch results
	useEffect(() => {
		dispatch(fetchResults());
		const interval = setInterval(() => {
			dispatch(fetchResults());
		}, 15000); // every 15s
		return () => clearInterval(interval);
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
		({ item }) => (
			<TouchableOpacity onPress={() => handlePress(item)}>
				<Item
					title={item.categoryname}
					next_result={item.next_result}
					results={
						item.categoryname === 'Minidiswar'
							? item.result
									.filter((ite) => ite.date === momentnow)
									.flatMap((it) => it.times)
							: item.result
					}
				/>
			</TouchableOpacity>
		),
		[handlePress]
	);

	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.container}>
				<Marquee
					text='Welcome to Minidiswar Results!'
					duration={10000}
				/>

				{status === 'loading' && (
					<View style={styles.lottieOverlay}>
						<LottieView
							source={require('../../assets/animations/refresh.json')}
							autoPlay
							loop
							style={{ width: 400, height: 400, position: 'absolute' }}
						/>
						<LottieView
							source={require('../../assets/animations/confetti.json')}
							autoPlay
							loop
							style={{ width: 1000, height: 1000, position: 'absolute' }}
						/>
					</View>
				)}

				<FlatList
					data={data}
					renderItem={renderItem}
					keyExtractor={(item) => item._id}
					numColumns={2}
					contentContainerStyle={{ paddingBottom: 30 }}
					initialNumToRender={6}
					windowSize={7}
					removeClippedSubviews
					maxToRenderPerBatch={6}
					getItemLayout={(_, index) => ({
						length: 166, // item height + margin
						offset: 166 * index,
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
		backgroundColor: '#f7d560',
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
		fontSize: 10,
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
});

export default HomeScreen;
