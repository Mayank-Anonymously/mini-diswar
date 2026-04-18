// utils/Apicall/fetchallresults.js
import axios from 'axios';
import { HOST, APP_VERSION } from '../static';

export const fetchallapi = async () => {
	try {
		const response = await axios.get(`${HOST}/fetch-result-direct`, {
			headers: {
				'Content-Type': 'application/json',
				'X-App-Version': APP_VERSION,
			},
		});
		const payload = response?.data;
		let list = payload?.data;
		if (!Array.isArray(list) && Array.isArray(payload)) list = payload;
		return Array.isArray(list) ? list : [];
	} catch (error) {
		console.error('Error in fetchallapi:', error);
		throw error; // Let Redux Toolkit handle the rejection
	}
};
