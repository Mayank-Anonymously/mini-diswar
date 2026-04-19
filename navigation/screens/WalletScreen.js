import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert } from 'react-native';
import { THEME } from '../theme';
import { useSelector, useDispatch } from 'react-redux';
import { deductBalance } from '../../components/redux/slices/walletSlice';

export default function WalletScreen() {
    const balance = useSelector(state => state.wallet.balance);
    const dispatch = useDispatch();
    const [loadAmount, setLoadAmount] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [upiId, setUpiId] = useState('');

    const handleLoadWallet = () => {
        if (parseFloat(loadAmount) < 100) {
            Alert.alert("Error", "Minimum load amount is ₹100");
            return;
        }
        if (!upiId) {
            Alert.alert("Error", "Please enter your UPI ID");
            return;
        }
        Alert.alert(
            "Load Request Sent",
            `A request to load ₹${loadAmount} from ${upiId} is submitted. (Admin will verify and approve).`
        );
        setLoadAmount('');
    };

    const handleWithdraw = () => {
        if (parseFloat(withdrawAmount) < 500) {
            Alert.alert("Error", "Minimum withdrawal is ₹500");
            return;
        }
        if (parseFloat(withdrawAmount) > balance) {
            Alert.alert("Error", "Insufficient balance");
            return;
        }
        Alert.alert(
            "Withdrawal Request Sent",
            `A request to withdraw ₹${withdrawAmount} to your registered UPI is submitted.`
        );
        dispatch(deductBalance({ amount: parseFloat(withdrawAmount), type: 'Wallet', detail: 'Withdrawal Request', status: 'Pending' }));
        setWithdrawAmount('');
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.balanceCard}>
                <Text style={styles.balanceTitle}>Wallet Balance</Text>
                <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Load Wallet</Text>
                <Text style={styles.noteText}>Minimum ₹100. Scan the QR code below then submit details.</Text>

                {/* Dummy QR placeholder */}
                <View style={styles.qrPlaceholder}>
                    <Text style={styles.qrText}>[ Admin UPI QR Code ]</Text>
                </View>

                <TextInput 
                    style={styles.input} 
                    placeholder="Enter Amount to Load" 
                    placeholderTextColor="#888"
                    keyboardType="numeric"
                    value={loadAmount}
                    onChangeText={setLoadAmount}
                />
                <TextInput 
                    style={styles.input} 
                    placeholder="Your UPI ID (used for transfer)" 
                    placeholderTextColor="#888"
                    value={upiId}
                    onChangeText={setUpiId}
                />
                <TouchableOpacity style={styles.button} onPress={handleLoadWallet}>
                    <Text style={styles.buttonText}>Submit Load Request</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Withdraw from Wallet</Text>
                <Text style={styles.noteText}>Minimum ₹500. Deducted via your registered UPI ID.</Text>
                <TextInput 
                    style={styles.input} 
                    placeholder="Enter Amount to Withdraw" 
                    placeholderTextColor="#888"
                    keyboardType="numeric"
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                />
                <TouchableOpacity style={[styles.button, styles.withdrawButton]} onPress={handleWithdraw}>
                    <Text style={styles.buttonText}>Request Withdrawal</Text>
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
    balanceCard: {
        backgroundColor: THEME?.highlight || '#142845',
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 20,
    },
    balanceTitle: {
        color: '#ccc',
        fontSize: 16,
    },
    balanceAmount: {
        color: '#fff',
        fontSize: 32,
        fontWeight: 'bold',
        marginTop: 8,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME?.text || '#fff',
        marginBottom: 6,
    },
    noteText: {
        fontSize: 12,
        color: '#aaa',
        marginBottom: 12,
    },
    qrPlaceholder: {
        height: 150,
        width: 150,
        backgroundColor: '#eee',
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderRadius: 8,
    },
    qrText: {
        color: '#333',
        fontWeight: 'bold',
    },
    input: {
        backgroundColor: '#1E2D40',
        color: '#fff',
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334455',
    },
    button: {
        backgroundColor: THEME?.accent || '#01796F',
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    withdrawButton: {
        backgroundColor: '#C23B22',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    divider: {
        height: 1,
        backgroundColor: '#334455',
        marginBottom: 24,
    }
});
