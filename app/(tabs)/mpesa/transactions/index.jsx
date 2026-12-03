
import React, { useCallback, useMemo, useState } from "react";
import {
    FlatList,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import {
    BodyText,
    Card,
} from "../../../../src/components/ThemeProvider/components";

import { useThemeStyles } from "../../../../src/hooks/useThemeStyles";
import { mpesaApi } from "../../../../src/services/mpesaApi";
import { StatCard } from "../../../../src/components/common/StatCard";
import PageLoader from "../../../../src/components/common/PageLoader";
import { dateFormat } from "../../../../utils/dateFormat";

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

const STATUS_OPTIONS = [
    { value: "all", label: "All" },
    { value: "success", label: "Successful" },
    { value: "pending", label: "Pending" },
    { value: "initiating", label: "Initiating" },
    { value: "unknown", label: "Unknown" },
    { value: "failed", label: "Failed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "timeout", label: "Timed out" },
];

const STATUS_LABELS = {
    success: "Successful",
    pending: "Pending",
    initiating: "Initiating",
    failed: "Failed",
    cancelled: "Cancelled",
    timeout: "Timed out",
    unknown: "Unknown",
};

const PENDING_STATUSES = ["pending", "initiating", "unknown"];

const FAILED_STATUSES = ["failed", "cancelled", "timeout"];

export default function MpesaTransactionsScreen() {
    const router = useRouter();
    const { globalStyles } = useThemeStyles();

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const loadTransactions = useCallback(async () => {
        try {
            setError("");

            const response = await mpesaApi.getTransactions();

            const data = Array.isArray(response)
                ? response
                : response?.results || [];

            setTransactions(data);
        } catch (err) {
            console.error("Failed to load M-Pesa transactions:", err);

            setError(
                err?.message ||
                "Unable to load transactions. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadTransactions();
        }, [loadTransactions])
    );

    const filteredTransactions = useMemo(() => {
        const query = search.trim().toLowerCase();

        return transactions.filter(item => {
            const matchesStatus =
                statusFilter === "all" ||
                item.status === statusFilter;

            const matchesSearch =
                !query ||
                String(item.phone_number || "")
                    .toLowerCase()
                    .includes(query) ||
                String(item.id || "")
                    .toLowerCase()
                    .includes(query) ||
                String(item.checkout_request_id || "")
                    .toLowerCase()
                    .includes(query);

            return matchesStatus && matchesSearch;
        });
    }, [transactions, search, statusFilter]);

    const successfulCount = transactions.filter(
        item => item.status === "success"
    ).length;

    const pendingCount = transactions.filter(
        item => PENDING_STATUSES.includes(item.status)
    ).length;

    const failedCount = transactions.filter(
        item => FAILED_STATUSES.includes(item.status)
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

    const statusLabel = status =>
        STATUS_LABELS[status] || status || "Unknown";

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadTransactions();
    };

    const openTransaction = id => {
        router.push(`/mpesa/transactions/${id}`);
    };

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("all");
    };

    const renderTransaction = ({ item }) => (
        <Card style={styles.transactionCard}>
            <Pressable
                onPress={() => openTransaction(item.id)}
                style={styles.transactionContent}
            >
                <View style={styles.transactionInfo}>
                    <BodyText style={styles.phone}>
                        {item.phone_number || "—"}
                    </BodyText>

                    <BodyText style={styles.date}>
                        {dateFormat(item.created_at, true)}
                    </BodyText>

                    <View style={styles.statusContainer}>
                        <View
                            style={[
                                styles.statusDot,
                                { backgroundColor: statusColor(item.status) },
                            ]}
                        />

                        <BodyText
                            style={[
                                styles.status,
                                { color: statusColor(item.status) },
                            ]}
                        >
                            {statusLabel(item.status)}
                        </BodyText>
                    </View>
                </View>

                <View style={styles.transactionRight}>
                    <BodyText style={styles.amount}>
                        {formatAmount(item.amount)}
                    </BodyText>

                    <BodyText style={styles.viewDetails}>
                        View details →
                    </BodyText>
                </View>
            </Pressable>
        </Card>
    );

    if (loading) {
        return <PageLoader />;
    }

    return (
        <View style={globalStyles.container}>
            <FlatList
                data={filteredTransactions}
                keyExtractor={item => String(item.id)}
                renderItem={renderTransaction}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                    />
                }
                ListHeaderComponent={
                    <View>
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.headerInfo}>
                                <BodyText style={globalStyles.title}>
                                    M-Pesa Transactions
                                </BodyText>

                                <BodyText style={styles.subtitle}>
                                    View and track all your M-Pesa STK Push
                                    transactions.
                                </BodyText>
                            </View>

                            <Pressable
                                onPress={() =>
                                    router.push("/mpesa/stk-push")
                                }
                                style={styles.primaryButton}
                            >
                                <BodyText style={styles.primaryButtonText}>
                                    + STK Push
                                </BodyText>
                            </Pressable>
                        </View>

                        {/* Summary */}
                        <View style={styles.summaryRow}>
                            <StatCard
                                label="Total"
                                value={transactions.length}
                            />

                            <StatCard
                                label="Successful"
                                value={successfulCount}
                            />
                        </View>

                        <View style={styles.summaryRow}>
                            <StatCard
                                label="Pending"
                                value={pendingCount}
                            />

                            <StatCard
                                label="Failed"
                                value={failedCount}
                            />
                        </View>

                        {/* Search */}
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search phone or transaction ID..."
                                placeholderTextColor={COLORS.muted}
                                value={search}
                                onChangeText={setSearch}
                                autoCapitalize="none"
                                autoCorrect={false}
                                clearButtonMode="while-editing"
                            />
                        </View>

                        {/* Status filters */}
                        <View style={styles.filterHeader}>
                            <BodyText style={styles.filterTitle}>
                                Filter by status
                            </BodyText>

                            {(search || statusFilter !== "all") && (
                                <Pressable onPress={clearFilters}>
                                    <BodyText style={styles.clearFilters}>
                                        Clear filters
                                    </BodyText>
                                </Pressable>
                            )}
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.filterList}
                        >
                            {STATUS_OPTIONS.map(option => {
                                const selected =
                                    statusFilter === option.value;

                                return (
                                    <Pressable
                                        key={option.value}
                                        onPress={() =>
                                            setStatusFilter(option.value)
                                        }
                                        style={[
                                            styles.filterChip,
                                            selected && styles.activeFilterChip,
                                        ]}
                                    >
                                        <BodyText
                                            style={[
                                                styles.filterText,
                                                selected &&
                                                    styles.activeFilterText,
                                            ]}
                                        >
                                            {option.label}
                                        </BodyText>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>

                        {/* Results information */}
                        <View style={styles.resultsHeader}>
                            <BodyText style={styles.resultsText}>
                                Showing {filteredTransactions.length} of{" "}
                                {transactions.length} transactions
                            </BodyText>
                        </View>

                        {/* Error */}
                        {error ? (
                            <Card style={styles.errorCard}>
                                <BodyText style={styles.errorText}>
                                    {error}
                                </BodyText>

                                <Pressable
                                    onPress={loadTransactions}
                                    style={styles.retryButton}
                                >
                                    <BodyText style={styles.retryText}>
                                        Try Again
                                    </BodyText>
                                </Pressable>
                            </Card>
                        ) : null}
                    </View>
                }
                ListEmptyComponent={
                    !error ? (
                        <Card style={styles.emptyCard}>
                            <BodyText style={styles.emptyTitle}>
                                {transactions.length === 0
                                    ? "No transactions yet"
                                    : "No matching transactions"}
                            </BodyText>

                            <BodyText style={styles.emptyText}>
                                {transactions.length === 0
                                    ? "Your M-Pesa STK Push transactions will appear here."
                                    : "Try changing your search or status filter."}
                            </BodyText>

                            {transactions.length === 0 && (
                                <Pressable
                                    onPress={() =>
                                        router.push("/mpesa/stk-push")
                                    }
                                    style={styles.emptyButton}
                                >
                                    <BodyText
                                        style={styles.primaryButtonText}
                                    >
                                        Initiate STK Push
                                    </BodyText>
                                </Pressable>
                            )}
                        </Card>
                    ) : null
                }
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    listContent: {
        paddingBottom: 40,
    },

    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20,
        gap: 10,
    },

    headerInfo: {
        flex: 1,
    },

    subtitle: {
        color: COLORS.muted,
        marginTop: 5,
        fontSize: 12,
        lineHeight: 18,
    },

    primaryButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 13,
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    primaryButtonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 12,
    },

    summaryRow: {
        flexDirection: "row",
        gap: 12,
        marginBottom: 12,
    },

    searchContainer: {
        marginTop: 12,
        marginBottom: 18,
    },

    searchInput: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 13,
        fontSize: 13,
        color: COLORS.text,
    },

    filterHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },

    filterTitle: {
        fontSize: 13,
        fontWeight: "700",
        color: COLORS.text,
    },

    clearFilters: {
        fontSize: 12,
        fontWeight: "600",
        color: COLORS.secondary,
    },

    filterList: {
        gap: 8,
        paddingBottom: 5,
    },

    filterChip: {
        paddingHorizontal: 13,
        paddingVertical: 9,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },

    activeFilterChip: {
        backgroundColor: COLORS.secondary,
        borderColor: COLORS.secondary,
    },

    filterText: {
        fontSize: 11,
        color: COLORS.text,
        fontWeight: "600",
    },

    activeFilterText: {
        color: "#FFFFFF",
    },

    resultsHeader: {
        marginTop: 18,
        marginBottom: 10,
    },

    resultsText: {
        fontSize: 12,
        color: COLORS.muted,
    },

    transactionCard: {
        marginBottom: 10,
        padding: 14,
    },

    transactionContent: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10,
    },

    transactionInfo: {
        flex: 1,
    },

    phone: {
        fontWeight: "700",
        fontSize: 14,
        color: COLORS.text,
    },

    date: {
        fontSize: 11,
        color: COLORS.muted,
        marginTop: 5,
    },

    statusContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 7,
        gap: 6,
    },

    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 5,
    },

    status: {
        fontSize: 11,
        fontWeight: "600",
    },

    transactionRight: {
        alignItems: "flex-end",
    },

    amount: {
        fontWeight: "700",
        fontSize: 14,
        color: COLORS.text,
    },

    viewDetails: {
        fontSize: 11,
        color: COLORS.secondary,
        fontWeight: "600",
        marginTop: 9,
    },

    emptyCard: {
        alignItems: "center",
        paddingVertical: 25,
        marginTop: 5,
    },

    emptyTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 7,
    },

    emptyText: {
        fontSize: 12,
        color: COLORS.muted,
        textAlign: "center",
        lineHeight: 19,
    },

    emptyButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 10,
        marginTop: 18,
    },

    errorCard: {
        alignItems: "center",
        padding: 18,
        marginBottom: 12,
    },

    errorText: {
        color: COLORS.danger,
        fontSize: 13,
        textAlign: "center",
    },

    retryButton: {
        backgroundColor: COLORS.accent,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 8,
        marginTop: 12,
    },

    retryText: {
        color: COLORS.text,
        fontSize: 12,
        fontWeight: "700",
    },
});
