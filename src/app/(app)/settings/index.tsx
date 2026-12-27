import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import Navigation from '@/components/ui/navigation';
import { useTheme } from '@/hooks/use-theme';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { LogOut, Smile, UsersRound } from 'lucide-react-native';
import { useRequiredAuth } from '@/context/auth-context';
import { router } from 'expo-router';
import { logoutUser } from '@/lib/user';
import appLog from '@/lib/logger';
import { useState } from 'react';


export default function Settings() {
    const { user, clearUser } = useRequiredAuth();
    const theme = useTheme();    
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);

        try {
            const response = await logoutUser();

            clearUser();
            router.replace('/');

            if (response.err) {
                appLog('auth', 'Server logout failed', {
                    error: response.err.message,
                });
            }
        } catch (error) {
            appLog('auth', 'Failed to clear local logout credentials', {
                error: String(error),
            });
            Alert.alert(
                'Logout failed',
                'Unable to clear your local session. Please try again.'
            );
            setIsLoggingOut(false);
        }
    };

    const styles = StyleSheet.create({
        page: {
            width: "100%",
            height: "100%"
        },
        pageTitle: {
            width: "100%",
            
            display: "flex",
            textAlign: "center",
            justifyContent: "center",
            alignItems: "center",
            marginTop: 80
        },
        pageTitleText: {
            fontSize: 20,
            fontWeight: 500,
            padding: 10
        },
        settingContainer: {
            width: "100%",
            display: "flex",
            paddingHorizontal: 15
        },
        setting: {
            paddingVertical: 15,
            display: "flex",
            flexDirection: "row",
            alignItems: "center"
        },
        settingText: {
            marginLeft: 10
        }
    });

    return (
        <ThemedView style={styles.page}>
            <ThemedView style={styles.pageTitle}>
                <ThemedText style={styles.pageTitleText}>Settings</ThemedText>
            </ThemedView>
            
            <ThemedView style={{paddingHorizontal: 15, marginTop: 15}}>
                <ThemedText style={{color: theme.textSecondary, fontSize: 14, fontWeight: 500}}>General</ThemedText>
            </ThemedView>

            <ThemedView style={styles.settingContainer}>
                <Pressable onPress={() => {router.push("/settings/myaccount")}} style={styles.setting}>
                    <Smile color={theme.text} size={24}></Smile>
                    <ThemedText style={styles.settingText}>My Account</ThemedText>
                </Pressable>
                {user.access === 0 && (
                    <Pressable onPress={() => {router.push("/settings/manageusers")}} style={styles.setting}>
                        <UsersRound color={theme.text} size={24}></UsersRound>
                        <ThemedText style={styles.settingText}>Manage Users</ThemedText>
                    </Pressable>
                )}
                
            </ThemedView>

            <ThemedView style={{paddingHorizontal: 15, marginTop: 15}}>
                <ThemedText style={{color: theme.textSecondary, fontSize: 14, fontWeight: 500}}>Actions</ThemedText>
            </ThemedView>

            <ThemedView style={styles.settingContainer}>
                <Pressable
                    onPress={handleLogout}
                    disabled={isLoggingOut}
                    style={styles.setting}
                >
                    <LogOut color={theme.fail} size={24}></LogOut>
                    <ThemedText style={[styles.settingText, {color: theme.fail}]}>
                        {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </ThemedText>
                </Pressable>
                
            </ThemedView>

            <Navigation selected="settings"></Navigation>
        </ThemedView>
        
    );
}