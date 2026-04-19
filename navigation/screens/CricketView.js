import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Animated, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { THEME } from '../theme';

export default function CricketView() {
    const navigation = useNavigation();
    const [predictionAmount, setPredictionAmount] = useState('');
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // Hardcoded mock balance check
    const walletBalance = 0;

    const handlePredict = (team) => {
        if (!predictionAmount || parseFloat(predictionAmount) <= 0) {
            Alert.alert("Error", "Enter a valid amount to predict");
            return;
        }
        
        if (parseFloat(predictionAmount) > walletBalance) {
            Alert.alert(
                "Insufficient Funds", 
                "Add money in wallet to predict.",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Go to Wallet", onPress: () => navigation.navigate('Wallet') }
                ]
            );
            return;
        }

        Alert.alert(
            "Confirm Prediction",
            `Predict ${team} to win for ₹${predictionAmount}? (1.5x return)`,
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Predict", 
                    onPress: () => {
                        Animated.sequence([
                            Animated.timing(scaleAnim, { toValue: 1.05, duration: 150, useNativeDriver: true }),
                            Animated.timing(scaleAnim, { toValue: 1, duration: 150, useNativeDriver: true })
                        ]).start();

                        Alert.alert("Success", `Prediction for ${team} submitted successfully.`);
                        setPredictionAmount('');
                    }
                }
            ]
        );
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.headerBox}>
                <Text style={styles.title}>Cricket Predictions</Text>
                <Text style={styles.subtitle}>Predict Today's Winner & Get 1.5x Return</Text>
            </View>

            <Animated.View style={[styles.matchCard, { transform: [{ scale: scaleAnim }] }]}>
                <Text style={styles.matchDate}>Today, 07:30 PM (T20)</Text>
                
                <View style={styles.teamsRow}>
                    <View style={styles.teamCol}>
                        <Image source={{ uri: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=100&h=100' }} style={styles.teamLogo} />
                        <Text style={styles.teamName}>Mumbai Indians</Text>
                    </View>
                    
                    <View style={styles.vsContainer}>
                        <Text style={styles.vsText}>VS</Text>
                    </View>

                    <View style={styles.teamCol}>
                        <Image source={{ uri: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&q=80&w=100&h=100' }} style={styles.teamLogo} />
                        <Text style={styles.teamName}>Chennai Super Kings</Text>
                    </View>
                </View>

                <View style={styles.predictionSection}>
                    <Text style={styles.predictionTitle}>Prediction Amount (₹)</Text>
                    <TextInput 
                        style={styles.input} 
                        placeholder="e.g. 500" 
                        placeholderTextColor="#888"
                        keyboardType="numeric"
                        value={predictionAmount}
                        onChangeText={setPredictionAmount}
                    />

                    <View style={styles.btnRow}>
                        <TouchableOpacity 
                            style={[styles.predictBtn, { backgroundColor: '#004BA0' }]} 
                            onPress={() => handlePredict('Mumbai Indians')}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.predictBtnText}>Predict MI</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={[styles.predictBtn, { backgroundColor: '#F9cd05' }]} 
                            onPress={() => handlePredict('Chennai Super Kings')}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.predictBtnText, { color: '#000' }]}>Predict CSK</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>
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
        fontSize: 24,
        fontWeight: 'bold',
        color: '#4caf50',
    },
    subtitle: {
        fontSize: 14,
        color: '#ccc',
        marginTop: 6,
    },
    matchCard: {
        backgroundColor: '#1E2D40',
        padding: 20,
        borderRadius: 16,
        shadowColor: '#4caf50',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 6,
        borderWidth: 1,
        borderColor: '#334455',
    },
    matchDate: {
        color: '#aaa',
        fontSize: 13,
        fontWeight: '600',
        alignSelf: 'center',
        marginBottom: 20,
        backgroundColor: '#142845',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    teamsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    teamCol: {
        flex: 1,
        alignItems: 'center',
    },
    teamLogo: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginBottom: 10,
        borderWidth: 2,
        borderColor: '#4caf50',
    },
    teamName: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    vsContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: THEME?.accent || '#01796F',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 10,
    },
    vsText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
    },
    predictionSection: {
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#334455',
        paddingTop: 20,
    },
    predictionTitle: {
        color: '#ccc',
        fontSize: 14,
        marginBottom: 10,
        fontWeight: '600',
    },
    input: {
        backgroundColor: '#142845',
        color: '#fff',
        borderRadius: 8,
        padding: 14,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#334455',
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    predictBtn: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
        marginHorizontal: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 4,
    },
    predictBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15,
    }
});
