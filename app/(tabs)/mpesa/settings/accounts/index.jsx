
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
import { mpesaApi } from "../../../../../src/services/mpesaApi";

const COLORS = {
    primary: "#FF6B6B",
    secondary: "#2E8B8B",
    accent: "#F4E1D2",
    background: "#FAF9F7",
    surface: "#FFFFFF",
    border: "#DDDDDD",
    text: "#333333",
    muted: "#777777",
    success: "#27864B",
    danger: "#D64545",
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

            const [credentialResponse, accountResponse] =
                await Promise.all([
                    mpesaApi.getCredentials(),
                    mpesaApi.getReceivingAccounts(),
                ]);

            setCredentials(credentialResponse || []);
            setAccounts(accountResponse || []);
        } catch (err) {
            console.error("M-Pesa settings error:", err);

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

    const activeCredentials = credentials.filter(
        item => item.is_active
    );

    const activeAccounts = accounts.filter(
        item => item.is_active
    );

    const defaultAccount = accounts.find(
        item => item.is_default
    );

    const hasConfiguration =
        activeCredentials.length > 0 && activeAccounts.length > 0;

    const getAccountDescription = account => {
        if (account.account_type === "till") {
            return `Till Number: ${account.till_number}`;
        }

        return `Paybill: ${account.shortcode} · Account: ${account.account_number}`;
    };

    const handleCredentialPress = credential => {
        router.push(`/mpesa/settings/credentials/${credential.id}`);
    };

    const handleAccountPress = account => {
        router.push(`/mpesa/settings/accounts/${account.id}`);
    };

    const renderStatus = active => (
        <View
            style={[
                styles.statusBadge,
                active ? styles.activeBadge : styles.inactiveBadge,
            ]}
        >
            <Text
                style={[
                    styles.statusText,
                    { color: active ? COLORS.success : COLORS.danger },
                ]}
            >
                {active ? "Active" : "Inactive"}
            </Text>
        </View>
    );

    const renderEmptyState = (message, buttonLabel, onPress) => (
        <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{message}</Text>

            <Pressable
                style={styles.emptyButton}
                onPress={onPress}
            >
                <Text style={styles.emptyButtonText}>
                    {buttonLabel}
                </Text>
            </Pressable>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color={COLORS.secondary}
                />
                <Text style={styles.loadingText}>
                    Loading settings...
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

                    <Text style={styles.title}>
                        M-Pesa Settings
                    </Text>

                    <Text style={styles.subtitle}>
                        Configure how your business connects to Safaricom
                        Daraja and receives M-Pesa payments.
                    </Text>
                </View>

                {/* Error */}
                {!!error && (
                    <View style={styles.errorCard}>
                        <Text style={styles.errorText}>{error}</Text>

                        <Pressable onPress={loadConfigurations}>
                            <Text style={styles.retryText}>Try again</Text>
                        </Pressable>
                    </View>
                )}

                {/* Integration status */}
                <View style={styles.statusCard}>
                    <View style={styles.statusCardTop}>
                        <View style={styles.statusIcon}>
                            <Text style={styles.statusIconText}>M</Text>
                        </View>

                        <View style={styles.statusInfo}>
                            <Text style={styles.statusCardTitle}>
                                M-Pesa Integration
                            </Text>

                            <Text style={styles.statusCardDescription}>
                                {hasConfiguration
                                    ? "Your integration has the required active configurations."
                                    : "Complete your configuration to start using STK Push."}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.integrationStatus}>
                        <View
                            style={[
                                styles.statusDot,
                                {
                                    backgroundColor: hasConfiguration
                                        ? COLORS.success
                                        : COLORS.danger,
                                },
                            ]}
                        />

                        <Text
                            style={[
                                styles.integrationStatusText,
                                {
                                    color: hasConfiguration
                                        ? COLORS.success
                                        : COLORS.danger,
                                },
                            ]}
                        >
                            {hasConfiguration
                                ? "Configuration complete"
                                : "Setup incomplete"}
                        </Text>
                    </View>
                </View>

                {/* Overview */}
                <Text style={styles.sectionTitle}>
                    Configuration overview
                </Text>

                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>
                            {activeCredentials.length}
                        </Text>
                        <Text style={styles.statLabel}>
                            Active credentials
                        </Text>
                    </View>

                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>
                            {activeAccounts.length}
                        </Text>
                        <Text style={styles.statLabel}>
                            Active accounts
                        </Text>
                    </View>
                </View>

                {/* Daraja credentials */}
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeading}>
                        <Text style={styles.sectionTitle}>
                            Daraja API Credentials
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            Manage your Consumer Key and Consumer Secret.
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
                        "You haven't configured any Daraja API credentials.",
                        "Add credentials",
                        () => router.push("/mpesa/settings/credentials/add")
                    )
                ) : (
                    credentials.map(credential => (
                        <Pressable
                            key={credential.id}
                            style={styles.itemCard}
                            onPress={() => handleCredentialPress(credential)}
                        >
                            <View style={styles.itemTopRow}>
                                <View style={styles.itemMain}>
                                    <Text style={styles.itemTitle}>
                                        {credential.name}
                                    </Text>

                                    <Text style={styles.itemDescription}>
                                        {credential.environment?.toUpperCase()}
                                    </Text>
                                </View>

                                {renderStatus(credential.is_active)}
                            </View>

                            <View style={styles.itemFooter}>
                                <Text style={styles.manageText}>
                                    Manage credentials
                                </Text>
                                <Text style={styles.chevron}>›</Text>
                            </View>
                        </Pressable>
                    ))
                )}

                {/* Receiving accounts */}
                <View style={[styles.sectionHeader, styles.accountHeader]}>
                    <View style={styles.sectionHeading}>
                        <Text style={styles.sectionTitle}>
                            Receiving Accounts
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            Manage your Till Numbers and Paybill accounts.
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
                        "No M-Pesa receiving accounts have been added.",
                        "Add receiving account",
                        () => router.push("/mpesa/settings/accounts/add")
                    )
                ) : (
                    accounts.map(account => (
                        <Pressable
                            key={account.id}
                            style={styles.itemCard}
                            onPress={() => handleAccountPress(account)}
                        >
                            <View style={styles.itemTopRow}>
                                <View style={styles.itemMain}>
                                    <Text style={styles.itemTitle}>
                                        {account.name}
                                    </Text>

                                    <Text style={styles.accountType}>
                                        {account.account_type?.toUpperCase()}
                                    </Text>

                                    <Text style={styles.itemDescription}>
                                        {getAccountDescription(account)}
                                    </Text>
                                </View>

                                {renderStatus(account.is_active)}
                            </View>

                            <View style={styles.itemFooter}>
                                <Text style={styles.defaultLabel}>
                                    {account.is_default
                                        ? "✓ Default account"
                                        : ""}
                                </Text>

                                <Text style={styles.manageText}>
                                    Manage
                                    <Text style={styles.chevron}> ›</Text>
                                </Text>
                            </View>
                        </Pressable>
                    ))
                )}

                {/* Default account */}
                <View style={styles.defaultCard}>
                    <Text style={styles.defaultCardTitle}>
                        Default receiving account
                    </Text>

                    {defaultAccount ? (
                        <>
                            <Text style={styles.defaultAccountName}>
                                {defaultAccount.name}
                            </Text>

                            <Text style={styles.defaultAccountDescription}>
                                {getAccountDescription(defaultAccount)}
                            </Text>

                            {!defaultAccount.is_active && (
                                <Text style={styles.warningText}>
                                    This default account is inactive. Choose
                                    an active account before initiating STK Push.
                                </Text>
                            )}
                        </>
                    ) : (
                        <Text style={styles.emptyText}>
                            No default receiving account selected.
                        </Text>
                    )}
                </View>

                {/* Help */}
                <View style={styles.helpCard}>
                    <Text style={styles.helpTitle}>
                        About M-Pesa configuration
                    </Text>

                    <Text style={styles.helpText}>
                        You need valid Daraja API credentials and an active
                        Till Number or Paybill account to initiate STK Push.
                        Make sure your credentials and receiving account
                        belong to the correct Daraja environment.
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
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: COLORS.background,
    },
    loadingText: {
        color: COLORS.muted,
        marginTop: 12,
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
        color: COLORS.text,
        fontSize: 25,
        fontWeight: "700",
    },
    subtitle: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 7,
    },
    statusCard: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 13,
        padding: 16,
        marginBottom: 24,
    },
    statusCardTop: {
        flexDirection: "row",
        alignItems: "center",
    },
    statusIcon: {
        height: 43,
        width: 43,
        borderRadius: 12,
        backgroundColor: COLORS.accent,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },
    statusIconText: {
        color: COLORS.secondary,
        fontSize: 20,
        fontWeight: "800",
    },
    statusInfo: {
        flex: 1,
    },
    statusCardTitle: {
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "700",
    },
    statusCardDescription: {
        color: COLORS.muted,
        fontSize: 12,
        lineHeight: 18,
        marginTop: 4,
    },
    integrationStatus: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 7,
    },
    integrationStatusText: {
        fontSize: 12,
        fontWeight: "700",
    },
    sectionTitle: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: "700",
    },
    statsContainer: {
        flexDirection: "row",
        gap: 12,
        marginTop: 12,
        marginBottom: 25,
    },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 15,
    },
    statNumber: {
        color: COLORS.secondary,
        fontSize: 24,
        fontWeight: "700",
    },
    statLabel: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 5,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    sectionHeading: {
        flex: 1,
        marginRight: 10,
    },
    sectionSubtitle: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 4,
        lineHeight: 18,
    },
    addButton: {
        backgroundColor: COLORS.secondary,
        borderRadius: 8,
        paddingHorizontal: 13,
        paddingVertical: 9,
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "700",
    },
    itemCard: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
    },
    itemTopRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    itemMain: {
        flex: 1,
        marginRight: 10,
    },
    itemTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: "700",
    },
    itemDescription: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 5,
    },
    accountType: {
        color: COLORS.secondary,
        fontSize: 10,
        fontWeight: "700",
        marginTop: 6,
    },
    statusBadge: {
        paddingHorizontal: 9,
        paddingVertical: 5,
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
    itemFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderTopWidth: 1,
        borderTopColor: "#EEEEEE",
        marginTop: 13,
        paddingTop: 10,
    },
    manageText: {
        color: COLORS.secondary,
        fontSize: 12,
        fontWeight: "600",
    },
    chevron: {
        color: COLORS.secondary,
        fontSize: 17,
    },
    defaultLabel: {
        color: COLORS.success,
        fontSize: 11,
        fontWeight: "600",
    },
    emptyCard: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 16,
        marginBottom: 15,
    },
    emptyText: {
        color: COLORS.muted,
        fontSize: 12,
        lineHeight: 19,
    },
    emptyButton: {
        alignSelf: "flex-start",
        backgroundColor: COLORS.secondary,
        borderRadius: 8,
        paddingHorizontal: 13,
        paddingVertical: 10,
        marginTop: 13,
    },
    emptyButtonText: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "700",
    },
    accountHeader: {
        marginTop: 22,
    },
    defaultCard: {
        backgroundColor: "#EAF5F4",
        borderRadius: 12,
        padding: 16,
        marginTop: 15,
    },
    defaultCardTitle: {
        color: COLORS.secondary,
        fontSize: 13,
        fontWeight: "700",
        marginBottom: 8,
    },
    defaultAccountName: {
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "700",
    },
    defaultAccountDescription: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 5,
    },
    warningText: {
        color: COLORS.danger,
        fontSize: 12,
        marginTop: 10,
        lineHeight: 18,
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
    errorCard: {
        backgroundColor: "#FBE8E8",
        borderRadius: 10,
        padding: 14,
        marginBottom: 18,
    },
    errorText: {
        color: COLORS.danger,
        fontSize: 12,
    },
    retryText: {
        color: COLORS.danger,
        fontWeight: "700",
        marginTop: 8,
    },
});
