
import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    View,
} from "react-native";
import { BodyText, Card } from "../../../src/components/ThemeProvider/components";
import { useThemeStyles } from "../../../src/hooks/useThemeStyles";
import { mpesaApi } from "../../../src/services/mpesaApi";
import { StatCard } from "../../../src/components/common/StatCard";
import PageLoader from "../../../src/components/common/PageLoader"
import { dateFormat } from "../../../utils/dateFormat";

const COLORS = {
    primary: "#FF6B6B",
    secondary: "#2E8B8B",
    accent: "#F4E1D2",
    background: "#FAF9F7",
    surface: "#FFFFFF",
    text: "#333333",
    muted: "#777777",
    border: "#EEEEEE",
    success: "#2E8B57",
    warning: "#D99A25",
    danger: "#D9534F",
};

export default function MpesaDashboard() {
    const router = useRouter();
    const { globalStyles } = useThemeStyles();

    const [accounts, setAccounts] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [allTransactions, setAllTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(async () => {
        try {
            const [accountData, transactionData] = await Promise.all([
                mpesaApi.getReceivingAccounts(),
                mpesaApi.getTransactions(),
            ]);

            setAccounts(accountData);
            setAllTransactions(transactionData)
            setTransactions(transactionData.slice(0, 5));
        } catch (error) {
            console.error("Failed to load M-Pesa dashboard:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const successful = allTransactions.filter(
        item => item.status === "success"
    ).length;

    const pending = allTransactions.filter(
        item => ["pending", "initiating", "unknown"].includes(item.status)
    ).length;

    const formatAmount = amount =>
        `KES ${Number(amount || 0).toLocaleString("en-KE")}`;

    const statusColor = status => {
        switch (status) {
            case "success":
                return COLORS.success;
            case "pending":
            case "initiating":
            case "unknown":
                return COLORS.warning;
            default:
                return COLORS.danger;
        }
    };

    const statusLabel = status => {
        const labels = {
            success: "Successful",
            pending: "Pending",
            initiating: "Initiating",
            failed: "Failed",
            cancelled: "Cancelled",
            timeout: "Timed out",
            unknown: "Unknown",
        };

        return labels[status] || status;
    };

    const renderTransaction = ({ item }) => (
        <Card style={styles.transaction}>
            <Pressable
                onPress={() => router.push(`/mpesa/transactions/${item.id}`)}
                
            >
                <View style={styles.transactionInfo}>
                    <BodyText style={styles.phone}>
                        {item.phone_number}
                    </BodyText>

                    <BodyText style={styles.date}>
                        {dateFormat(item.created_at,true)}
                    </BodyText>

                    <BodyText
                        style={[
                            styles.status,
                            { color: statusColor(item.status) },
                        ]}
                    >
                        {statusLabel(item.status)}
                    </BodyText>
                </View>

                <BodyText style={styles.amount}>
                    {formatAmount(item.amount)}
                </BodyText>
            </Pressable>
        </Card>
    );

    const refresh = async () => {
        setRefreshing(true);
        await loadData();
    };

    if (loading) {
        return (
            <PageLoader />
        );
    }

    return (
        <View style={globalStyles.container}>
            <FlatList
                data={transactions}
                keyExtractor={item => item.id}
                renderItem={renderTransaction}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refresh}
                    />
                }
                ListHeaderComponent={
                    <View>
                        <View style={styles.header}>
                            <BodyText style={globalStyles.title}>
                                M-Pesa
                            </BodyText>

                            <Pressable
                                onPress={() => router.push("/mpesa/settings")}
                                style={styles.settingsButton}
                            >
                                <BodyText style={styles.settingsText}>
                                    Settings
                                </BodyText>
                            </Pressable>
                        </View>

                        <View style={styles.summaryRow}>
                            <StatCard
                                label="Successful"
                                value={successful}> 
                            </StatCard>

                            <StatCard
                                label="Pending"
                                value={pending}> 
                            </StatCard>

                        </View>

                        <Pressable
                            onPress={() => router.push("/mpesa/stk-push")}
                            style={styles.primaryButton}
                        >
                            <BodyText style={styles.primaryButtonText}>
                                + Initiate STK Push
                            </BodyText>
                        </Pressable>

                        <View style={styles.sectionHeader}>
                            <BodyText style={styles.sectionTitle}>
                                Receiving accounts
                            </BodyText>

                            <Pressable
                                onPress={() => router.push("/mpesa/settings")}
                            >
                                <BodyText style={styles.link}>
                                    Manage
                                </BodyText>
                            </Pressable>
                        </View>

                        {accounts.length === 0 ? (
                            <Card>
                                <BodyText style={styles.emptyText}>
                                    No M-Pesa receiving accounts configured.
                                </BodyText>

                                <Pressable
                                    onPress={() =>
                                        router.push("/mpesa/settings")
                                    }
                                >
                                    <BodyText style={styles.link}>
                                        Configure M-Pesa
                                    </BodyText>
                                </Pressable>
                            </Card>
                        ) : (
                            accounts.map(account => (
                                <Card key={account.id} style={styles.accountCard}>
                                    <View>
                                        <BodyText style={styles.accountName}>
                                            {account.name}
                                        </BodyText>

                                        <BodyText style={styles.accountMeta}>
                                            {account.account_type.toUpperCase()}
                                            {" · "}
                                            {account.shortcode}
                                        </BodyText>
                                    </View>

                                    {account.is_default && (
                                        <BodyText style={styles.defaultLabel}>
                                            DEFAULT
                                        </BodyText>
                                    )}
                                </Card>
                            ))
                        )}

                        <View style={styles.sectionHeader}>
                            <BodyText style={styles.sectionTitle}>
                                Recent transactions
                            </BodyText>

                            <Pressable
                                onPress={() =>
                                    router.push("/mpesa/transactions")
                                }
                            >
                                <BodyText style={styles.link}>
                                    View all
                                </BodyText>
                            </Pressable> 
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <Card>
                        <BodyText style={styles.emptyText}>
                            No STK Push transactions yet.
                        </BodyText>
                    </Card>
                }
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    loader: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: COLORS.background,
    },

    listContent: {
        paddingBottom: 40,
    },

    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20,
    },

    subtitle: {
        color: COLORS.muted,
        marginTop: 5,
        fontSize: 13,
    },

    settingsButton: {
        backgroundColor: COLORS.accent,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 10,
    },

    settingsText: {
        color: COLORS.text,
        fontWeight: "600",
        fontSize: 12,
    },

    summaryRow: {
        flexDirection: "row",
        gap: 12,
        marginBottom: 15,
    },

    summaryCard: {
        flex: 1,
        padding: 15,
    },

    summaryLabel: {
        color: COLORS.muted,
        fontSize: 12,
    },

    successValue: {
        color: COLORS.success,
        fontSize: 25,
        fontWeight: "700",
        marginTop: 6,
    },

    pendingValue: {
        color: COLORS.warning,
        fontSize: 25,
        fontWeight: "700",
        marginTop: 6,
    },

    primaryButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        padding: 16,
        alignItems: "center",
        marginBottom: 25,
    },

    primaryButtonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 15,
    },

    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
        marginTop: 10,
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
    },

    link: {
        color: COLORS.secondary,
        fontWeight: "600",
        fontSize: 13,
    },

    accountCard: {
        marginBottom: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    accountName: {
        fontWeight: "700",
        fontSize: 14,
    },

    accountMeta: {
        color: COLORS.muted,
        fontSize: 12,
        marginTop: 4,
    },

    defaultLabel: {
        color: COLORS.secondary,
        fontWeight: "700",
        fontSize: 10,
    },

    transactionInfo: {
        flex: 1,
    },

    phone: {
        fontWeight: "700",
        fontSize: 14,
    },

    date: {
        fontSize: 11,
        color: COLORS.muted,
        marginTop: 4,
    },

    status: {
        fontSize: 12,
        fontWeight: "600",
        marginTop: 5,
    },

    amount: {
        fontWeight: "700",
        fontSize: 14,
    },

    emptyText: {
        color: COLORS.muted,
        fontSize: 13,
        marginBottom: 10,
    },
});
