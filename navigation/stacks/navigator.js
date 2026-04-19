import { createNativeStackNavigator } from '@react-navigation/native-stack';
import UpdateScreen from '../screens/UpdateScreenTemp';
import HomeScreen from '../screens/HomeScreen';
import WalletScreen from '../screens/WalletScreen';
import AuthScreen from '../screens/AuthScreen';
import HistoryScreen from '../screens/HistoryScreen';
import d from '../../assets/mini-desawar.png';
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View, Alert } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import ResultsScreen from '../screens/ResultsScreen';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchResults } from '../../components/redux/slices/resultSlice';
import { THEME } from '../theme';

const Stack = createNativeStackNavigator();

const headerBase = {
	backgroundColor: THEME.header,
	borderBottomWidth: 1,
	borderBottomColor: THEME.headerBorder,
};

const StackNavigator = () => {
	const navigation = useNavigation();
	const dispatch = useDispatch();
    const walletBalance = useSelector(state => state.wallet.balance);
	return (
		<Stack.Navigator
			screenOptions={{
				headerShown: true,
				headerStyle: headerBase,
				headerTintColor: THEME.text,
				headerTitleStyle: {
					fontWeight: '800',
					color: THEME.text,
					fontSize: 17,
				},
				headerShadowVisible: false,
				contentStyle: { backgroundColor: THEME.bg },
			}}>
			{/* <Stack.Screen
				name='Splash'
				component={SplashScreen}
				options={({ route }) => ({
					title: 'Mini Diswar Results',
					headerStyle: {
						backgroundColor: '#01796F',
					},
					headerTitleStyle: {
						fontWeight: 'bold',
						color: 'white',
					},

					headerLeft: ({ route }) => (
						<Pressable onPress={() => navigation.openDrawer()}>
							<MaterialIcons
								name='menu'
								size={30}
								style={{ marginRight: 10 }}
								color='white'
							/>
						</Pressable>
					),
					headerRight: ({ route }) => (
						<View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
							<TouchableOpacity onPress={() => dispatch(fetchResults())}>
								<Image
									source={d}
									resizeMode='cover'
									style={{
										resizeMode: 'contain',
										width: 40,
										height: 40,
										marginRight: 10,
									}}
								/>
							</TouchableOpacity>
						</View>
					),
				})}
			/> */}
			<Stack.Screen
				name='Home'
				component={HomeScreen}
				options={({ navigation }) => ({
					title: 'Mini Diswar Results',
					headerLeft: () => (
						<Pressable onPress={() => navigation.openDrawer()} hitSlop={12}>
							<MaterialIcons
								name='menu'
								size={28}
								style={{ marginRight: 10 }}
								color={THEME.text}
							/>
						</Pressable>
					),
					headerRight: () => (
						<View style={styles.headerRight}>
							<TouchableOpacity
								onPress={() => dispatch(fetchResults())}
								activeOpacity={0.85}>
								<Image
									source={d}
									resizeMode='contain'
									style={styles.headerLogo}
								/>
							</TouchableOpacity>
							<TouchableOpacity
								onPress={() => navigation.navigate('Auth')}
								style={{ marginLeft: 8, marginRight: 8, alignItems: 'center' }}>
								<Ionicons name="person-outline" size={24} color={THEME.text} />
								<Text style={{ color: THEME.accent, fontSize: 10, fontWeight: 'bold' }}>Login</Text>
							</TouchableOpacity>
							<TouchableOpacity
								onPress={() => navigation.navigate('Wallet')}
								style={{ marginLeft: 8, marginRight: 8, alignItems: 'center' }}>
								<Ionicons name="wallet-outline" size={24} color={THEME.text} />
								<Text style={{ color: THEME.accent, fontSize: 10, fontWeight: 'bold' }}>₹{walletBalance}</Text>
							</TouchableOpacity>
							<Text style={styles.shareLabel}>Refresh</Text>
						</View>
					),
				})}
			/>
			<Stack.Screen
				name='Results'
				component={ResultsScreen}
				options={{
					headerShown: false,
				}}
			/>
			<Stack.Screen
				name='Wallet'
				component={WalletScreen}
				options={{
					title: 'My Wallet',
				}}
			/>
			<Stack.Screen
				name='Auth'
				component={AuthScreen}
				options={{
					headerShown: false,
				}}
			/>
			<Stack.Screen
				name='History'
				component={HistoryScreen}
				options={{
					title: 'Transaction History',
				}}
			/>
			<Stack.Screen
				name='UpdateScreen'
				component={UpdateScreen}
				options={{ headerShown: false, gestureEnabled: false }}
			/>
		</Stack.Navigator>
	);
};

export default StackNavigator;

const styles = StyleSheet.create({
	headerRight: {
		flexDirection: 'row',
		alignItems: 'center',
		marginRight: 4,
	},
	headerLogo: {
		width: 40,
		height: 40,
		marginRight: 8,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: THEME.headerBorder,
	},
	shareLabel: {
		color: THEME.accent,
		fontWeight: '800',
		fontSize: 13,
	},
});
