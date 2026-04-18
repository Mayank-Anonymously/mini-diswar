import axios from 'axios';
import { Platform } from 'react-native';
import { HOST, APP_VERSION, shouldSkipForceUpdateUI } from './static';
import { createNavigationContainerRef } from '@react-navigation/native';

export { APP_VERSION };

export const navigationRef = createNavigationContainerRef();

export const navigate = (name, params) => {
    if (navigationRef.isReady()) {
        navigationRef.navigate(name, params);
    }
};

// Global Axios Instance
const httpClient = axios.create({
    baseURL: HOST,
    headers: {
        'Content-Type': 'application/json',
        'X-App-Version': APP_VERSION,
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

            // HTTP 426: Upgrade Required (standalone APK only; not Expo Go / dev)
            if (status === 426 && data?.forceUpdate && !shouldSkipForceUpdateUI) {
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
