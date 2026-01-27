import httpClient from '../httpClient';

export const fetchallcategoryapi = (setdata) => {
	httpClient.get('/fetch-result-direct')
		.then(function (response) {
			setdata(response.data.data);
		})
		.catch(function (error) {
			console.error(error);
		});
};
