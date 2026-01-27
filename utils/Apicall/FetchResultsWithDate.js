import httpClient from '../httpClient';
import moment from 'moment';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FetchResultsWithDate = async (curmomnet, title, setdata, mode, setLoading) => {
	setLoading(true);
	const formatdate = moment(curmomnet).format('YYYY-MM-DD');
	const cacheKey = `results_${title}_${formatdate}_${mode}`;

	try {
		// Try to get cached data first
		const cachedData = await AsyncStorage.getItem(cacheKey);
		if (cachedData) {
			const parsedData = JSON.parse(cachedData);
			if (parsedData && Array.isArray(parsedData) && parsedData.length > 0) {
				setdata(parsedData);
				setLoading(false); // Show cached data immediately
			}
		}
	} catch (e) {
		console.error('Error reading cache:', e);
	}

	console.log(`Fetching results for: ${title}`);

	const url = `/fetch-results-by-month/${formatdate}/${title}/${mode}`;

	httpClient
		.get(url)
		.then(async function (response) {
			const newData = response.data.data;
			setdata(newData);
			setLoading(false);

			// Update cache
			try {
				if (newData && Array.isArray(newData)) {
					await AsyncStorage.setItem(cacheKey, JSON.stringify(newData));
				}
			} catch (e) {
				console.error('Error saving cache:', e);
			}
		})
		.catch(function (error) {
			console.error(error);
			setLoading(false);
		});
};

export default FetchResultsWithDate;
