import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet } from 'react-native';
import DrawerNavigator from './navigation/drawer/navigtor';
import { store } from './components/redux/reducer';
import { Provider } from 'react-redux';
import React, { useEffect, useState } from 'react';
import httpClient, { navigate, navigationRef, APP_VERSION } from './utils/httpClient';
import { shouldSkipForceUpdateUI } from './utils/static';

function versionLessThan(a, b) {
	const v1parts = String(a || '')
		.split('.')
		.map(Number);
	const v2parts = String(b || '')
		.split('.')
		.map(Number);
	for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
		const x = v1parts[i] || 0;
		const y = v2parts[i] || 0;
		if (x < y) return true;
		if (x > y) return false;
	}
	return false;
}

/** Avoid white-screen crash loop; MI / low-RAM devices still benefit from graceful fail */
class RootErrorBoundary extends React.Component {
	constructor(props) {
		super(props);
		this.state = { error: null };
	}

	static getDerivedStateFromError(error) {
		return { error };
	}

	componentDidCatch(error, info) {
		console.warn('RootErrorBoundary', error, info?.componentStack);
	}

	render() {
		if (this.state.error) {
			return (
				<View style={fallbackStyles.screen}>
					<Text style={fallbackStyles.title}>Mini Diswar</Text>
					<Text style={fallbackStyles.msg}>
						App start mein dikat aayi. App band karke dubara kholein. Agar baar‑baar
						hota hai to naya APK install karein (OTA + purana native mix kabhi‑kabhi crash
						karta hai).
					</Text>
				</View>
			);
		}
		return this.props.children;
	}
}

const fallbackStyles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: '#0a1628',
		justifyContent: 'center',
		padding: 24,
	},
	title: {
		color: '#fff',
		fontSize: 22,
		fontWeight: '800',
		marginBottom: 16,
		textAlign: 'center',
	},
	msg: {
		color: 'rgba(255,255,255,0.82)',
		fontSize: 15,
		lineHeight: 22,
		textAlign: 'center',
	},
});

export default function App() {
	const [navigationReady, setNavigationReady] = useState(false);

	useEffect(() => {
		if (!navigationReady) return undefined;
		const checkVersion = async () => {
			if (shouldSkipForceUpdateUI) return;
			try {
				const response = await httpClient.get('/app/version-config');
				if (!response.data) return;
				const { minRequiredVersion, otaUrl, message, changelog } = response.data;

				if (minRequiredVersion && versionLessThan(APP_VERSION, minRequiredVersion)) {
					requestAnimationFrame(() => {
						setTimeout(() => {
							if (!navigationRef.isReady()) return;
							navigate('UpdateScreen', {
								message: message || 'A mandatory update is available.',
								changelog: changelog,
								otaUrl: otaUrl,
								minRequiredVersion: minRequiredVersion,
							});
						}, 400);
					});
				}
			} catch (error) {
				console.error('Version check failed', error);
			}
		};

		checkVersion();
		return undefined;
	}, [navigationReady]);

	return (
		<RootErrorBoundary>
			<Provider store={store}>
				<NavigationContainer
					ref={navigationRef}
					onReady={() => setNavigationReady(true)}>
					<StatusBar style='light' />
					<DrawerNavigator />
				</NavigationContainer>
			</Provider>
		</RootErrorBoundary>
	);
}
