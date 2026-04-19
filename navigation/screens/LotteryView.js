import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { THEME } from '../theme';
import { deductBalance } from '../../components/redux/slices/walletSlice';

// Generating exactly 12 mock tickets. Some might look sold out by default to show UI capability.
const initialTickets = Array.from({ length: 12 }).map((_, i) => ({
    id: `TK-00${i + 1}`,
    number: i + 1,
    isSold: i === 3 || i === 7, // Ticket 4 and 8 are sold already
}));

export default function LotteryView() {
    const navigation = useNavigation();
    const walletBalance = useSelector((state) => state.wallet.balance);
    const dispatch = useDispatch();

    const [tickets, setTickets] = useState(initialTickets);
    const [selectedTicket, setSelectedTicket] = useState(null);

    const handleSelectTicket = (ticket) => {
        if (ticket.isSold) {
            Alert.alert("Already Sold", "This ticket is no longer available.");
            return;
        }
        setSelectedTicket(ticket);
    };

    const handleBuyTicket = () => {
        if (!selectedTicket) {
            Alert.alert("Choose a Ticket", "Please select a ticket first.");
            return;
        }

        if (walletBalance < 100) {
            Alert.alert(
                "Insufficient Funds", 
                "Add money in wallet to buy tickets.",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Go to Wallet", onPress: () => navigation.navigate('Wallet') }
                ]
            );
            return;
        }

        Alert.alert(
            "Confirm Purchase",
            `Buy Lottery Ticket #${selectedTicket.number} for ₹100?`,
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Buy", 
                    onPress: () => {
                        dispatch(deductBalance({ 
                            amount: 100, 
                            type: 'Lottery', 
                            detail: `Purchased Ticket #${selectedTicket.number}`, 
                            status: 'Pending Draw' 
                        }));
                        
                        setTickets((prev) => 
                            prev.map((t) => t.id === selectedTicket.id ? { ...t, isSold: true } : t)
                        );
                        setSelectedTicket(null);
                        Alert.alert("Success", `Ticket #${selectedTicket.number} Purchased Successfully!`);
                    }
                }
            ]
        );
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.headerBox}>
                <Text style={styles.title}>Lucky 12 Lottery</Text>
                <Text style={styles.prizeSubtitle}>Win up to ₹50 Lakhs!</Text>
            </View>

            <View style={styles.gridContainer}>
                {tickets.map((ticket) => {
                    const isSelected = selectedTicket?.id === ticket.id;
                    return (
                        <TouchableOpacity 
                            key={ticket.id} 
                            style={[
                                styles.ticketBox, 
                                ticket.isSold && styles.ticketSold,
                                isSelected && styles.ticketSelected
                            ]}
                            activeOpacity={0.8}
                            onPress={() => handleSelectTicket(ticket)}
                        >
                            <Text style={[styles.ticketNumber, ticket.isSold && styles.textSold]}>
                                {ticket.number < 10 ? `0${ticket.number}` : ticket.number}
                            </Text>
                            {ticket.isSold ? (
                                <Text style={styles.soldLabel}>SOLD</Text>
                            ) : (
                                <Text style={styles.priceLabel}>₹100</Text>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>

            <View style={styles.actionCard}>
                <Text style={styles.selectedTitle}>
                    {selectedTicket ? `Selected Ticket: #${selectedTicket.number}` : 'Select a ticket'}
                </Text>
                <TouchableOpacity 
                    style={[styles.buyBtn, (!selectedTicket) && styles.disabledBtn]} 
                    onPress={handleBuyTicket}
                    disabled={!selectedTicket}
                >
                    <Text style={styles.buyBtnText}>BUY NOW - ₹100</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME?.bg || '#0a1628',
        padding: 16,
    },
    headerBox: {
        marginTop: 10,
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: '#ff2a5f',
        textShadowColor: 'rgba(255, 42, 95, 0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 15,
        textTransform: 'uppercase',
    },
    prizeSubtitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ffd700',
        marginTop: 4,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    ticketBox: {
        width: '30%', // roughly 3 per row
        backgroundColor: '#1E2D40',
        borderRadius: 12,
        padding: 15,
        alignItems: 'center',
        marginBottom: 15,
        borderWidth: 2,
        borderColor: '#334455',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    ticketSold: {
        backgroundColor: '#111822',
        borderColor: '#222',
    },
    ticketSelected: {
        borderColor: '#00f5d4',
        backgroundColor: 'rgba(0, 245, 212, 0.1)',
        shadowColor: '#00f5d4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 10,
    },
    ticketNumber: {
        fontSize: 28,
        fontWeight: '900',
        color: '#fff',
    },
    textSold: {
        color: '#555',
        textDecorationLine: 'line-through',
    },
    soldLabel: {
        fontSize: 12,
        color: '#ff4444',
        fontWeight: 'bold',
        marginTop: 4,
    },
    priceLabel: {
        fontSize: 12,
        color: '#00f5d4',
        fontWeight: 'bold',
        marginTop: 4,
    },
    actionCard: {
        backgroundColor: '#0f1f2e',
        padding: 20,
        borderRadius: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(0, 245, 212, 0.4)',
        paddingBottom: 40,
    },
    selectedTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    buyBtn: {
        backgroundColor: '#ff2a5f',
        paddingVertical: 14,
        paddingHorizontal: 40,
        borderRadius: 30, // Pill shaped button
        width: '100%',
        alignItems: 'center',
        shadowColor: '#ff2a5f',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.6,
        shadowRadius: 12,
        elevation: 8,
    },
    disabledBtn: {
        backgroundColor: '#334455',
        shadowOpacity: 0,
    },
    buyBtnText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 18,
        letterSpacing: 1,
    }
});
