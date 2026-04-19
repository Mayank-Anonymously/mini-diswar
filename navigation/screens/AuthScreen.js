import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, SafeAreaView } from 'react-native';
import { THEME } from '../theme';

export default function AuthScreen({ navigation }) {
    const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: Profile Completion
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');

    const handleRequestOtp = () => {
        if (!email.includes('@')) {
            Alert.alert("Invalid Email", "Please enter a valid email address");
            return;
        }
        // Mock API call to send OTP
        Alert.alert("OTP Sent", "A verification code has been sent to " + email);
        setStep(2);
    };

    const handleVerifyOtp = () => {
        if (otp.length < 4) {
            Alert.alert("Invalid OTP", "Please enter the complete OTP");
            return;
        }
        // Mock API call to verify OTP
        Alert.alert("OTP Verified", "Please complete your profile.");
        setStep(3);
    };

    const handleCompleteProfile = () => {
        if (!name || phone.length < 10) {
            Alert.alert("Invalid Details", "Please provide a valid name and phone number.");
            return;
        }
        // Mock API call to complete profile
        Alert.alert("Success", "Profile completed! Welcome to MiniDiswar.");
        if (navigation) {
            navigation.replace('Home');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.title}>
                    {step === 1 ? 'Login / Signup' : step === 2 ? 'Verify OTP' : 'Complete Profile'}
                </Text>
                
                <Text style={styles.subtitle}>
                    {step === 1 && 'Enter your email to receive a login link/OTP.'}
                    {step === 2 && `Enter the OTP sent to ${email}`}
                    {step === 3 && 'Just a few more details before you start!'}
                </Text>

                {step === 1 && (
                    <>
                        <TextInput 
                            style={styles.input}
                            placeholder="Email Address"
                            placeholderTextColor="#888"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={email}
                            onChangeText={setEmail}
                        />
                        <TouchableOpacity style={styles.btn} onPress={handleRequestOtp}>
                            <Text style={styles.btnText}>Request OTP</Text>
                        </TouchableOpacity>
                    </>
                )}

                {step === 2 && (
                    <>
                        <TextInput 
                            style={styles.input}
                            placeholder="Enter OTP"
                            placeholderTextColor="#888"
                            keyboardType="number-pad"
                            maxLength={6}
                            value={otp}
                            onChangeText={setOtp}
                        />
                        <TouchableOpacity style={styles.btn} onPress={handleVerifyOtp}>
                            <Text style={styles.btnText}>Verify</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.linkBtn} onPress={() => setStep(1)}>
                            <Text style={styles.linkText}>Change Email</Text>
                        </TouchableOpacity>
                    </>
                )}

                {step === 3 && (
                    <>
                        <TextInput 
                            style={styles.input}
                            placeholder="Full Name"
                            placeholderTextColor="#888"
                            value={name}
                            onChangeText={setName}
                        />
                        <TextInput 
                            style={styles.input}
                            placeholder="Phone Number"
                            placeholderTextColor="#888"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={phone}
                            onChangeText={setPhone}
                        />
                        <TouchableOpacity style={styles.btn} onPress={handleCompleteProfile}>
                            <Text style={styles.btnText}>Get Started</Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME?.bg || '#0a1628',
        justifyContent: 'center',
        padding: 16,
    },
    card: {
        backgroundColor: '#1E2D40',
        padding: 24,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: '#ccc',
        textAlign: 'center',
        marginBottom: 24,
    },
    input: {
        backgroundColor: '#142845',
        color: '#fff',
        borderRadius: 8,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334455',
    },
    btn: {
        backgroundColor: THEME?.accent || '#01796F',
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 8,
    },
    btnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    linkBtn: {
        marginTop: 16,
        alignItems: 'center',
    },
    linkText: {
        color: THEME?.accent || '#01796F',
        fontSize: 14,
    }
});
