import React, { useEffect, useState } from 'react';
import {
	View,
	Text,
	StyleSheet,
	Image,
	TouchableOpacity,
	ActivityIndicator,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import d from '../../assets/mini-desawar.png';
import { fetchallcategoryapi } from '../../utils/Apicall/FetchAllCategory';
import { APP_VERSION } from '../../utils/static';

const NEON = '#00f5d4';
const GOLD = '#ffd700';
const BG = '#0a0e17';

const CustomDrawer = (props) => {
	const { navigation } = props;
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		setLoading(true);
		fetchallcategoryapi((list) => {
			setData(list);
			setLoading(false);
		});
	}, []);

	return (
		<DrawerContentScrollView
			{...props}
			contentContainerStyle={styles.container}
			showsVerticalScrollIndicator={false}>
			<View style={styles.drawerHeader}>
				<View style={styles.logoRing}>
					<Image
						source={d}
						resizeMode='contain'
						style={styles.logo}
					/>
				</View>
				<Text style={styles.appTitle}>Mini Diswar</Text>
				<Text style={styles.subTitle}>Live Results</Text>
			</View>

			<TouchableOpacity
				style={styles.homeRow}
				activeOpacity={0.85}
				onPress={() => navigation.navigate('HomeStack')}>
				<View style={styles.homeIcon} />
				<Text style={styles.homeLabel}>Home</Text>
				<Text style={styles.chevron}>›</Text>
			</TouchableOpacity>

			<TouchableOpacity
				style={styles.homeRow}
				activeOpacity={0.85}
				onPress={() => navigation.navigate('History')}>
				<View style={[styles.homeIcon, { backgroundColor: '#ff9800' }]} />
				<Text style={styles.homeLabel}>History & Transactions</Text>
				<Text style={styles.chevron}>›</Text>
			</TouchableOpacity>

			<Text style={styles.sectionLabel}>Categories</Text>

			{loading ? (
				<View style={styles.loaderWrap}>
					<ActivityIndicator size='large' color={NEON} />
					<Text style={styles.loaderText}>Loading markets…</Text>
				</View>
			) : data.length === 0 ? (
				<View style={styles.emptyBox}>
					<Text style={styles.emptyTitle}>No categories yet</Text>
					<Text style={styles.emptySub}>
						Check connection or pull to refresh. API should return a list at
						fetch-result-direct.
					</Text>
				</View>
			) : (
				data.map((item, index) => (
					<TouchableOpacity
						key={
							item.id?.toString() ||
							item._id?.toString() ||
							`${item.categoryname}-${index}`
						}
						style={styles.catRow}
						activeOpacity={0.85}
						onPress={() =>
							navigation.navigate('Results', {
								title: item.categoryname,
								item: item.result,
								date: item.date,
								mode: item.mode,
								loadingg: false,
							})
						}>
						<View style={styles.catAccent} />
						<Text style={styles.catLabel} numberOfLines={1}>
							{item.categoryname}
						</Text>
						<Text style={styles.chevronMuted}>›</Text>
					</TouchableOpacity>
				))
			)}

			<View style={styles.footer}>
				<Text style={styles.footerVers}>v{APP_VERSION}</Text>
				<Text style={styles.footerCopy}>© Mini Diswar</Text>
			</View>
		</DrawerContentScrollView>
	);
};

const styles = StyleSheet.create({
	container: {
		flexGrow: 1,
		backgroundColor: BG,
		paddingBottom: 24,
	},
	drawerHeader: {
		paddingVertical: 28,
		paddingHorizontal: 20,
		alignItems: 'center',
		borderBottomWidth: 1,
		borderBottomColor: 'rgba(0,245,212,0.25)',
		backgroundColor: '#0f1520',
	},
	logoRing: {
		padding: 4,
		borderRadius: 56,
		borderWidth: 2,
		borderColor: GOLD,
		shadowColor: NEON,
		shadowOffset: { width: 0, height: 0 },
		shadowOpacity: 0.6,
		shadowRadius: 12,
		elevation: 8,
		marginBottom: 12,
	},
	logo: {
		width: 88,
		height: 88,
		borderRadius: 48,
	},
	appTitle: {
		fontSize: 22,
		fontWeight: '800',
		color: '#fff',
		letterSpacing: 1,
		textTransform: 'uppercase',
	},
	subTitle: {
		marginTop: 4,
		fontSize: 13,
		color: NEON,
		fontWeight: '600',
		letterSpacing: 2,
	},
	homeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginHorizontal: 14,
		marginTop: 18,
		paddingVertical: 14,
		paddingHorizontal: 14,
		borderRadius: 12,
		backgroundColor: '#151d2e',
		borderWidth: 1,
		borderColor: 'rgba(255,215,0,0.35)',
	},
	homeIcon: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: GOLD,
		marginRight: 12,
	},
	homeLabel: {
		flex: 1,
		fontSize: 16,
		fontWeight: '700',
		color: '#fff',
	},
	chevron: {
		fontSize: 22,
		color: GOLD,
		fontWeight: '300',
	},
	sectionLabel: {
		marginTop: 22,
		marginBottom: 10,
		marginHorizontal: 18,
		fontSize: 11,
		fontWeight: '700',
		color: 'rgba(255,255,255,0.45)',
		letterSpacing: 2,
		textTransform: 'uppercase',
	},
	catRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginHorizontal: 14,
		marginBottom: 8,
		paddingVertical: 14,
		paddingHorizontal: 12,
		borderRadius: 10,
		backgroundColor: '#121a28',
		borderWidth: 1,
		borderColor: 'rgba(0,245,212,0.15)',
	},
	catAccent: {
		width: 4,
		height: 28,
		borderRadius: 2,
		backgroundColor: NEON,
		marginRight: 12,
	},
	catLabel: {
		flex: 1,
		fontSize: 15,
		fontWeight: '600',
		color: '#e8eef5',
	},
	chevronMuted: {
		fontSize: 20,
		color: 'rgba(255,255,255,0.35)',
	},
	loaderWrap: {
		paddingVertical: 28,
		alignItems: 'center',
	},
	loaderText: {
		marginTop: 12,
		fontSize: 13,
		color: 'rgba(255,255,255,0.55)',
	},
	emptyBox: {
		marginHorizontal: 14,
		padding: 18,
		borderRadius: 12,
		backgroundColor: '#151d2e',
		borderWidth: 1,
		borderColor: 'rgba(255,80,80,0.35)',
	},
	emptyTitle: {
		fontSize: 15,
		fontWeight: '700',
		color: '#ff9b9b',
		marginBottom: 8,
	},
	emptySub: {
		fontSize: 12,
		lineHeight: 18,
		color: 'rgba(255,255,255,0.55)',
	},
	footer: {
		marginTop: 28,
		paddingTop: 20,
		borderTopWidth: 1,
		borderTopColor: 'rgba(255,255,255,0.08)',
		alignItems: 'center',
	},
	footerVers: {
		fontSize: 12,
		color: NEON,
		fontWeight: '600',
	},
	footerCopy: {
		fontSize: 11,
		color: 'rgba(255,255,255,0.35)',
		marginTop: 4,
	},
});

export default CustomDrawer;
