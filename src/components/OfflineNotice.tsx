import NetInfo from '@react-native-community/netinfo';
import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function OfflineNotice() {
    const insets = useSafeAreaInsets();
    const [isOffline, setIsOffline] = useState(false);
    const [height] = useState(new Animated.Value(0));

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener((state) => {
            const offline = !(state.isConnected && state.isInternetReachable);
            setIsOffline(offline);

            Animated.timing(height, {
                toValue: offline ? 30 + insets.top : 0,
                duration: 300,
                useNativeDriver: false,
            }).start();
        });

        return () => unsubscribe();
    }, [insets.top]);

    if (!isOffline) return null;

    return (
        <Animated.View style={[styles.container, { height, paddingTop: insets.top }]}>
            <Text style={styles.text}>No Internet Connection</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#b52424',
        width: '100%',
        position: 'absolute',
        top: 0,
        zIndex: 9999,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
        paddingBottom: 5,
    },
});
