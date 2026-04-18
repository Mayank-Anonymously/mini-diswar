import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import StackNavigator from '../stacks/navigator';
import CustomDrawer from './custom';
import ResultsScreen from '../screens/ResultsScreen';
import { THEME } from '../theme';

const Drawer = createDrawerNavigator();

const DrawerNavigator = () => {
	return (
		<Drawer.Navigator
			screenOptions={{
				headerShown: false,
				drawerStyle: {
					backgroundColor: '#0a0e17',
					width: '82%',
				},
			}}
			drawerContent={(props) => <CustomDrawer {...props} />}>
			<Drawer.Screen
				name='HomeStack'
				component={StackNavigator}
				options={{
					title: 'Mini Diswar Results',
				}}
			/>
			<Drawer.Screen
				name='Results'
				options={{
					headerShown: false,
					sceneContainerStyle: { backgroundColor: THEME.bg },
				}}
				component={ResultsScreen}
			/>
		</Drawer.Navigator>
	);
};

export default DrawerNavigator;
