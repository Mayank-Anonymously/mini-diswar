import { Image, StyleSheet, Text, View } from 'react-native';
import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

const SPLASH_BG = '#0a1628';
const NEON = '#00f5d4';
const GOLD = '#ffd700';

const SplashScreen = () => {
	const navigation = useNavigation();

	useEffect(() => {
		const t = setTimeout(() => navigation.navigate('Home'), 800);
		return () => clearTimeout(t);
	}, [navigation]);

	return (
		<View style={styles.screen}>
			<View style={styles.ring}>
				<Image
					source={require('../../assets/mini-desawar.png')}
					style={styles.logo}
				/>
			</View>
			<Text style={styles.title}>Mini Diswar</Text>
			<Text style={styles.tagline}>Live Results</Text>
			<View style={styles.loaderBar}>
				<View style={styles.loaderGlow} />
			</View>
		</View>
	);
};

export default SplashScreen;

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: SPLASH_BG,
		padding: 24,
	},
	ring: {
		padding: 8,
		borderRadius: 88,
		borderWidth: 3,
		borderColor: GOLD,
		marginBottom: 24,
		shadowColor: NEON,
		shadowOffset: { width: 0, height: 0 },
		shadowOpacity: 0.55,
		shadowRadius: 16,
		elevation: 12,
	},
	logo: {
		height: 160,
		width: 160,
		borderRadius: 80,
		resizeMode: 'contain',
	},
	title: {
		fontSize: 28,
		fontWeight: '900',
		color: '#fff',
		letterSpacing: 2,
		textTransform: 'uppercase',
	},
	tagline: {
		marginTop: 8,
		fontSize: 14,
		fontWeight: '700',
		color: NEON,
		letterSpacing: 4,
	},
	loaderBar: {
		marginTop: 36,
		height: 4,
		width: 120,
		borderRadius: 2,
		backgroundColor: 'rgba(255,255,255,0.12)',
		overflow: 'hidden',
	},
	loaderGlow: {
		height: '100%',
		width: '45%',
		backgroundColor: NEON,
		borderRadius: 2,
	},
});
