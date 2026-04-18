import axios from 'axios';
import { HOST, APP_VERSION } from '../static';

export const fetchallcategoryapi = (setdata) => {
	const options = {
		method: 'GET',
		url: `${HOST}/fetch-result-direct`,
		headers: {
			'Content-type': 'application/json',
			'X-App-Version': APP_VERSION,
		},
	};
	axios
		.request(options)
		.then(function (response) {
			const payload = response?.data;
			let list = payload?.data;
			if (!Array.isArray(list) && Array.isArray(payload)) list = payload;
			if (!Array.isArray(list)) list = [];
			setdata(list);
		})
		.catch(function (error) {
			console.error(error);
			setdata([]);
		});
};
