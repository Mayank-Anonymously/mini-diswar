import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import DrawerNavigator from './navigation/drawer/navigtor';
import { store } from './components/redux/reducer';
import { Provider } from 'react-redux';
import React, { useEffect } from 'react';
import httpClient, { navigate, navigationRef, APP_VERSION } from './utils/httpClient';

export default function App() {
	useEffect(() => {
		const checkVersion = async () => {
			try {
				const response = await httpClient.get('/app/version-config');
				if (response.data) {
					const { minRequiredVersion, otaUrl, message, changelog } = response.data;

					// Compare semantic versions string
					if (minRequiredVersion && APP_VERSION < minRequiredVersion) {
						// Simple string comparison works for "2.0.0" vs "1.9.9" but fails for "2.0.0" vs "10.0.0".
						// Robust semantic version comparison advisable, but user said "version < minRequiredVersion".
						// Assuming standard semantic versioning, let's do a basic split check or string check if strictly format holds.
						// Better: use a simple comparator.

						const v1parts = APP_VERSION.split('.').map(Number);
						const v2parts = minRequiredVersion.split('.').map(Number);
						let updateNeeded = false;

						for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
							const v1 = v1parts[i] || 0;
							const v2 = v2parts[i] || 0;
							if (v1 < v2) {
								updateNeeded = true;
								break;
							}
							if (v1 > v2) break;
						}

						if (updateNeeded) {
							// Wait for navigation to be ready if needed, or rely on initial route override if we could
							// But since we are inside useEffect, we might race with mounting.
							// setTimeout to ensure nav is ready or check isReady()
							setTimeout(() => {
								navigate('UpdateScreen', {
									message: message || 'A mandatory update is available.',
									changelog: changelog,
									otaUrl: otaUrl,
									minRequiredVersion: minRequiredVersion
								});
							}, 1000);
						}
					}
				}
			} catch (error) {
				console.error("Version check failed", error);
			}
		};

		checkVersion();
	}, []);

	return (
		<NavigationContainer ref={navigationRef}>
			<Provider store={store}>
				<DrawerNavigator />
			</Provider>
		</NavigationContainer>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#fff',
		alignItems: 'center',
		justifyContent: 'center',
	},
});
