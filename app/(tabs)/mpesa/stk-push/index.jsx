
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { newUuid } from "../../../../src/db/utils";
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
};

export default function STKPushScreen() {
    const router = useRouter();

    const [accounts, setAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState(null);

    const [phoneNumber, setPhoneNumber] = useState("");
    const [amount, setAmount] = useState("");

    const [loadingAccounts, setLoadingAccounts] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        loadAccounts();
    }, []);

    const loadAccounts = async () => {
        try {
            setLoadingAccounts(true);
            setError("");

            const response = await mpesaApi.getReceivingAccounts();
            const activeAccounts = (response || []).filter(
                account => account.is_active
            );

            setAccounts(activeAccounts);

            const defaultAccount = activeAccounts.find(
                account => account.is_default
            );

            if (defaultAccount) {
                setSelectedAccount(defaultAccount);
            } else if (activeAccounts.length === 1) {
                setSelectedAccount(activeAccounts[0]);
            }
        } catch (err) {
            console.error("Failed to load M-Pesa accounts:", err);
            setError(
                err.response?.data?.detail ||
                "Unable to load your M-Pesa receiving accounts."
            );
        } finally {
            setLoadingAccounts(false);
        }
    };

    const normalizePhoneNumber = (value) => {
        let phone = value.replace(/\s+/g, "").replace(/[-+]/g, "");

        if (phone.startsWith("0")) {
            phone = `254${phone.substring(1)}`;
        } else if (phone.startsWith("7") || phone.startsWith("1")) {
            phone = `254${phone}`;
        }

        return phone;
    };

    const validateForm = () => {
        if (!selectedAccount) {
            Alert.alert("Select account", "Please select an M-Pesa receiving account.");
            return false;
        }

        const normalizedPhone = normalizePhoneNumber(phoneNumber);

        if (!/^254[17]\d{8}$/.test(normalizedPhone)) {
            Alert.alert(
                "Invalid phone number",
                "Enter a valid Kenyan M-Pesa number, e.g. 0712345678."
            );
            return false;
        }

        if (!amount.trim()) {
            Alert.alert("Amount required", "Enter the amount to request.");
            return false;
        }

        const numericAmount = Number(amount);

        if (
            !Number.isFinite(numericAmount) ||
            !Number.isInteger(numericAmount) ||
            numericAmount < 1
        ) {
            Alert.alert(
                "Invalid amount",
                "Enter a valid whole amount in KES. The minimum is KES 1."
            );
            return false;
        }

        return true;
    };

    const handleSTKPush = async () => {
        if (!validateForm()) return;

        Alert.alert(
            "Send M-Pesa request?",
            `Request KES ${Number(amount).toLocaleString()} from ${phoneNumber}?`,
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Send request",
                    onPress: submitSTKPush,
                },
            ]
        );
    };

    const submitSTKPush = async () => {
        try {
            setSubmitting(true);

            const payload = {
                receiving_account: selectedAccount.id,
                phone_number: normalizePhoneNumber(phoneNumber),
                amount: Number(amount),
                idempotency_key: newUuid(),
            };

            const attempt = await mpesaApi.initiateSTKPush(payload);

            Alert.alert(
                "Request submitted",
                attempt.status === "pending"
                    ? "The M-Pesa prompt has been submitted. Ask the customer to check their phone and enter their PIN."
                    : `Request status: ${attempt.status}. Check the transaction details for more information.`,
                [
                    {
                        text: "View transaction",
                        onPress: () => {
                            if (attempt.id) {
                                router.push(`/mpesa/transactions/${attempt.id}`);
                            } else {
                                router.push("/mpesa/transactions");
                            }
                        },
                    },
                    {
                        text: "Done",
                        onPress: () => router.back(),
                    },
                ]
            );

            setPhoneNumber("");
            setAmount("");
        } catch (err) {
            console.error("STK Push failed:", err);

            const message =
                err.response?.data?.detail ||
                err.response?.data?.error ||
                err.response?.data?.phone_number?.[0] ||
                err.response?.data?.amount?.[0] ||
                "Unable to initiate the M-Pesa request. Please try again.";

            Alert.alert("STK Push failed", message);
        } finally {
            setSubmitting(false);
        }
    };

    const formatAccountName = (account) => {
        if (account.account_type === "till") {
            return `Till: ${account.till_number}`;
        }

        return `Paybill: ${account.shortcode} · Account: ${account.account_number}`;
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <Pressable onPress={() => router.back()}>
                        <Text style={styles.backText}>‹ Back</Text>
                    </Pressable>

                    <Text style={styles.title}>STK Push</Text>
                    <Text style={styles.subtitle}>
                        Request payment directly from a customer's M-Pesa account.
                    </Text>
                </View>

                <View style={styles.infoBox}>
                    <Text style={styles.infoTitle}>How it works</Text>
                    <Text style={styles.infoText}>
                        Enter the customer's phone number and amount. They will
                        receive an M-Pesa prompt on their phone to authorize payment.
                    </Text>
                </View>

                {/* Receiving account */}
                <View style={styles.section}>
                    <Text style={styles.label}>Receiving account</Text>

                    {loadingAccounts ? (
                        <ActivityIndicator color={COLORS.secondary} />
                    ) : accounts.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Text style={styles.emptyText}>
                                No active receiving accounts found.
                            </Text>

                            <Pressable
                                style={styles.secondaryButton}
                                onPress={() => router.push("/mpesa/settings")}
                            >
                                <Text style={styles.secondaryButtonText}>
                                    Configure M-Pesa
                                </Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.accountList}>
                            {accounts.map(account => {
                                const selected = selectedAccount?.id === account.id;

                                return (
                                    <Pressable
                                        key={account.id}
                                        style={[
                                            styles.accountCard,
                                            selected && styles.selectedAccount,
                                        ]}
                                        onPress={() => setSelectedAccount(account)}
                                    >
                                        <View style={styles.accountRadio}>
                                            {selected && (
                                                <View style={styles.accountRadioInner} />
                                            )}
                                        </View>

                                        <View style={styles.accountDetails}>
                                            <Text style={styles.accountName}>
                                                {account.name}
                                            </Text>
                                            <Text style={styles.accountNumber}>
                                                {formatAccountName(account)}
                                            </Text>

                                            {account.is_default && (
                                                <Text style={styles.defaultLabel}>
                                                    Default account
                                                </Text>
                                            )}
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* Phone number */}
                <View style={styles.section}>
                    <Text style={styles.label}>Customer phone number</Text>

                    <View style={styles.inputContainer}>
                        <Text style={styles.phonePrefix}>+254</Text>
                        <TextInput
                            style={styles.input}
                            value={phoneNumber}
                            onChangeText={setPhoneNumber}
                            placeholder="712345678"
                            placeholderTextColor="#999"
                            keyboardType="phone-pad"
                            maxLength={13}
                        />
                    </View>

                    <Text style={styles.helperText}>
                        Enter a Kenyan M-Pesa number, e.g. 0712345678.
                    </Text>
                </View>

                {/* Amount */}
                <View style={styles.section}>
                    <Text style={styles.label}>Amount to request</Text>

                    <View style={styles.amountContainer}>
                        <Text style={styles.currency}>KES</Text>
                        <TextInput
                            style={styles.amountInput}
                            value={amount}
                            onChangeText={value =>
                                setAmount(value.replace(/[^0-9]/g, ""))
                            }
                            placeholder="0"
                            placeholderTextColor="#999"
                            keyboardType="number-pad"
                        />
                    </View>

                    <Text style={styles.helperText}>
                        Enter the amount in whole Kenyan shillings.
                    </Text>
                </View>

                {/* Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Payment request</Text>

                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryText}>Phone number</Text>
                        <Text style={styles.summaryValue}>
                            {phoneNumber || "—"}
                        </Text>
                    </View>

                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryText}>Amount</Text>
                        <Text style={styles.summaryAmount}>
                            KES {Number(amount || 0).toLocaleString()}
                        </Text>
                    </View>
                </View>

                <Pressable
                    style={[
                        styles.submitButton,
                        (submitting || loadingAccounts || accounts.length === 0) &&
                            styles.disabledButton,
                    ]}
                    onPress={handleSTKPush}
                    disabled={
                        submitting ||
                        loadingAccounts ||
                        accounts.length === 0
                    }
                >
                    {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.submitButtonText}>
                            Send STK Push
                        </Text>
                    )}
                </Pressable>

                <Text style={styles.footerText}>
                    Sending an STK Push does not automatically record a sale
                    or mark an existing payment as paid.
                </Text>
            </ScrollView>
        </KeyboardAvoidingView>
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
    header: {
        marginBottom: 20,
    },
    backText: {
        color: COLORS.secondary,
        fontSize: 16,
        fontWeight: "600",
        marginBottom: 18,
    },
    title: {
        fontSize: 25,
        fontWeight: "700",
        color: COLORS.text,
    },
    subtitle: {
        color: COLORS.muted,
        fontSize: 14,
        marginTop: 6,
        lineHeight: 21,
    },
    infoBox: {
        backgroundColor: COLORS.accent,
        padding: 15,
        borderRadius: 12,
        marginBottom: 22,
    },
    infoTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 5,
    },
    infoText: {
        fontSize: 13,
        color: COLORS.text,
        lineHeight: 20,
    },
    section: {
        marginBottom: 22,
    },
    label: {
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 10,
    },
    accountList: {
        gap: 10,
    },
    accountCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 14,
    },
    selectedAccount: {
        borderColor: COLORS.secondary,
        borderWidth: 2,
    },
    accountRadio: {
        height: 20,
        width: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: COLORS.secondary,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    accountRadioInner: {
        height: 10,
        width: 10,
        borderRadius: 5,
        backgroundColor: COLORS.secondary,
    },
    accountDetails: {
        flex: 1,
    },
    accountName: {
        fontSize: 14,
        fontWeight: "700",
        color: COLORS.text,
    },
    accountNumber: {
        fontSize: 12,
        color: COLORS.muted,
        marginTop: 4,
    },
    defaultLabel: {
        color: COLORS.secondary,
        fontSize: 11,
        fontWeight: "600",
        marginTop: 5,
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        height: 52,
    },
    phonePrefix: {
        color: COLORS.text,
        fontSize: 15,
        fontWeight: "600",
        marginRight: 10,
    },
    input: {
        flex: 1,
        color: COLORS.text,
        fontSize: 16,
        height: "100%",
    },
    amountContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        height: 58,
    },
    currency: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.secondary,
        marginRight: 12,
    },
    amountInput: {
        flex: 1,
        fontSize: 22,
        fontWeight: "700",
        color: COLORS.text,
        height: "100%",
    },
    helperText: {
        fontSize: 12,
        color: COLORS.muted,
        marginTop: 7,
    },
    summaryCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 15,
        marginBottom: 20,
    },
    summaryLabel: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 12,
    },
    summaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 8,
    },
    summaryText: {
        color: COLORS.muted,
        fontSize: 13,
    },
    summaryValue: {
        color: COLORS.text,
        fontSize: 13,
        fontWeight: "600",
    },
    summaryAmount: {
        color: COLORS.secondary,
        fontSize: 17,
        fontWeight: "700",
    },
    submitButton: {
        height: 54,
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
    },
    disabledButton: {
        opacity: 0.6,
    },
    submitButtonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "700",
    },
    footerText: {
        color: COLORS.muted,
        fontSize: 12,
        textAlign: "center",
        lineHeight: 18,
        marginTop: 14,
    },
    emptyBox: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 16,
    },
    emptyText: {
        color: COLORS.muted,
        fontSize: 13,
        marginBottom: 12,
    },
    secondaryButton: {
        backgroundColor: COLORS.secondary,
        padding: 12,
        borderRadius: 8,
        alignItems: "center",
    },
    secondaryButtonText: {
        color: "#FFFFFF",
        fontWeight: "600",
    },
});
