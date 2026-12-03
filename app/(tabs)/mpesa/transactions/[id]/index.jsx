
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
    BodyText,
    Card,
} from "../../../../../src/components/ThemeProvider/components";

import { mpesaApi } from "../../../../../src/services/mpesaApi";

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

const STATUS_LABELS = {
    success: "Successful",
    pending: "Pending",
    initiating: "Initiating",
    unknown: "Unknown",
    failed: "Failed",
    cancelled: "Cancelled",
    timeout: "Timed Out",
};

const PENDING_STATUSES = ["pending", "initiating", "unknown"];

function formatAmount(amount) {
    return `KES ${Number(amount || 0).toLocaleString("en-KE")}`;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString("en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getStatusLabel(status) {
    const normalized = String(status || "unknown").toLowerCase();
    return STATUS_LABELS[normalized] || normalized;
}

function getStatusColor(status) {
    switch (String(status || "unknown").toLowerCase()) {
        case "success":
            return COLORS.success;

        case "pending":
        case "initiating":
            return COLORS.warning;

        case "failed":
        case "cancelled":
        case "timeout":
            return COLORS.danger;

        default:
            return COLORS.muted;
    }
}

function DetailItem({ label, value }) {
    return (
        <View style={styles.detailItem}>
            <BodyText style={styles.detailLabel}>
                {label}
            </BodyText>

            <BodyText style={styles.detailValue}>
                {value === null || value === undefined || value === ""
                    ? "—"
                    : String(value)}
            </BodyText>
        </View>
    );
}

function DetailSection({ title, children }) {
    return (
        <Card style={styles.sectionCard}>
            <BodyText style={styles.sectionTitle}>
                {title}
            </BodyText>

            {children}
        </Card>
    );
}

export default function MpesaTransactionDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const transactionId = Array.isArray(id) ? id[0] : id;

    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [querying, setQuerying] = useState(false);
    const [error, setError] = useState("");

    const loadTransaction = useCallback(async (showLoader = true) => {
        if (!transactionId) {
            setError("Transaction ID is missing.");
            setLoading(false);
            return;
        }

        try {
            if (showLoader) {
                setLoading(true);
            }

            setError("");

            const response = await mpesaApi.getTransaction(transactionId);

            setTransaction(response?.data || response);
        } catch (err) {
            console.error(
                "Failed to load M-Pesa transaction:",
                err
            );

            setError(
                err?.message || "Failed to load transaction details."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [transactionId]);

    useEffect(() => {
        loadTransaction();
    }, [loadTransaction]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadTransaction(false);
    };

    const handleQueryStatus = async () => {
        if (!transaction?.id || querying) return;

        try {
            setQuerying(true);
            setError("");

            await mpesaApi.queryTransaction(transaction.id);

            await loadTransaction(false);
        } catch (err) {
            console.error(
                "Failed to query M-Pesa transaction:",
                err
            );

            setError(
                err?.message || "Failed to query transaction status."
            );
        } finally {
            setQuerying(false);
        }
    };

    const handleRetry = () => {
        loadTransaction();
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator
                    size="large"
                    color={COLORS.primary}
                />

                <BodyText style={styles.loadingText}>
                    Loading transaction details...
                </BodyText>
            </View>
        );
    }

    if (error && !transaction) {
        return (
            <View style={styles.centerContainer}>
                <BodyText style={styles.errorText}>
                    {error}
                </BodyText>

                <Pressable
                    style={styles.primaryButton}
                    onPress={handleRetry}
                >
                    <BodyText style={styles.primaryButtonText}>
                        Try Again
                    </BodyText>
                </Pressable>

                <Pressable
                    style={styles.backButton}
                    onPress={() => router.back()}
                >
                    <BodyText style={styles.backButtonText}>
                        Go Back
                    </BodyText>
                </Pressable>
            </View>
        );
    }

    if (!transaction) return null;

    const status = String(
        transaction.status || "unknown"
    ).toLowerCase();

    const isPending = PENDING_STATUSES.includes(status);

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={COLORS.primary}
                        colors={[COLORS.primary]}
                    />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <Pressable
                        onPress={() => router.back()}
                        style={styles.backLink}
                    >
                        <BodyText style={styles.backLinkText}>
                            ← Back to transactions
                        </BodyText>
                    </Pressable>

                    <BodyText style={styles.pageTitle}>
                        Transaction Details
                    </BodyText>

                    <BodyText style={styles.pageSubtitle}>
                        View M-Pesa transaction information and status.
                    </BodyText>
                </View>

                {/* Header Actions */}
                <View style={styles.actions}>
                    <Pressable
                        style={styles.secondaryButton}
                        onPress={handleRefresh}
                        disabled={refreshing}
                    >
                        <BodyText style={styles.secondaryButtonText}>
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </BodyText>
                    </Pressable>

                    {isPending && (
                        <Pressable
                            style={[
                                styles.primaryButton,
                                querying && styles.disabledButton,
                            ]}
                            onPress={handleQueryStatus}
                            disabled={querying}
                        >
                            {querying ? (
                                <ActivityIndicator
                                    size="small"
                                    color={COLORS.surface}
                                />
                            ) : (
                                <BodyText style={styles.primaryButtonText}>
                                    Query M-Pesa
                                </BodyText>
                            )}
                        </Pressable>
                    )}
                </View>

                {error ? (
                    <View style={styles.inlineError}>
                        <BodyText style={styles.inlineErrorText}>
                            {error}
                        </BodyText>
                    </View>
                ) : null}

                {/* Transaction Summary */}
                <Card style={styles.summaryCard}>
                    <View style={styles.summaryContent}>
                        <BodyText style={styles.summaryLabel}>
                            Transaction Amount
                        </BodyText>

                        <BodyText style={styles.amount}>
                            {formatAmount(transaction.amount)}
                        </BodyText>

                        <BodyText style={styles.phoneNumber}>
                            {transaction.phone_number || "—"}
                        </BodyText>
                    </View>

                    <View
                        style={[
                            styles.statusBadge,
                            {
                                backgroundColor:
                                    `${getStatusColor(status)}18`,
                            },
                        ]}
                    >
                        <View
                            style={[
                                styles.statusDot,
                                {
                                    backgroundColor:
                                        getStatusColor(status),
                                },
                            ]}
                        />

                        <BodyText
                            style={[
                                styles.statusText,
                                {
                                    color: getStatusColor(status),
                                },
                            ]}
                        >
                            {getStatusLabel(status)}
                        </BodyText>
                    </View>
                </Card>

                {/* Customer Information */}
                <DetailSection title="Customer Information">
                    <DetailItem
                        label="Phone Number"
                        value={transaction.phone_number}
                    />

                    <DetailItem
                        label="Customer Name"
                        value={transaction.customer_name}
                    />

                    <DetailItem
                        label="Account Reference"
                        value={transaction.account_reference}
                    />
                </DetailSection>

                {/* Payment Information */}
                <DetailSection title="Payment Information">
                    <DetailItem
                        label="Amount"
                        value={formatAmount(transaction.amount)}
                    />

                    <DetailItem
                        label="Transaction Type"
                        value={transaction.transaction_type}
                    />

                    <DetailItem
                        label="M-Pesa Receipt Number"
                        value={transaction.mpesa_receipt_number}
                    />

                    <DetailItem
                        label="Checkout Request ID"
                        value={transaction.checkout_request_id}
                    />

                    <DetailItem
                        label="Merchant Request ID"
                        value={transaction.merchant_request_id}
                    />
                </DetailSection>

                {/* Timeline */}
                <DetailSection title="Transaction Timeline">
                    <DetailItem
                        label="Created At"
                        value={formatDate(transaction.created_at)}
                    />

                    <DetailItem
                        label="Updated At"
                        value={formatDate(transaction.updated_at)}
                    />

                    <DetailItem
                        label="Completed At"
                        value={formatDate(transaction.completed_at)}
                    />
                </DetailSection>

                {/* System Information */}
                <DetailSection title="System Information">
                    <DetailItem
                        label="Transaction ID"
                        value={transaction.id}
                    />

                    <DetailItem
                        label="Idempotency Key"
                        value={transaction.idempotency_key}
                    />

                    <DetailItem
                        label="Environment"
                        value={transaction.environment}
                    />

                    <DetailItem
                        label="Status"
                        value={getStatusLabel(status)}
                    />
                </DetailSection>

                {/* M-Pesa Response */}
                {(transaction.result_code ||
                    transaction.result_description) && (
                    <DetailSection title="M-Pesa Response">
                        <DetailItem
                            label="Result Code"
                            value={transaction.result_code}
                        />

                        <DetailItem
                            label="Result Description"
                            value={transaction.result_description}
                        />
                    </DetailSection>
                )}

                {/* Failure Information */}
                {transaction.failure_reason ? (
                    <Card style={styles.failureCard}>
                        <BodyText style={styles.failureTitle}>
                            Failure Information
                        </BodyText>

                        <BodyText style={styles.failureText}>
                            {transaction.failure_reason}
                        </BodyText>
                    </Card>
                ) : null}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },

    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },

    centerContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
    },

    loadingText: {
        marginTop: 12,
        color: COLORS.muted,
        fontSize: 14,
    },

    header: {
        marginBottom: 16,
    },

    backLink: {
        marginBottom: 18,
        alignSelf: "flex-start",
    },

    backLinkText: {
        color: COLORS.secondary,
        fontSize: 13,
        fontWeight: "600",
    },

    pageTitle: {
        fontSize: 23,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 5,
    },

    pageSubtitle: {
        color: COLORS.muted,
        fontSize: 13,
    },

    actions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 16,
    },

    primaryButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 16,
        paddingVertical: 11,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        minHeight: 42,
    },

    primaryButtonText: {
        color: COLORS.surface,
        fontSize: 13,
        fontWeight: "600",
    },

    secondaryButton: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        minHeight: 42,
        justifyContent: "center",
    },

    secondaryButtonText: {
        color: COLORS.text,
        fontSize: 13,
        fontWeight: "600",
    },

    disabledButton: {
        opacity: 0.6,
    },

    summaryCard: {
        padding: 18,
        marginBottom: 16,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
    },

    summaryContent: {
        flex: 1,
    },

    summaryLabel: {
        fontSize: 12,
        color: COLORS.muted,
    },

    amount: {
        fontSize: 25,
        fontWeight: "700",
        color: COLORS.text,
        marginVertical: 6,
    },

    phoneNumber: {
        color: COLORS.muted,
        fontSize: 13,
    },

    statusBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 20,
    },

    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        marginRight: 6,
    },

    statusText: {
        fontSize: 11,
        fontWeight: "600",
    },

    sectionCard: {
        padding: 16,
        marginBottom: 14,
    },

    sectionTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 12,
    },

    detailItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        gap: 12,
    },

    detailLabel: {
        flex: 1,
        color: COLORS.muted,
        fontSize: 12,
    },

    detailValue: {
        flex: 1,
        color: COLORS.text,
        fontSize: 12,
        fontWeight: "500",
        textAlign: "right",
    },

    inlineError: {
        backgroundColor: "#FCE8E6",
        padding: 12,
        borderRadius: 8,
        marginBottom: 14,
    },

    inlineErrorText: {
        color: COLORS.danger,
        fontSize: 12,
    },

    errorText: {
        color: COLORS.danger,
        fontSize: 14,
        textAlign: "center",
        marginBottom: 16,
    },

    backButton: {
        marginTop: 12,
        padding: 10,
    },

    backButtonText: {
        color: COLORS.secondary,
        fontWeight: "600",
    },

    failureCard: {
        padding: 16,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: "#F3C6C4",
    },

    failureTitle: {
        color: COLORS.danger,
        fontWeight: "700",
        fontSize: 14,
        marginBottom: 8,
    },

    failureText: {
        color: COLORS.danger,
        fontSize: 13,
    },
});
