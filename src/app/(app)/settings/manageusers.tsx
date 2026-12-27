import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Button, Input } from "@/components/ui/elements";
import Loader from "@/components/ui/loader";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useRequiredAuth } from "@/context/auth-context";
import { useTheme } from "@/hooks/use-theme";
import { ManagedUser, usersApi } from "@/lib/api";
import appLog from "@/lib/logger";
import { ChevronLeft, Plus, Trash2 } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet } from "react-native";
import { router } from 'expo-router';

export default function ManageUsers() {
    const { user } = useRequiredAuth();
    const theme = useTheme();
    const [users, setUsers] = useState<ManagedUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [emailValid, setEmailValid] = useState(false);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const loadUsers = useCallback(async () => {
        const response = await usersApi.list();
        if (response.err || !response.data) {
            appLog("auth", "Failed to load users", {
                error: response.err?.message,
            });
            Alert.alert(
                "Unable to load users",
                response.err?.message ?? "Please try again."
            );
            return;
        }

        setUsers(response.data.users);
    }, []);

    useEffect(() => {
        if (user.access !== 0) {
            router.replace("/settings");
            return;
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadUsers().finally(() => setIsLoading(false));
    }, [loadUsers, user.access]);

    const addUser = async () => {
        if (!displayName.trim() || !email.trim()) {
            Alert.alert("Missing details", "Enter a display name and email.");
            return;
        }

        if (!emailValid) {
            Alert.alert("Invalid email", "Enter a valid email address.");
            return;
        }

        setIsAdding(true);
        const response = await usersApi.register({
            displayName: displayName.trim(),
            email: email.trim(),
        });

        if (response.err) {
            appLog("auth", "Failed to add user", {
                error: response.err.message,
            });
            Alert.alert("Unable to add user", response.err.message);
            setIsAdding(false);
            return;
        }

        setDisplayName("");
        setEmail("");
        setEmailValid(false);
        setIsAddingUser(false);
        await loadUsers();
        setIsAdding(false);
    };

    const deleteUser = (managedUser: ManagedUser) => {
        if (managedUser.id === user.id) {
            return;
        }

        Alert.alert(
            "Delete user",
            `Delete ${managedUser.displayName || managedUser.email}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        setDeletingId(managedUser.id);
                        const response = await usersApi.delete(managedUser.id);
                        if (response.err) {
                            appLog("auth", "Failed to delete user", {
                                error: response.err.message,
                            });
                            Alert.alert("Unable to delete user", response.err.message);
                        } else {
                            setUsers((current) =>
                                current.filter((item) => item.id !== managedUser.id)
                            );
                        }
                        setDeletingId(null);
                    },
                },
            ]
        );
    };

    const openAddUser = () => {
        setIsAddingUser(true);
    };

    const cancelAddUser = () => {
        setDisplayName("");
        setEmail("");
        setEmailValid(false);
        setIsAddingUser(false);
    };

    const styles = StyleSheet.create({
        page: {
            width: '100%',
            height: '100%',
        },

        pageTitle: {
            width: '100%',
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 80,
        },

        pageTitleText: {
            fontSize: 20,
            fontWeight: 500,
            padding: 10,
        },

        settingContainer: {
            width: '100%',
            display: 'flex',
            paddingHorizontal: 15,
        },

        content: {
            width: "100%",
            maxWidth: 800,
            paddingHorizontal: 15,
            paddingBottom: 40,
            alignSelf: "center",
        },

        sectionTitle: {
            marginTop: 24,
            marginBottom: 10,
            color: theme.textSecondary,
            fontSize: 14,
            fontWeight: 500,
        },

        sectionHeader: {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 24,
            marginBottom: 10,
        },

        sectionHeaderTitle: {
            color: theme.textSecondary,
            fontSize: 14,
            fontWeight: 500,
        },

        addUserButton: {
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: theme.backgroundTertiary,
        },

        addUserButtonText: {
            color: theme.text,
            fontSize: 13,
            fontWeight: 500,
            marginLeft: 6,
        },

        addContainer: {
            width: "100%",
            maxWidth: 420,
            alignSelf: "center",
            padding: 20,
            borderRadius: 14,
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.backgroundTertiary,
            gap: 14,
            marginBottom: 14,
            boxShadow: theme.boxShadow,
        },

        cardTitle: {
            fontSize: 18,
            fontWeight: 600,
        },

        cardDescription: {
            color: theme.textSecondary,
            fontSize: 13,
            lineHeight: 18,
            marginTop: 5,
        },

        field: {
            gap: 6,
        },

        fieldLabel: {
            fontSize: 12,
            fontWeight: 500,
        },

        fieldError: {
            color: theme.fail,
            fontSize: 11,
        },

        cardActions: {
            flexDirection: "row",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 2,
        },

        cancelButton: {
            height: 36,
            paddingHorizontal: 14,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.backgroundTertiary,
            justifyContent: "center",
            alignItems: "center",
        },

        cancelButtonText: {
            fontSize: 13,
            fontWeight: 500,
        },

        addButton: {
            marginTop: 2,
            flexDirection: "row",
            paddingHorizontal: 12
        },

        userRow: {
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 15,
            borderBottomWidth: 1,
            backgroundColor: theme.background,
            borderBottomColor: theme.backgroundTertiary,
        },

        lastUserRow: {
            borderBottomWidth: 0,
        },

        usersContainer: {
            borderRadius: 14,
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.backgroundTertiary,
            paddingHorizontal: 15,
            overflow: "hidden",
        },

        userDetails: {
            flex: 1,
            marginRight: 10,
        },

        userName: {
            fontWeight: 600,
            fontSize: 14
        },

        userEmail: {
            color: theme.textSecondary,
            fontSize: 11,
        },

        status: {
            color: theme.textSecondary,
            fontSize: 9,
        },

        deleteButton: {
            width: 40,
            height: 40,
            borderRadius: 20,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: theme.backgroundTertiary,
        },

        backButton: {
            position: 'absolute',
            left: 30,
            borderStyle: 'solid',
            borderRadius: 20,
            width: 60,
            height: 40,
            borderColor: theme.backgroundTertiary,
            boxShadow: theme.boxShadow,
            borderWidth: 1,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: -10,
        },
    });

    if (isLoading) {
        return <Loader />;
    }

    return (
        <ThemedView style={styles.page}>
            
            <ThemedView style={styles.pageTitle}>
                <Pressable
                    onPress={() =>
                        router.push('/settings')
                    }
                    style={styles.backButton}
                >
                    <ChevronLeft
                        size={28}
                        color={theme.textSecondary}
                    />
                </Pressable>

                <ThemedText
                    style={styles.pageTitleText}>
                    Manage Users
                </ThemedText>
                
            </ThemedView>

            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                

                {isAddingUser && (
                    <ThemedView style={styles.addContainer}>
                        <ThemedView>
                            <ThemedText style={styles.cardTitle}>
                                Add a new user
                            </ThemedText>
                            <ThemedText style={styles.cardDescription}>
                                Create an account for someone to join Aurbit.
                                They will set their password on their first login.
                            </ThemedText>
                        </ThemedView>

                        <ThemedView style={styles.field}>
                            <ThemedText style={styles.fieldLabel}>
                                Display name
                            </ThemedText>
                            <Input
                                value={displayName}
                                onChangeText={setDisplayName}
                                placeholder="Enter a display name"
                                editable={!isAdding}
                            />
                        </ThemedView>

                        <ThemedView style={styles.field}>
                            <ThemedText style={styles.fieldLabel}>
                                Email
                            </ThemedText>
                            <Input
                                value={email}
                                onChangeText={(value) => {
                                    setEmail(value);
                                    setEmailValid(emailRegex.test(value));
                                }}
                                placeholder="Enter an email address"
                                keyboardType="email-address"
                                editable={!isAdding}
                            />
                            {!emailValid && email !== "" && (
                                <ThemedText style={styles.fieldError}>
                                    Please enter a valid email address.
                                </ThemedText>
                            )}
                        </ThemedView>

                        <ThemedView style={styles.cardActions}>
                            <Pressable
                                onPress={() => {
                                    Keyboard.dismiss();
                                    cancelAddUser();
                                }}
                                disabled={isAdding}
                                style={styles.cancelButton}
                            >
                                <ThemedText style={styles.cancelButtonText}>
                                    Cancel
                                </ThemedText>
                            </Pressable>
                            <Button
                                onPress={addUser}
                                disabled={isAdding}
                                style={styles.addButton}
                            >
                                {isAdding ? (
                                    <LoadingSpinner size={18} />
                                ) : (
                                    <>
                                        <Plus size={18} color={theme.backgroundSelected} style={{marginLeft: -2}} />
                                        <ThemedText style={{ fontSize: 12, color: theme.backgroundSelected, marginLeft: 2 }}>
                                            Add user
                                        </ThemedText>
                                    </>
                                )}
                            </Button>
                        </ThemedView>
                    </ThemedView>
                )}

                <ThemedText style={styles.sectionTitle}>All users</ThemedText>
                <ThemedView style={styles.usersContainer}>
                    {users.map((managedUser, index) => {
                        const isCurrentUser = managedUser.id === user.id;
                        const isDeleting = deletingId === managedUser.id;

                        return (
                            <ThemedView
                                key={managedUser.id}
                                style={[
                                    styles.userRow,
                                    index === users.length - 1 && styles.lastUserRow,
                                ]}
                            >
                                <ThemedView style={styles.userDetails}>
                                    <ThemedText style={styles.userName}>
                                        {managedUser.displayName || managedUser.email}
                                        {isCurrentUser ? " (You)" : ""}
                                    </ThemedText>
                                    <ThemedText style={styles.userEmail}>
                                        {managedUser.email}
                                    </ThemedText>
                                    <ThemedText style={styles.status}>
                                        {managedUser.initialized
                                            ? "Active"
                                            : "Pending initial login"}
                                    </ThemedText>
                                </ThemedView>
                                {!isCurrentUser && (
                                    <Pressable
                                        disabled={isDeleting}
                                        onPress={() => deleteUser(managedUser)}
                                        style={styles.deleteButton}
                                    >
                                        <Trash2
                                            size={19}
                                            color={theme.fail}
                                        />
                                    </Pressable>
                                )}
                            </ThemedView>
                        );
                    })}
                </ThemedView>

                <ThemedView style={styles.sectionHeader}>
                    
                    <Pressable
                        onPress={openAddUser}
                        disabled={isAddingUser}
                        style={styles.addUserButton}
                    >
                        <Plus size={16} color={theme.text} />
                        <ThemedText style={styles.addUserButtonText}>
                            Add user
                        </ThemedText>
                    </Pressable>
                </ThemedView>
            </ScrollView>
        </ThemedView>
    );
}