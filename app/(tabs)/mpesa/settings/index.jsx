
import { useCallback, useState } from "react";
import {
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { BodyText , SecondaryText, Card} from "../../../../src/components/ThemeProvider/components";
import { useThemeStyles } from "../../../../src/hooks/useThemeStyles";
import { mpesaApi } from "../../../../src/services/mpesaApi";
import PageLoader from "../../../../src/components/common/PageLoader";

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
    const {globalStyles}  = useThemeStyles()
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
        return <PageLoader />
    }

    return (
        <View style={globalStyles.container}>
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
                    <BodyText style={globalStyles.title}>M-Pesa Configuration</BodyText>
                    <SecondaryText style={globalStyles.subtitle}>
                        Manage your Daraja credentials and the accounts
                        through which your business receives M-Pesa payments.
                    </SecondaryText>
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
                <Card >
                    <BodyText style={styles.overviewTitle}>
                        Configuration overview
                    </BodyText>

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
                </Card>

                {/* API Credentials */}
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeading}>
                        <BodyText style={styles.sectionTitle}>
                            Daraja API Credentials
                        </BodyText>
                        <SecondaryText style={styles.sectionSubtitle}>
                            Your Safaricom Daraja application credentials.
                        </SecondaryText>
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
                        <Card key={credential.id}>
                                <Pressable
                                    key={credential.id}
                                    onPress={() => navigateToCredential(credential)}
                                >
                                <View style={styles.cardTopRow}>
                                    <BodyText style={styles.cardTitle}>
                                        {credential.name}
                                    </BodyText>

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
                        </Card>
                    ))
                )}

                {/* Receiving Accounts */}
                <View style={[styles.sectionHeader, styles.accountSection]}>
                    <View style={styles.sectionHeading}>
                        <BodyText style={styles.sectionTitle}>
                            Receiving Accounts
                        </BodyText>
                        <SecondaryText style={styles.sectionSubtitle}>
                            Till Numbers and Paybill accounts.
                        </SecondaryText>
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
                        <Card
                            key={account.id}
                        >
                            <Pressable
                                onPress={() => navigateToAccount(account)}
                            >
                                <View style={styles.cardTopRow}>
                                    <BodyText style={styles.cardTitle}>
                                        {account.name}
                                    </BodyText>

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
                        </Card>
                ))
            )
        }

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

    overviewTitle: {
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
        fontSize: 17,
        fontWeight: "700",
    },
    sectionSubtitle: {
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
    
    cardTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    cardTitle: {
        flex: 1,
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
