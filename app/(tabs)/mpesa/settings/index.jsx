
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { mpesaApi } from "../../../../src/services/mpesaApi";

const COLORS = {
    primary: "#FF6B6B",
    secondary: "#2E8B8B",
    accent: "#F4E1D2",
    background: "#FAF9F7",
    surface: "#FFFFFF",
    border: "#DDDDDD",
    text: "#333333",
    muted: "#777777",
    danger: "#D64545",
    success: "#27864B",
};

export default function MpesaSettingsScreen() {
    const router = useRouter();

    const [credentials, setCredentials] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadConfigurations = async () => {
        try {
            setError("");

            const [credentialsResponse, accountsResponse] =
                await Promise.all([
                    mpesaApi.getCredentials(),
                    mpesaApi.getReceivingAccounts(),
                ]);

            setCredentials(credentialsResponse || []);
            setAccounts(accountsResponse || []);
        } catch (err) {
            console.error("Failed to load M-Pesa configuration:", err);

            setError(
                err.response?.data?.detail ||
                "Unable to load your M-Pesa configuration."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadConfigurations();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadConfigurations();
    };

    const navigateToCredential = (credential) => {
        router.push(`/mpesa/settings/credentials/${credential.id}`);
    };

    const navigateToAccount = (account) => {
        router.push(`/mpesa/settings/accounts/${account.id}`);
    };

    const getAccountNumber = (account) => {
        if (account.account_type === "till") {
            return `Till Number: ${account.till_number}`;
        }

        return `Paybill: ${account.shortcode} | Account: ${account.account_number}`;
    };

    const renderStatus = (active) => (
        <View
            style={[
                styles.statusBadge,
                active ? styles.activeBadge : styles.inactiveBadge,
            ]}
        >
            <Text
                style={[
                    styles.statusText,
                    active ? styles.activeText : styles.inactiveText,
                ]}
            >
                {active ? "Active" : "Inactive"}
            </Text>
        </View>
    );

    const renderEmptyState = (message) => (
        <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{message}</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.secondary} />
                <Text style={styles.loadingText}>
                    Loading M-Pesa configuration...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[COLORS.secondary]}
                    />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <Pressable onPress={() => router.back()}>
                        <Text style={styles.backText}>‹ Back</Text>
                    </Pressable>

                    <Text style={styles.title}>M-Pesa Configuration</Text>

                    <Text style={styles.subtitle}>
                        Manage your Daraja credentials and the accounts
                        through which your business receives M-Pesa payments.
                    </Text>
                </View>

                {/* Error */}
                {!!error && (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{error}</Text>

                        <Pressable onPress={loadConfigurations}>
                            <Text style={styles.retryText}>Try again</Text>
                        </Pressable>
                    </View>
                )}

                {/* Overview */}
                <View style={styles.overviewCard}>
                    <Text style={styles.overviewTitle}>
                        Configuration overview
                    </Text>

                    <View style={styles.overviewRow}>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewNumber}>
                                {credentials.length}
                            </Text>
                            <Text style={styles.overviewLabel}>
                                Credentials
                            </Text>
                        </View>

                        <View style={styles.overviewDivider} />

                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewNumber}>
                                {accounts.length}
                            </Text>
                            <Text style={styles.overviewLabel}>
                                Receiving accounts
                            </Text>
                        </View>

                        <View style={styles.overviewDivider} />

                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewNumber}>
                                {accounts.filter(account => account.is_active).length}
                            </Text>
                            <Text style={styles.overviewLabel}>
                                Active accounts
                            </Text>
                        </View>
                    </View>
                </View>

                {/* API Credentials */}
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeading}>
                        <Text style={styles.sectionTitle}>
                            Daraja API Credentials
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            Your Safaricom Daraja application credentials.
                        </Text>
                    </View>

                    <Pressable
                        style={styles.addButton}
                        onPress={() =>
                            router.push("/mpesa/settings/credentials/add")
                        }
                    >
                        <Text style={styles.addButtonText}>+ Add</Text>
                    </Pressable>
                </View>

                {credentials.length === 0 ? (
                    renderEmptyState(
                        "No API credentials configured. Add your Daraja credentials to get started."
                    )
                ) : (
                    credentials.map(credential => (
                        <Pressable
                            key={credential.id}
                            style={styles.configCard}
                            onPress={() => navigateToCredential(credential)}
                        >
                            <View style={styles.cardTopRow}>
                                <Text style={styles.cardTitle}>
                                    {credential.name}
                                </Text>

                                {renderStatus(credential.is_active)}
                            </View>

                            <Text style={styles.cardDescription}>
                                Environment:{" "}
                                <Text style={styles.cardStrong}>
                                    {credential.environment?.toUpperCase()}
                                </Text>
                            </Text>

                            <View style={styles.cardBottomRow}>
                                <Text style={styles.editText}>
                                    Manage credentials
                                </Text>
                                <Text style={styles.chevron}>›</Text>
                            </View>
                        </Pressable>
                    ))
                )}

                {/* Receiving Accounts */}
                <View style={[styles.sectionHeader, styles.accountSection]}>
                    <View style={styles.sectionHeading}>
                        <Text style={styles.sectionTitle}>
                            Receiving Accounts
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            Till Numbers and Paybill accounts.
                        </Text>
                    </View>

                    <Pressable
                        style={styles.addButton}
                        onPress={() =>
                            router.push("/mpesa/settings/accounts/add")
                        }
                    >
                        <Text style={styles.addButtonText}>+ Add</Text>
                    </Pressable>
                </View>

                {accounts.length === 0 ? (
                    renderEmptyState(
                        "No receiving accounts configured. Add a Till Number or Paybill account."
                    )
                ) : (
                    accounts.map(account => (
                        <Pressable
                            key={account.id}
                            style={styles.configCard}
                            onPress={() => navigateToAccount(account)}
                        >
                            <View style={styles.cardTopRow}>
                                <Text style={styles.cardTitle}>
                                    {account.name}
                                </Text>

                                {renderStatus(account.is_active)}
                            </View>

                            <Text style={styles.accountType}>
                                {account.account_type?.toUpperCase()}
                            </Text>

                            <Text style={styles.cardDescription}>
                                {getAccountNumber(account)}
                            </Text>

                            <View style={styles.cardBottomRow}>
                                <View>
                                    {account.is_default && (
                                        <Text style={styles.defaultLabel}>
                                            Default receiving account
                                        </Text>
                                    )}
                                </View>

                                <Text style={styles.editText}>
                                    Manage
                                    <Text style={styles.chevron}> ›</Text>
                                </Text>
                            </View>
                        </Pressable>
                    ))
                )}

                {/* Help */}
                <View style={styles.helpCard}>
                    <Text style={styles.helpTitle}>
                        Need help configuring M-Pesa?
                    </Text>

                    <Text style={styles.helpText}>
                        You need an application registered on Safaricom
                        Daraja and an appropriate Till Number or Paybill
                        account to receive payments.
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        padding: 18,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: COLORS.background,
    },
    loadingText: {
        marginTop: 12,
        color: COLORS.muted,
        fontSize: 13,
    },
    header: {
        marginBottom: 22,
    },
    backText: {
        color: COLORS.secondary,
        fontSize: 16,
        fontWeight: "600",
        marginBottom: 18,
    },
    title: {
        fontSize: 24,
        fontWeight: "700",
        color: COLORS.text,
    },
    subtitle: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 7,
    },
    overviewCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        marginBottom: 26,
    },
    overviewTitle: {
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "700",
        marginBottom: 18,
    },
    overviewRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    overviewItem: {
        flex: 1,
        alignItems: "center",
    },
    overviewNumber: {
        fontSize: 22,
        fontWeight: "700",
        color: COLORS.secondary,
    },
    overviewLabel: {
        color: COLORS.muted,
        fontSize: 11,
        marginTop: 4,
        textAlign: "center",
    },
    overviewDivider: {
        height: 35,
        width: 1,
        backgroundColor: COLORS.border,
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
    },
    sectionHeading: {
        flex: 1,
        marginRight: 10,
    },
    sectionTitle: {
        color: COLORS.text,
        fontSize: 17,
        fontWeight: "700",
    },
    sectionSubtitle: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 4,
    },
    addButton: {
        backgroundColor: COLORS.secondary,
        borderRadius: 8,
        paddingHorizontal: 13,
        paddingVertical: 9,
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
    configCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 15,
        marginBottom: 10,
    },
    cardTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    cardTitle: {
        flex: 1,
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "700",
        marginRight: 10,
    },
    statusBadge: {
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 20,
    },
    activeBadge: {
        backgroundColor: "#E5F5EA",
    },
    inactiveBadge: {
        backgroundColor: "#FBE8E8",
    },
    statusText: {
        fontSize: 10,
        fontWeight: "700",
    },
    activeText: {
        color: COLORS.success,
    },
    inactiveText: {
        color: COLORS.danger,
    },
    cardDescription: {
        fontSize: 12,
        color: COLORS.muted,
        marginTop: 8,
    },
    cardStrong: {
        color: COLORS.text,
        fontWeight: "700",
    },
    accountType: {
        color: COLORS.secondary,
        fontSize: 11,
        fontWeight: "700",
        marginTop: 8,
    },
    cardBottomRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 14,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: "#EEEEEE",
    },
    editText: {
        color: COLORS.secondary,
        fontSize: 12,
        fontWeight: "600",
    },
    chevron: {
        color: COLORS.secondary,
        fontSize: 18,
    },
    defaultLabel: {
        color: COLORS.secondary,
        fontSize: 11,
        fontWeight: "700",
    },
    emptyState: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 18,
        marginBottom: 18,
    },
    emptyText: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 20,
    },
    accountSection: {
        marginTop: 20,
    },
    helpCard: {
        backgroundColor: COLORS.accent,
        borderRadius: 12,
        padding: 16,
        marginTop: 22,
    },
    helpTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 7,
    },
    helpText: {
        color: COLORS.text,
        fontSize: 12,
        lineHeight: 19,
    },
    errorBox: {
        backgroundColor: "#FBE8E8",
        borderRadius: 10,
        padding: 14,
        marginBottom: 18,
    },
    errorText: {
        color: COLORS.danger,
        fontSize: 13,
    },
    retryText: {
        color: COLORS.danger,
        fontWeight: "700",
        marginTop: 8,
    },
});
