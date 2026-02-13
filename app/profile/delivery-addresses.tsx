import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { arrayRemove, arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { db } from '../../src/lib/firebase';

type Address = {
    id: string;
    label: string;
    fullAddress: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
};

export default function DeliveryAddressesScreen() {
    const { user } = useAuth();
    const router = useRouter();
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingAddress, setEditingAddress] = useState<Address | null>(null);

    // Form fields
    const [label, setLabel] = useState('');
    const [fullAddress, setFullAddress] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [pinCode, setPinCode] = useState('');
    const [phone, setPhone] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchAddresses();
    }, []);

    const fetchAddresses = async () => {
        if (!user || !db) return;

        try {
            const userRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userRef);
            if (userDoc.exists()) {
                setAddresses(userDoc.data()?.addresses || []);
            }
        } catch (error) {
            console.error('Error fetching addresses:', error);
        } finally {
            setLoading(false);
        }
    };

    const openAddModal = () => {
        setEditingAddress(null);
        resetForm();
        setModalVisible(true);
    };

    const openEditModal = (address: Address) => {
        setEditingAddress(address);
        setLabel(address.label);
        setFullAddress(address.fullAddress);
        setCity(address.city);
        setState(address.state);
        setPinCode(address.pinCode);
        setPhone(address.phone);
        setModalVisible(true);
    };

    const resetForm = () => {
        setLabel('');
        setFullAddress('');
        setCity('');
        setState('');
        setPinCode('');
        setPhone('');
    };

    const handleSave = async () => {
        if (!label.trim() || !fullAddress.trim() || !city.trim() || !state.trim() || !pinCode.trim() || !phone.trim()) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        if (!user || !db) return;

        const newAddress: Address = {
            id: editingAddress?.id || Date.now().toString(),
            label: label.trim(),
            fullAddress: fullAddress.trim(),
            city: city.trim(),
            state: state.trim(),
            pinCode: pinCode.trim(),
            phone: phone.trim(),
        };

        try {
            setSaving(true);
            const userRef = doc(db, 'users', user.uid);

            if (editingAddress) {
                // Remove old and add updated
                await updateDoc(userRef, {
                    addresses: arrayRemove(editingAddress)
                });
                await updateDoc(userRef, {
                    addresses: arrayUnion(newAddress)
                });
            } else {
                // Add new
                await updateDoc(userRef, {
                    addresses: arrayUnion(newAddress)
                });
            }

            await fetchAddresses();
            setModalVisible(false);
            resetForm();
        } catch (error) {
            console.error('Error saving address:', error);
            Alert.alert('Error', 'Failed to save address');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (address: Address) => {
        Alert.alert(
            'Delete Address',
            'Are you sure you want to delete this address?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        if (!user || !db) return;
                        try {
                            const userRef = doc(db, 'users', user.uid);
                            await updateDoc(userRef, {
                                addresses: arrayRemove(address)
                            });
                            await fetchAddresses();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete address');
                        }
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Delivery Addresses</Text>
                <View style={{ width: 24 }} />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2E7D32" />
                </View>
            ) : (
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {addresses.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="location-outline" size={64} color="#ccc" />
                            <Text style={styles.emptyText}>No addresses saved</Text>
                            <Text style={styles.emptySubtext}>Add your first delivery address</Text>
                        </View>
                    ) : (
                        addresses.map((address) => (
                            <View key={address.id} style={styles.addressCard}>
                                <View style={styles.addressHeader}>
                                    <View style={styles.labelContainer}>
                                        <Ionicons name="location" size={18} color="#2E7D32" />
                                        <Text style={styles.addressLabel}>{address.label}</Text>
                                    </View>
                                    <View style={styles.addressActions}>
                                        <TouchableOpacity onPress={() => openEditModal(address)} style={styles.actionButton}>
                                            <Ionicons name="pencil" size={18} color="#2E7D32" />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => handleDelete(address)} style={styles.actionButton}>
                                            <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <Text style={styles.addressText}>{address.fullAddress}</Text>
                                <Text style={styles.addressText}>{address.city}, {address.state} - {address.pinCode}</Text>
                                <Text style={styles.addressPhone}>Phone: {address.phone}</Text>
                            </View>
                        ))
                    )}
                </ScrollView>
            )}

            <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
                <Ionicons name="add" size={24} color="#fff" />
                <Text style={styles.addButtonText}>Add New Address</Text>
            </TouchableOpacity>

            {/* Add/Edit Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{editingAddress ? 'Edit Address' : 'Add New Address'}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Label (Home, Office, etc.)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g., Home"
                                    value={label}
                                    onChangeText={setLabel}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Full Address</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="House No., Street, Area"
                                    value={fullAddress}
                                    onChangeText={setFullAddress}
                                    multiline
                                    numberOfLines={3}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>City</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="City"
                                    value={city}
                                    onChangeText={setCity}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>State</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="State"
                                    value={state}
                                    onChangeText={setState}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>PIN Code</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="PIN Code"
                                    value={pinCode}
                                    onChangeText={setPinCode}
                                    keyboardType="number-pad"
                                    maxLength={6}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Phone Number</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="+91 XXXXX XXXXX"
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                    maxLength={15}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                                onPress={handleSave}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save Address</Text>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        padding: 20,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 8,
    },
    addressCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    addressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    labelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    addressLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    addressActions: {
        flexDirection: 'row',
        gap: 12,
    },
    actionButton: {
        padding: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 4,
    },
    addressPhone: {
        fontSize: 14,
        color: '#2E7D32',
        fontWeight: '600',
        marginTop: 4,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#2E7D32',
        margin: 20,
        padding: 16,
        borderRadius: 12,
        gap: 8,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F8F9FA',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: '#333',
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    saveButton: {
        backgroundColor: '#2E7D32',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 20,
    },
    saveButtonDisabled: {
        opacity: 0.6,
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
    },
});
