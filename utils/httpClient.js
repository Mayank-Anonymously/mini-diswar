import axios from 'axios';
import { Platform } from 'react-native';
import { HOST } from './static';
import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export const navigate = (name, params) => {
    if (navigationRef.isReady()) {
        navigationRef.navigate(name, params);
    }
};

export const APP_VERSION = '2.0.0';

// Global Axios Instance
const httpClient = axios.create({
    baseURL: HOST,
    headers: {
        'Content-Type': 'application/json',
        'x-app-version': APP_VERSION,
        'x-app-source': 'mobile',
        'x-platform': Platform.OS,
    },
});

// Response Interceptor for Force Update (HTTP 426)
httpClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            const { status, data } = error.response;

            // HTTP 426: Upgrade Required
            if (status === 426 && data?.forceUpdate) {
                navigate('UpdateScreen', {
                    message: data.message || 'A critical update is required.',
                    changelog: data.changelog || 'Performance improvements and bug fixes.',
                    otaUrl: data.otaUrl,
                    minRequiredVersion: data.minRequiredVersion
                });
            }
        }
        return Promise.reject(error);
    }
);

export default httpClient;
