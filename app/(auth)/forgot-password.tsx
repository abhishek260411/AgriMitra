import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import React, { useState } from 'react';
import { Alert, Dimensions, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../../src/lib/firebase';

// Get screen dimensions for responsive design
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isMediumScreen = screenWidth >= 375 && screenWidth < 414;

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const handleResetPassword = async () => {
        if (!email) {
            Alert.alert('Error', 'Please enter your email address');
            return;
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            Alert.alert('Error', 'Please enter a valid email address');
            return;
        }

        // Check if auth is initialized
        if (!auth) {
            console.error('❌ Firebase auth is not initialized');
            Alert.alert(
                'Development Mode',
                'Firebase is not configured.\n\nFor the admin account, use:\nEmail: abhispinjari0304@gmail.com\nPassword: admin123',
                [{ text: 'OK', onPress: () => router.back() }]
            );
            return;
        }

        setLoading(true);
        try {
            console.log('🔄 Attempting to send password reset email to:', email);
            await sendPasswordResetEmail(auth, email);
            console.log('✅ Password reset email sent successfully');
            setEmailSent(true);
            Alert.alert(
                'Success',
                'Password reset email sent! Please check your inbox and spam folder.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error: any) {
            console.error('❌ Password reset error:', error);
            let errorMessage = 'Failed to send reset email. Please try again.';

            if (error.code === 'auth/user-not-found') {
                errorMessage = 'No account found with this email address.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address.';
            } else if (error.message) {
                errorMessage = error.message;
            }

            Alert.alert('Error', errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ImageBackground
            source={{ uri: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80' }}
            style={styles.container}
            resizeMode="cover"
        >
            <View style={styles.overlay}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
                    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                            <Text style={styles.backButtonText}>Back</Text>
                        </TouchableOpacity>

                        <View style={styles.header}>
                            <View style={styles.iconContainer}>
                                <Ionicons name="lock-closed" size={isSmallScreen ? 50 : 60} color="#4CAF50" />
                            </View>
                            <Text style={styles.title}>Forgot Password?</Text>
                            <Text style={styles.subtitle}>No worries! Enter your email and we'll send you reset instructions.</Text>
                        </View>

                        <View style={styles.form}>
                            <View style={styles.inputContainer}>
                                <Ionicons name="mail-outline" size={isSmallScreen ? 18 : 20} color="#4CAF50" style={styles.icon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your email"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    placeholderTextColor="#999"
                                    editable={!emailSent}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.resetButton, (loading || emailSent) && styles.resetButtonDisabled]}
                                onPress={handleResetPassword}
                                disabled={loading || emailSent}
                            >
                                <LinearGradient colors={['#4CAF50', '#2E7D32']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resetGradient}>
                                    <Ionicons name={emailSent ? "checkmark-circle" : "mail"} size={20} color="#FFFFFF" style={styles.buttonIcon} />
                                    <Text style={styles.resetButtonText}>{loading ? 'Sending...' : emailSent ? 'Email Sent!' : 'Send Reset Link'}</Text>
                                </LinearGradient>
                            </TouchableOpacity>

                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>OR</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <TouchableOpacity style={styles.loginButton} onPress={() => router.back()}>
                                <Text style={styles.loginButtonText}>Remember your password? Sign In</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </View>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.45)' },
    keyboardView: { flex: 1 },
    scrollContent: { flexGrow: 1, justifyContent: 'center', minHeight: screenHeight, paddingHorizontal: isSmallScreen ? 20 : 24 },
    backButton: { flexDirection: 'row', alignItems: 'center', position: 'absolute', top: isSmallScreen ? 40 : 50, left: isSmallScreen ? 20 : 24, zIndex: 10 },
    backButtonText: { color: '#FFFFFF', fontSize: isSmallScreen ? 16 : 18, fontWeight: '600', marginLeft: 8, textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
    header: { alignItems: 'center', paddingTop: isSmallScreen ? 100 : 120, paddingBottom: isSmallScreen ? 30 : 40 },
    iconContainer: { width: isSmallScreen ? 90 : 110, height: isSmallScreen ? 90 : 110, borderRadius: isSmallScreen ? 45 : 55, backgroundColor: 'rgba(255, 255, 255, 0.95)', justifyContent: 'center', alignItems: 'center', marginBottom: isSmallScreen ? 20 : 24, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
    title: { fontSize: isSmallScreen ? 28 : isMediumScreen ? 32 : 36, fontWeight: '900', color: '#FFFFFF', textAlign: 'center', marginBottom: isSmallScreen ? 12 : 16, textShadowColor: 'rgba(0, 0, 0, 0.9)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8 },
    subtitle: { color: '#FFFFFF', textAlign: 'center', fontSize: isSmallScreen ? 14 : 16, lineHeight: isSmallScreen ? 20 : 24, paddingHorizontal: isSmallScreen ? 20 : 30, textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4, fontWeight: '500' },
    form: { paddingVertical: isSmallScreen ? 20 : 30 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.97)', borderRadius: isSmallScreen ? 10 : 14, marginBottom: isSmallScreen ? 20 : 24, paddingHorizontal: isSmallScreen ? 14 : 18, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 8, borderWidth: 2, borderColor: 'rgba(76, 175, 80, 0.2)' },
    icon: { marginRight: isSmallScreen ? 12 : 16 },
    input: { flex: 1, paddingVertical: isSmallScreen ? 14 : 16, fontSize: isSmallScreen ? 15 : 16, color: '#333' },
    resetButton: { borderRadius: isSmallScreen ? 10 : 14, overflow: 'hidden', marginBottom: isSmallScreen ? 16 : 20, elevation: 6, shadowColor: '#2E7D32', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8 },
    resetButtonDisabled: { opacity: 0.6 },
    resetGradient: { paddingVertical: isSmallScreen ? 14 : 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
    buttonIcon: { marginRight: 8 },
    resetButtonText: { color: '#FFFFFF', fontSize: isSmallScreen ? 16 : 18, fontWeight: '700', textShadowColor: 'rgba(0, 0, 0, 0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
    divider: { flexDirection: 'row', alignItems: 'center', marginVertical: isSmallScreen ? 16 : 20 },
    dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.4)' },
    dividerText: { color: '#FFFFFF', fontSize: isSmallScreen ? 13 : 14, fontWeight: '600', marginHorizontal: 12, textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
    loginButton: { alignItems: 'center', paddingVertical: isSmallScreen ? 14 : 16, backgroundColor: 'rgba(129, 199, 132, 0.3)', borderRadius: isSmallScreen ? 10 : 14, borderWidth: 2, borderColor: 'rgba(129, 199, 132, 0.6)' },
    loginButtonText: { color: '#FFFFFF', fontSize: isSmallScreen ? 14 : 15, fontWeight: '600', textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
});
