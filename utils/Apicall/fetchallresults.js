// utils/Apicall/fetchallresults.js
import httpClient from '../httpClient';

export const fetchallapi = async () => {
	try {
		const response = await httpClient.get('/fetch-result-direct');
		return response.data.data; // return the data to be used in Redux
	} catch (error) {
		console.error('Error in fetchallapi:', error);
		throw error; // Let Redux Toolkit handle the rejection
	}
};
