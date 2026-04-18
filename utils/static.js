// Get app version from expo-constants
import Constants from 'expo-constants';

// export const HOST = "http://192.168.1.26:5000/api";
// export const HOST = 'https://ewn-bat-ball.vercel.app/api';
// export const HOST = 'https://13.61.215.183/api';
// export const HOST = 'http://192.168.1.14:5000/api';
// export const HOST = 'http://16.170.145.126/api';

/** Production API base (must match backend; only ONE export). */
export const HOST = 'https://api.mdresult.com/api';

export const APP_VERSION = Constants.expoConfig?.version || '2.0.3';

/** Expo Go + dev: "Update required" mat dikhao; standalone release APK mein chalega. */
export const shouldSkipForceUpdateUI =
	(typeof __DEV__ !== 'undefined' && __DEV__) || Constants.appOwnership === 'expo';
