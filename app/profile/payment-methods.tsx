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

type PaymentMethod = {
    id: string;
    type: 'UPI' | 'Card' | 'COD';
    label?: string;
    upiId?: string;
    cardNumber?: string;
    cardHolder?: string;
    expiryDate?: string;
    isDefault?: boolean;
};

export default function PaymentMethodsScreen() {
    const { user } = useAuth();
    const router = useRouter();
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedType, setSelectedType] = useState<'UPI' | 'Card' | 'COD'>('UPI');

    // Form fields
    const [label, setLabel] = useState('');
    const [upiId, setUpiId] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [cardHolder, setCardHolder] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [cvv, setCvv] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchPaymentMethods();
    }, []);

    const fetchPaymentMethods = async () => {
        if (!user || !db) return;

        try {
            const userRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userRef);
            if (userDoc.exists()) {
                const methods = userDoc.data()?.paymentMethods || [];
                // Always ensure COD is available
                if (!methods.find((m: PaymentMethod) => m.type === 'COD')) {
                    methods.push({
                        id: 'cod-default',
                        type: 'COD',
                        label: 'Cash on Delivery',
                    });
                }
                setPaymentMethods(methods);
            }
        } catch (error) {
            console.error('Error fetching payment methods:', error);
        } finally {
            setLoading(false);
        }
    };

    const openAddModal = (type: 'UPI' | 'Card' | 'COD') => {
        setSelectedType(type);
        resetForm();
        setModalVisible(true);
    };

    const resetForm = () => {
        setLabel('');
        setUpiId('');
        setCardNumber('');
        setCardHolder('');
        setExpiryDate('');
        setCvv('');
    };

    const handleSave = async () => {
        if (!user || !db) return;

        let newMethod: PaymentMethod;

        if (selectedType === 'UPI') {
            if (!upiId.trim()) {
                Alert.alert('Error', 'Please enter UPI ID');
                return;
            }
            newMethod = {
                id: Date.now().toString(),
                type: 'UPI',
                label: label.trim() || 'UPI',
                upiId: upiId.trim(),
            };
        } else if (selectedType === 'Card') {
            if (!cardNumber.trim() || !cardHolder.trim() || !expiryDate.trim()) {
                Alert.alert('Error', 'Please fill all card details');
                return;
            }
            newMethod = {
                id: Date.now().toString(),
                type: 'Card',
                label: label.trim() || 'Credit/Debit Card',
                cardNumber: cardNumber.trim().slice(-4), // Store only last 4 digits
                cardHolder: cardHolder.trim(),
                expiryDate: expiryDate.trim(),
            };
        } else {
            // COD is always available, no need to add
            setModalVisible(false);
            return;
        }

        try {
            setSaving(true);
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                paymentMethods: arrayUnion(newMethod)
            });

            await fetchPaymentMethods();
            setModalVisible(false);
            resetForm();
        } catch (error) {
            console.error('Error saving payment method:', error);
            Alert.alert('Error', 'Failed to save payment method');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (method: PaymentMethod) => {
        if (method.type === 'COD') {
            Alert.alert('Info', 'Cash on Delivery cannot be removed');
            return;
        }

        Alert.alert(
            'Delete Payment Method',
            'Are you sure you want to delete this payment method?',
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
                                paymentMethods: arrayRemove(method)
                            });
                            await fetchPaymentMethods();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete payment method');
                        }
                    }
                }
            ]
        );
    };

    const renderPaymentCard = (method: PaymentMethod) => {
        let icon = 'card-outline';
        let color = '#1976D2';
        let details = '';

        if (method.type === 'UPI') {
            icon = 'phone-portrait-outline';
            color = '#2E7D32';
            details = method.upiId || '';
        } else if (method.type === 'Card') {
            icon = 'card-outline';
            color = '#FF8C42';
            details = `**** **** **** ${method.cardNumber}`;
        } else if (method.type === 'COD') {
            icon = 'cash-outline';
            color = '#9C27B0';
            details = 'Pay when you receive';
        }

        return (
            <View key={method.id} style={styles.paymentCard}>
                <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
                    <Ionicons name={icon as any} size={24} color={color} />
                </View>
                <View style={styles.paymentInfo}>
                    <Text style={styles.paymentLabel}>{method.label || method.type}</Text>
                    <Text style={styles.paymentDetails}>{details}</Text>
                </View>
                {method.type !== 'COD' && (
                    <TouchableOpacity onPress={() => handleDelete(method)} style={styles.deleteButton}>
                        <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Payment Methods</Text>
                <View style={{ width: 24 }} />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2E7D32" />
                </View>
            ) : (
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.sectionTitle}>Saved Payment Methods</Text>
                    {paymentMethods.map(renderPaymentCard)}

                    <Text style={styles.sectionTitle}>Add New Payment Method</Text>

                    <TouchableOpacity style={styles.addMethodButton} onPress={() => openAddModal('UPI')}>
                        <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                            <Ionicons name="phone-portrait-outline" size={24} color="#2E7D32" />
                        </View>
                        <View style={styles.addMethodInfo}>
                            <Text style={styles.addMethodTitle}>UPI</Text>
                            <Text style={styles.addMethodSubtitle}>Google Pay, PhonePe, Paytm</Text>
                        </View>
                        <Ionicons name="add-circle-outline" size={24} color="#2E7D32" />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.addMethodButton} onPress={() => openAddModal('Card')}>
                        <View style={[styles.iconContainer, { backgroundColor: '#FFF3E0' }]}>
                            <Ionicons name="card-outline" size={24} color="#FF8C42" />
                        </View>
                        <View style={styles.addMethodInfo}>
                            <Text style={styles.addMethodTitle}>Credit/Debit Card</Text>
                            <Text style={styles.addMethodSubtitle}>Visa, Mastercard, RuPay</Text>
                        </View>
                        <Ionicons name="add-circle-outline" size={24} color="#FF8C42" />
                    </TouchableOpacity>
                </ScrollView>
            )}

            {/* Add Payment Method Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Add {selectedType === 'UPI' ? 'UPI' : 'Card'}
                            </Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {selectedType === 'UPI' && (
                                <>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Label (Optional)</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="e.g., My UPI"
                                            value={label}
                                            onChangeText={setLabel}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>UPI ID</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="yourname@upi"
                                            value={upiId}
                                            onChangeText={setUpiId}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                        />
                                    </View>
                                </>
                            )}

                            {selectedType === 'Card' && (
                                <>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Label (Optional)</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="e.g., My Card"
                                            value={label}
                                            onChangeText={setLabel}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Card Number</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="1234 5678 9012 3456"
                                            value={cardNumber}
                                            onChangeText={setCardNumber}
                                            keyboardType="number-pad"
                                            maxLength={19}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Cardholder Name</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Name on card"
                                            value={cardHolder}
                                            onChangeText={setCardHolder}
                                            autoCapitalize="words"
                                        />
                                    </View>

                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                            <Text style={styles.label}>Expiry Date</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="MM/YY"
                                                value={expiryDate}
                                                onChangeText={setExpiryDate}
                                                maxLength={5}
                                            />
                                        </View>

                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                            <Text style={styles.label}>CVV</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="123"
                                                value={cvv}
                                                onChangeText={setCvv}
                                                keyboardType="number-pad"
                                                maxLength={3}
                                                secureTextEntry
                                            />
                                        </View>
                                    </View>
                                </>
                            )}

                            <TouchableOpacity
                                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                                onPress={handleSave}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Add Payment Method</Text>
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#666',
        marginBottom: 12,
        marginTop: 8,
    },
    paymentCard: {
        flexDirection: 'row',
        alignItems: 'center',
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
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    paymentInfo: {
        flex: 1,
    },
    paymentLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    paymentDetails: {
        fontSize: 14,
        color: '#666',
    },
    deleteButton: {
        padding: 8,
    },
    addMethodButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderStyle: 'dashed',
    },
    addMethodInfo: {
        flex: 1,
    },
    addMethodTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    addMethodSubtitle: {
        fontSize: 12,
        color: '#999',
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
    row: {
        flexDirection: 'row',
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
