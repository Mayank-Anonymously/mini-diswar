import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Animated, Easing } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { THEME } from '../theme';
import { deductBalance, addBalance } from '../../components/redux/slices/walletSlice';

// Spin Wheel Multipliers (1x up to 50x)
const multipliers = [0, 50, 0, 10, 0, 44, 0, 30, 0, 2];

export default function SpinWheelView() {
    const navigation = useNavigation();
    const walletBalance = useSelector((state) => state.wallet.balance);
    const dispatch = useDispatch();

    const [betAmount, setBetAmount] = useState(10);
    const [spinCount, setSpinCount] = useState(0); // For the "win 1 out of 5" algo
    const [isSpinning, setIsSpinning] = useState(false);
    
    // Animation Refs
    const spinAnim = useRef(new Animated.Value(0)).current;

    const handleIncreaseBet = () => setBetAmount(prev => prev + 10);
    const handleDecreaseBet = () => setBetAmount(prev => (prev > 10 ? prev - 10 : 10));

    const handleSpin = () => {
        if (isSpinning) return;
        
        if (walletBalance < betAmount) {
            Alert.alert(
                "Insufficient Funds", 
                "Add money in wallet to spin.",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Go to Wallet", onPress: () => navigation.navigate('Wallet') }
                ]
            );
            return;
        }

        setIsSpinning(true);
        // Deduct balance immediately
        dispatch(deductBalance({ 
            amount: betAmount, 
            type: 'Spin Wheel', 
            detail: `Bet ₹${betAmount} on Spin`, 
            status: 'Spinning...' 
        }));

        // Algo: 1 win out of 5 spins. If count < 4, land on 0 multiplier. Else land on a random win.
        let targetIndex = 0; // The index of the multiplier array
        
        if (spinCount >= 4) {
            // User wins! Pick a random index that has a > 0 multiplier
            const winIndices = multipliers.map((val, idx) => val > 0 ? idx : -1).filter(idx => idx !== -1);
            targetIndex = winIndices[Math.floor(Math.random() * winIndices.length)];
            setSpinCount(0);
        } else {
            // System wins! Pick a random index with 0 multiplier
            const lossIndices = multipliers.map((val, idx) => val === 0 ? idx : -1).filter(idx => idx !== -1);
            targetIndex = lossIndices[Math.floor(Math.random() * lossIndices.length)];
            setSpinCount(prev => prev + 1);
        }

        // Calculate rotation 
        // Wheel has N segments. targetIndex represents which segment should end up at the top
        const degreesPerSegment = 360 / multipliers.length;
        // We spin at least 5 full circles, plus the angle to land on targetIndex
        const randomExtraSpin = 5 * 360; 
        const targetAngle = randomExtraSpin + (360 - (targetIndex * degreesPerSegment));

        Animated.timing(spinAnim, {
            toValue: targetAngle,
            duration: 3000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start(() => {
            const wonMultiplier = multipliers[targetIndex];
            const wonAmount = wonMultiplier * betAmount;
            
            setIsSpinning(false);
            // Reset animation instantly (using modulo) so next spin doesn't rewind
            spinAnim.setValue(targetAngle % 360);

            if (wonAmount > 0) {
                dispatch(addBalance({
                    amount: wonAmount,
                    type: 'Spin Wheel',
                    detail: `Won from ₹${betAmount} Spin`,
                    status: 'Won'
                }));
                Alert.alert("JACKPOT!", `You won ₹${wonAmount}!`);
            } else {
                Alert.alert("Better Luck Next Time!", "The wheel landed on 0.");
            }
        });
    };

    const spin = spinAnim.interpolate({
        inputRange: [0, 360],
        outputRange: ['0deg', '360deg']
    });

    return (
        <ScrollView style={styles.container}>
            <View style={styles.headerBox}>
                <Text style={styles.title}>Neon Fortune Wheel</Text>
                <Text style={styles.subtitle}>Adjust bet and Spin to win up to 50x!</Text>
            </View>

            <View style={styles.wheelContainer}>
                {/* Pointer */}
                <View style={styles.pointer} />
                
                {/* Wheel */}
                <Animated.View style={[styles.wheel, { transform: [{ rotate: spin }] }]}>
                    {multipliers.map((m, index) => {
                        const deg = (360 / multipliers.length) * index;
                        const isWin = m > 0;
                        return (
                            <View 
                                key={index} 
                                style={[
                                    styles.segment, 
                                    { transform: [{ rotate: `${deg}deg` }] }
                                ]}
                            >
                                <View style={[styles.segmentInner, isWin ? styles.winSegment : styles.lossSegment]}>
                                    <Text style={styles.segmentText}>
                                        {m === 0 ? "0" : `₹${m * betAmount}`}
                                    </Text>
                                </View>
                            </View>
                        );
                    })}
                </Animated.View>
            </View>

            <View style={styles.betControls}>
                <Text style={styles.betTitle}>Current Bet</Text>
                <View style={styles.betRow}>
                    <TouchableOpacity style={styles.adjustBtn} onPress={handleDecreaseBet} disabled={isSpinning}>
                        <Text style={styles.adjustText}>-</Text>
                    </TouchableOpacity>
                    
                    <Text style={styles.betAmountText}>₹{betAmount}</Text>
                    
                    <TouchableOpacity style={styles.adjustBtn} onPress={handleIncreaseBet} disabled={isSpinning}>
                        <Text style={styles.adjustText}>+</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity 
                style={[styles.spinBtn, isSpinning && styles.spinBtnDisabled]} 
                onPress={handleSpin}
                disabled={isSpinning}
                activeOpacity={0.8}
            >
                <Text style={styles.spinBtnText}>{isSpinning ? 'SPINNING...' : 'SPIN WHEEL'}</Text>
            </TouchableOpacity>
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
        marginBottom: 30,
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: '#00f5d4', // Neon Cyan
        textShadowColor: 'rgba(0, 245, 212, 0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 15,
        textTransform: 'uppercase',
    },
    subtitle: {
        fontSize: 16,
        color: '#ccc',
        marginTop: 6,
    },
    wheelContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 320,
        marginBottom: 30,
        position: 'relative'
    },
    pointer: {
        position: 'absolute',
        top: -15,
        zIndex: 10,
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 15,
        borderRightWidth: 15,
        borderBottomWidth: 30,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#fff',
        transform: [{ rotate: '180deg' }],
        shadowColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 10,
    },
    wheel: {
        width: 300,
        height: 300,
        borderRadius: 150,
        borderWidth: 4,
        borderColor: '#1E2D40',
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#0a1628',
        shadowColor: '#ff2a5f',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 20,
        elevation: 15,
    },
    segment: {
        position: 'absolute',
        width: '50%',
        height: '50%',
        top: 0,
        left: '50%',
        transformOrigin: '0% 100%',
        alignItems: 'center',
        justifyContent: 'flex-start',
    },
    segmentInner: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        paddingTop: 10,
        borderLeftWidth: 1,
        borderColor: '#111822',
        position: 'absolute',
        left: '-50%',
    },
    winSegment: {
        backgroundColor: '#0f1f2e',
    },
    lossSegment: {
        backgroundColor: '#1E2D40',
    },
    segmentText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
        transform: [{ rotate: '90deg' }, { translateX: 20 }, { translateY: 25 }],
    },
    betControls: {
        backgroundColor: '#1E2D40',
        padding: 20,
        borderRadius: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#334455',
    },
    betTitle: {
        color: '#aaa',
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 10,
    },
    betRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    adjustBtn: {
        backgroundColor: '#0f1f2e',
        width: 50,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 25,
        borderWidth: 1,
        borderColor: '#00f5d4',
    },
    adjustText: {
        color: '#00f5d4',
        fontSize: 32,
        lineHeight: 35,
    },
    betAmountText: {
        color: '#fff',
        fontSize: 32,
        fontWeight: '900',
        marginHorizontal: 30,
        minWidth: 80,
        textAlign: 'center',
    },
    spinBtn: {
        backgroundColor: '#ff2a5f',
        paddingVertical: 18,
        borderRadius: 30, // Pill shaped button
        alignItems: 'center',
        shadowColor: '#ff2a5f',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.6,
        shadowRadius: 12,
        elevation: 8,
        marginBottom: 40,
    },
    spinBtnDisabled: {
        backgroundColor: '#555',
        shadowOpacity: 0,
    },
    spinBtnText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 20,
        letterSpacing: 2,
    }
});
