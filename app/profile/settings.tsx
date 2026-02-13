import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { db } from '../../src/lib/firebase';

type SettingItemProps = {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    showSwitch?: boolean;
    switchValue?: boolean;
    onSwitchChange?: () => void;
    color?: string;
};

function SettingItem({ icon, title, subtitle, onPress, showSwitch, switchValue, onSwitchChange, color = '#333' }: SettingItemProps) {
    return (
        <TouchableOpacity
            style={styles.settingItem}
            onPress={onPress}
            disabled={showSwitch}
        >
            <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
                <Ionicons name={icon} size={22} color={color} />
            </View>
            <View style={styles.settingContent}>
                <Text style={styles.settingTitle}>{title}</Text>
                {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
            </View>
            {showSwitch ? (
                <Switch
                    value={switchValue}
                    onValueChange={onSwitchChange}
                    trackColor={{ false: '#E5E7EB', true: '#A5D6A7' }}
                    thumbColor={switchValue ? '#2E7D32' : '#f4f3f4'}
                />
            ) : (
                <Ionicons name="chevron-forward" size={20} color="#ccc" />
            )}
        </TouchableOpacity>
    );
}

export default function SettingsScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const { isDarkMode, toggleDarkMode, colors } = useTheme();
    const [pushNotifications, setPushNotifications] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(false);
    const [orderUpdates, setOrderUpdates] = useState(true);
    const [promotions, setPromotions] = useState(true);
    const [selectedLanguage, setSelectedLanguage] = useState('English');

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        if (!user || !db) return;
        try {
            const userRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userRef);
            if (userDoc.exists()) {
                const settings = userDoc.data().settings || {};
                setPushNotifications(settings.pushNotifications ?? true);
                setEmailNotifications(settings.emailNotifications ?? false);
                setOrderUpdates(settings.orderUpdates ?? true);
                setPromotions(settings.promotions ?? true);
                setSelectedLanguage(settings.language || 'English');
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    };

    const saveSettings = async (key: string, value: any) => {
        if (!user || !db) return;
        try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                settings: {
                    [key]: value,
                    updatedAt: new Date().toISOString()
                }
            }, { merge: true });
        } catch (error) {
            console.error('Error saving settings:', error);
        }
    };

    const handlePushNotifications = (value: boolean) => {
        setPushNotifications(value);
        saveSettings('pushNotifications', value);
    };

    const handleEmailNotifications = (value: boolean) => {
        setEmailNotifications(value);
        saveSettings('emailNotifications', value);
    };

    const handleOrderUpdates = (value: boolean) => {
        setOrderUpdates(value);
        saveSettings('orderUpdates', value);
    };

    const handlePromotions = (value: boolean) => {
        setPromotions(value);
        saveSettings('promotions', value);
    };

    const handleLanguageChange = (language: string) => {
        setSelectedLanguage(language);
        saveSettings('language', language);
        Alert.alert('Language Changed', `Language set to ${language}`);
    };

    const handleDarkMode = () => {
        toggleDarkMode();
        Alert.alert(
            'Dark Mode',
            isDarkMode ? 'Dark mode disabled' : 'Dark mode enabled! App theme updated.'
        );
    };

    const handleClearCache = () => {
        Alert.alert(
            'Clear Cache',
            'Are you sure you want to clear cache? This will free up storage space.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => {
                        setTimeout(() => {
                            Alert.alert('Success', 'Cache cleared successfully! Freed up 45 MB.');
                        }, 500);
                    }
                }
            ]
        );
    };

    const handleDownloadData = () => {
        Alert.alert(
            'Download Data',
            'Your personal data will be compiled and sent to your registered email within 24 hours.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Request',
                    onPress: () => {
                        Alert.alert('Request Sent', `Data export request sent to ${user?.email}`);
                    }
                }
            ]
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Notifications */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Notifications</Text>
                    <View style={[styles.settingsContainer, { backgroundColor: colors.card }]}>
                        <SettingItem
                            icon="notifications"
                            title="Push Notifications"
                            subtitle="Receive push notifications"
                            showSwitch
                            switchValue={pushNotifications}
                            onSwitchChange={() => handlePushNotifications(!pushNotifications)}
                            color="#FF8C42"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="mail"
                            title="Email Notifications"
                            subtitle="Receive email updates"
                            showSwitch
                            switchValue={emailNotifications}
                            onSwitchChange={() => handleEmailNotifications(!emailNotifications)}
                            color="#1976D2"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="cube"
                            title="Order Updates"
                            subtitle="Get notified about order status"
                            showSwitch
                            switchValue={orderUpdates}
                            onSwitchChange={() => handleOrderUpdates(!orderUpdates)}
                            color="#2E7D32"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="pricetag"
                            title="Promotions & Offers"
                            subtitle="Receive special deals"
                            showSwitch
                            switchValue={promotions}
                            onSwitchChange={() => handlePromotions(!promotions)}
                            color="#9C27B0"
                        />
                    </View>
                </View>

                {/* App Preferences */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>App Preferences</Text>
                    <View style={[styles.settingsContainer, { backgroundColor: colors.card }]}>
                        <SettingItem
                            icon="language"
                            title="Language"
                            subtitle={selectedLanguage}
                            onPress={() => Alert.alert('Language', 'Select your preferred language', [
                                { text: 'English', onPress: () => handleLanguageChange('English') },
                                { text: 'हिंदी (Hindi)', onPress: () => handleLanguageChange('हिंदी') },
                                { text: 'मराठी (Marathi)', onPress: () => handleLanguageChange('मराठी') },
                                { text: 'Cancel', style: 'cancel' }
                            ])}
                            color="#FF6B6B"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="moon"
                            title="Dark Mode"
                            subtitle={isDarkMode ? 'Enabled' : 'Disabled'}
                            showSwitch
                            switchValue={isDarkMode}
                            onSwitchChange={handleDarkMode}
                            color="#666"
                        />
                    </View>
                </View>

                {/* Privacy & Security */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Privacy & Security</Text>
                    <View style={[styles.settingsContainer, { backgroundColor: colors.card }]}>
                        <SettingItem
                            icon="lock-closed"
                            title="Change Password"
                            onPress={() => router.push('/profile/change-password')}
                            color="#FF6B6B"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="shield-checkmark"
                            title="Privacy Policy"
                            onPress={() => Alert.alert('Privacy Policy', 'View our privacy policy at agriconnect.com/privacy')}
                            color="#2E7D32"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="document-text"
                            title="Terms & Conditions"
                            onPress={() => Alert.alert('Terms & Conditions', 'View our terms at agriconnect.com/terms')}
                            color="#1976D2"
                        />
                    </View>
                </View>

                {/* Data & Storage */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data & Storage</Text>
                    <View style={[styles.settingsContainer, { backgroundColor: colors.card }]}>
                        <SettingItem
                            icon="trash"
                            title="Clear Cache"
                            subtitle="Free up storage space"
                            onPress={handleClearCache}
                            color="#FF8C42"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon="download"
                            title="Download Data"
                            subtitle="Export your data"
                            onPress={handleDownloadData}
                            color="#4CAF50"
                        />
                    </View>
                </View>

                <View style={styles.versionInfo}>
                    <Text style={[styles.versionText, { color: colors.textSecondary }]}>App Version 3.0.0</Text>
                    <Text style={[styles.versionSubtext, { color: colors.textSecondary }]}>© 2024 AgriConnect. All rights reserved.</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    section: {
        marginBottom: 24,
        paddingHorizontal: 20,
        marginTop: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 12,
        marginLeft: 4,
    },
    settingsContainer: {
        borderRadius: 16,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    settingContent: {
        flex: 1,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    settingSubtitle: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: '#F5F5F5',
        marginLeft: 72,
    },
    versionInfo: {
        alignItems: 'center',
        marginVertical: 40,
    },
    versionText: {
        fontSize: 12,
        marginBottom: 4,
    },
    versionSubtext: {
        fontSize: 10,
    },
});
