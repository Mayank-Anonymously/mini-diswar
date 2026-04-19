import React from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView } from 'react-native';
import { THEME } from '../theme';
import { useSelector } from 'react-redux';

export default function HistoryScreen() {
    const history = useSelector(state => state.wallet.history);
    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.typeText}>{item.type}</Text>
                <Text style={styles.dateText}>{item.date}</Text>
            </View>
            <View style={styles.cardBody}>
                <Text style={styles.detailText}>{item.detail}</Text>
                <Text style={[
                    styles.statusText, 
                    item.status.includes('+') ? styles.statusSuccess : styles.statusPending
                ]}>
                    {item.status}
                </Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Your Transaction Hub</Text>
                <Text style={styles.subtitle}>Recent Activity</Text>
            </View>

            <FlatList
                data={history}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ padding: 16 }}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>No recent activity found.</Text>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME?.bg || '#0a1628',
    },
    header: {
        padding: 20,
        backgroundColor: '#0f1f2e',
        borderBottomWidth: 1,
        borderBottomColor: '#334455',
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: THEME?.accent || '#01796F',
    },
    subtitle: {
        color: '#ccc',
        marginTop: 4,
    },
    card: {
        backgroundColor: '#1E2D40',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334455',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    typeText: {
        color: '#ffc107',
        fontWeight: 'bold',
        fontSize: 14,
    },
    dateText: {
        color: '#888',
        fontSize: 12,
    },
    cardBody: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    detailText: {
        color: '#fff',
        fontSize: 15,
        flex: 1,
        marginRight: 10,
    },
    statusText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    statusSuccess: {
        color: '#4caf50',
    },
    statusPending: {
        color: '#ff9800',
    },
    emptyText: {
        color: '#888',
        textAlign: 'center',
        marginTop: 40,
    }
});
