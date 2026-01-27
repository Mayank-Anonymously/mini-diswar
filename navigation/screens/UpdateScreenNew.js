import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import LottieView from 'lottie-react-native';
import { APP_VERSION } from '../../utils/apiClient';

const UpdateScreen = ({ route }) => {
    const params = route.params || {};
    const { message, changelog, otaUrl, minRequiredVersion } = params;

    const handleUpdate = () => {
        if (otaUrl) {
            Linking.openURL(otaUrl).catch(err => console.error("Couldn't load page", err));
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>


                <Text style={styles.title}>Update Required</Text>
                <Text style={styles.versionInfo}>
                    Current: {APP_VERSION} • Required: {minRequiredVersion || 'Newer'}
                </Text>

                <View style={styles.card}>
                    <Text style={styles.message}>{message || 'A new version of the app is available. Please update to continue using the app.'}</Text>

                    {changelog && (
                        <View style={styles.changelogBox}>
                            <Text style={styles.changelogTitle}>What's New:</Text>
                            <Text style={styles.changelogText}>{changelog}</Text>
                        </View>
                    )}
                </View>

                <TouchableOpacity style={styles.button} onPress={handleUpdate}>
                    <Text style={styles.buttonText}>Update Now</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#01796F',
        padding: 20,
        justifyContent: 'center',
    },
    content: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    animation: {
        width: 200,
        height: 200,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        marginTop: 20,
        marginBottom: 5,
    },
    versionInfo: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        marginBottom: 30,
    },
    card: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        width: '100%',
        marginBottom: 30,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    message: {
        fontSize: 16,
        color: '#333',
        textAlign: 'center',
        marginBottom: 15,
        lineHeight: 22,
    },
    changelogBox: {
        backgroundColor: '#f5f5f5',
        padding: 10,
        borderRadius: 8,
        marginTop: 10,
    },
    changelogTitle: {
        fontWeight: 'bold',
        marginBottom: 5,
        color: '#444',
    },
    changelogText: {
        color: '#666',
        fontSize: 14,
        lineHeight: 20,
    },
    button: {
        backgroundColor: 'white',
        paddingVertical: 15,
        paddingHorizontal: 40,
        borderRadius: 30,
        elevation: 3,
    },
    buttonText: {
        color: '#01796F',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default UpdateScreen;
