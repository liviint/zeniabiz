
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { mpesaApi } from "../../../../../../src/services/mpesaApi";

const COLORS = {
    primary: "#FF6B6B",
    secondary: "#2E8B8B",
    accent: "#F4E1D2",
    background: "#FAF9F7",
    surface: "#FFFFFF",
    border: "#DDDDDD",
    text: "#333333",
    muted: "#777777",
    danger: "#D9534F",
};

export default function EditReceivingAccount() {
    const router = useRouter();
    const { id } = useLocalSearchParams();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [credentials, setCredentials] = useState([]);
    const [credential, setCredential] = useState("");

    const [name, setName] = useState("");
    const [accountType, setAccountType] = useState("till");
    const [shortcode, setShortcode] = useState("");
    const [tillNumber, setTillNumber] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [passkey, setPasskey] = useState("");

    const [isDefault, setIsDefault] = useState(false);
    const [isActive, setIsActive] = useState(true);
    const [showPasskey, setShowPasskey] = useState(false);

    const loadAccount = useCallback(async () => {
        try {
            setLoading(true);

            const [accountsResponse, credentialsResponse] = await Promise.all([
                mpesaApi.getReceivingAccounts(),
                mpesaApi.getCredentials(),
            ]);

            const accounts = Array.isArray(accountsResponse)
                ? accountsResponse
                : accountsResponse?.results || [];

            const availableCredentials = Array.isArray(credentialsResponse)
                ? credentialsResponse
                : credentialsResponse?.results || [];

            const account = accounts.find(
                item => String(item.id) === String(id)
            );

            if (!account) {
                Alert.alert(
                    "Account not found",
                    "This receiving account may have been deleted or is no longer available.",
                    [{ text: "Go Back", onPress: () => router.back() }]
                );
                return;
            }

            setCredentials(availableCredentials);
            setCredential(String(account.credential));
            setName(account.name || "");
            setAccountType(account.account_type || "till");
            setShortcode(account.shortcode || "");
            setTillNumber(account.till_number || "");
            setAccountNumber(account.account_number || "");
            setIsDefault(Boolean(account.is_default));
            setIsActive(Boolean(account.is_active));
        } catch (error) {
            console.error("Failed to load receiving account:", error);

            Alert.alert(
                "Unable to load account",
                "Please check your connection and try again."
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useFocusEffect(
        useCallback(() => {
            loadAccount();
        }, [loadAccount])
    );

    const handleAccountTypeChange = type => {
        setAccountType(type);

        if (type === "till") {
            setAccountNumber("");
        } else {
            setTillNumber("");
        }
    };

    const validateForm = () => {
        if (!credential) {
            Alert.alert("Missing credentials", "Select Daraja API credentials.");
            return false;
        }

        if (!name.trim()) {
            Alert.alert("Missing account name", "Enter an account name.");
            return false;
        }

        if (!/^\d+$/.test(shortcode.trim())) {
            Alert.alert(
                "Invalid shortcode",
                "The business shortcode must contain digits only."
            );
            return false;
        }

        if (accountType === "till") {
            if (!tillNumber.trim() || !/^\d+$/.test(tillNumber.trim())) {
                Alert.alert(
                    "Invalid Till number",
                    "Enter a valid Till number containing digits only."
                );
                return false;
            }
        }

        if (accountType === "paybill" && !accountNumber.trim()) {
            Alert.alert(
                "Missing account number",
                "Enter the Paybill account number."
            );
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        if (!validateForm()) return;

        const payload = {
            credential,
            name: name.trim(),
            account_type: accountType,
            shortcode: shortcode.trim(),
            till_number: accountType === "till"
                ? tillNumber.trim()
                : "",
            account_number: accountType === "paybill"
                ? accountNumber.trim()
                : "",
            is_default: isDefault,
            is_active: isActive,
        };

        // Only replace the stored passkey when the user enters a new one.
        if (passkey.length > 0) {
            payload.passkey = passkey;
        }

        try {
            setSaving(true);

            await mpesaApi.updateReceivingAccount(id, payload);

            Alert.alert(
                "Changes saved",
                "Your receiving account has been updated successfully.",
                [{ text: "Continue", onPress: () => router.back() }]
            );
        } catch (error) {
            console.error("Failed to update receiving account:", error);

            const data = error?.response?.data;
            const message =
                data?.detail ||
                Object.values(data || {}).flat().join("\n") ||
                "Unable to update the receiving account. Please try again.";

            Alert.alert("Update failed", message);
        } finally {
            setSaving(false);
        }
    };

    const selectedCredential = credentials.find(
        item => String(item.id) === String(credential)
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading account...</Text>
            </View>
        );
    }

    const InputField = ({
        label,
        value,
        onChangeText,
        placeholder,
        keyboardType = "default",
        helper,
        autoCapitalize = "none",
    }) => (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={COLORS.muted}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                autoCorrect={false}
            />
            {helper ? <Text style={styles.helper}>{helper}</Text> : null}
        </View>
    );

    const ToggleRow = ({ title, description, value, onValueChange }) => (
        <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
                <Text style={styles.toggleTitle}>{title}</Text>
                <Text style={styles.toggleDescription}>{description}</Text>
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{
                    false: COLORS.border,
                    true: COLORS.secondary,
                }}
                thumbColor={COLORS.surface}
            />
        </View>
    );

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <Text style={styles.title}>Edit Receiving Account</Text>
                    <Text style={styles.subtitle}>
                        Update your M-Pesa account configuration and preferences.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>API Configuration</Text>

                    <View style={styles.field}>
                        <Text style={styles.label}>Daraja Credentials</Text>

                        <View style={styles.readOnlyField}>
                            <Text style={styles.readOnlyText}>
                                {selectedCredential?.name || "Selected credentials"}
                            </Text>
                            <Text style={styles.environmentText}>
                                {selectedCredential?.environment?.toUpperCase() || ""}
                            </Text>
                        </View>

                        <Text style={styles.helper}>
                            Select a different Daraja application by changing
                            the credentials in your account configuration.
                        </Text>
                    </View>

                    {credentials.length > 1 && (
                        <View style={styles.field}>
                            <Text style={styles.label}>Change Credentials</Text>
                            {credentials.map(item => (
                                <Pressable
                                    key={item.id}
                                    style={[
                                        styles.credentialOption,
                                        String(item.id) === String(credential) &&
                                            styles.credentialOptionActive,
                                    ]}
                                    onPress={() => setCredential(String(item.id))}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.credentialName}>
                                            {item.name}
                                        </Text>
                                        <Text style={styles.environmentText}>
                                            {item.environment?.toUpperCase()}
                                        </Text>
                                    </View>
                                    {String(item.id) === String(credential) && (
                                        <Text style={styles.selectedMark}>✓</Text>
                                    )}
                                </Pressable>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account Information</Text>

                    <InputField
                        label="Account Name"
                        value={name}
                        onChangeText={setName}
                        placeholder="e.g. Main Business Till"
                        autoCapitalize="words"
                    />

                    <View style={styles.field}>
                        <Text style={styles.label}>Account Type</Text>
                        <View style={styles.typeContainer}>
                            {[
                                { value: "till", title: "Till Number", description: "Buy Goods" },
                                { value: "paybill", title: "Paybill", description: "Business Paybill" },
                            ].map(item => (
                                <Pressable
                                    key={item.value}
                                    style={[
                                        styles.typeOption,
                                        accountType === item.value &&
                                            styles.typeOptionActive,
                                    ]}
                                    onPress={() => handleAccountTypeChange(item.value)}
                                >
                                    <Text style={[
                                        styles.typeTitle,
                                        accountType === item.value &&
                                            styles.typeTitleActive,
                                    ]}>
                                        {item.title}
                                    </Text>
                                    <Text style={styles.typeDescription}>
                                        {item.description}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>

                    <InputField
                        label="Business Shortcode"
                        value={shortcode}
                        onChangeText={setShortcode}
                        placeholder="Enter business shortcode"
                        keyboardType="numeric"
                    />

                    {accountType === "till" ? (
                        <InputField
                            label="Till Number"
                            value={tillNumber}
                            onChangeText={setTillNumber}
                            placeholder="Enter Till number"
                            keyboardType="numeric"
                        />
                    ) : (
                        <InputField
                            label="Paybill Account Number"
                            value={accountNumber}
                            onChangeText={setAccountNumber}
                            placeholder="Enter account number"
                        />
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Lipa na M-Pesa Configuration
                    </Text>

                    <Text style={styles.label}>Replace Passkey</Text>

                    <View style={styles.passwordContainer}>
                        <TextInput
                            style={styles.passwordInput}
                            value={passkey}
                            onChangeText={setPasskey}
                            placeholder="Leave blank to keep existing passkey"
                            placeholderTextColor={COLORS.muted}
                            secureTextEntry={!showPasskey}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        <Pressable onPress={() => setShowPasskey(!showPasskey)}>
                            <Text style={styles.showPassword}>
                                {showPasskey ? "Hide" : "Show"}
                            </Text>
                        </Pressable>
                    </View>

                    <Text style={styles.helper}>
                        Your existing passkey is never displayed. Enter a new
                        passkey only if you want to replace it.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account Preferences</Text>

                    <ToggleRow
                        title="Default Receiving Account"
                        description="Use this account by default when initiating STK Push."
                        value={isDefault}
                        onValueChange={setIsDefault}
                    />

                    <View style={styles.toggleDivider} />

                    <ToggleRow
                        title="Active Account"
                        description="Allow this account to be used for M-Pesa transactions."
                        value={isActive}
                        onValueChange={setIsActive}
                    />
                </View>

                <View style={styles.securityNote}>
                    <Text style={styles.securityTitle}>Security Notice</Text>
                    <Text style={styles.securityDescription}>
                        Your passkey is encrypted by the ZeniaBiz backend.
                        It is never returned to the app.
                    </Text>
                </View>

                <Pressable
                    style={[
                        styles.primaryButton,
                        saving && styles.disabledButton,
                    ]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.primaryButtonText}>Save Changes</Text>
                    )}
                </Pressable>

                <Pressable
                    style={styles.cancelButton}
                    onPress={() => router.back()}
                    disabled={saving}
                >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    scrollContent: { padding: 20, paddingBottom: 40 },
    header: { marginBottom: 24 },
    title: { fontSize: 23, fontWeight: "700", color: COLORS.text, marginBottom: 8 },
    subtitle: { fontSize: 14, lineHeight: 21, color: COLORS.muted },
    section: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        marginBottom: 18,
    },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.text, marginBottom: 18 },
    field: { marginBottom: 18 },
    label: { fontSize: 14, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
    input: {
        minHeight: 50,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        fontSize: 14,
        color: COLORS.text,
        backgroundColor: COLORS.surface,
    },
    helper: { fontSize: 12, lineHeight: 18, color: COLORS.muted, marginTop: 7 },
    readOnlyField: {
        minHeight: 54,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        justifyContent: "center",
    },
    readOnlyText: { fontSize: 14, color: COLORS.text, fontWeight: "600" },
    environmentText: { fontSize: 11, color: COLORS.secondary, marginTop: 4 },
    credentialOption: {
        padding: 13,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        marginBottom: 8,
        flexDirection: "row",
        alignItems: "center",
    },
    credentialOptionActive: { borderColor: COLORS.secondary, backgroundColor: "#EAF4F3" },
    credentialName: { fontSize: 14, fontWeight: "600", color: COLORS.text },
    selectedMark: { color: COLORS.secondary, fontSize: 20, fontWeight: "700" },
    typeContainer: { flexDirection: "row", gap: 10 },
    typeOption: {
        flex: 1,
        padding: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
    },
    typeOptionActive: { borderColor: COLORS.secondary, backgroundColor: "#EAF4F3" },
    typeTitle: { fontSize: 14, fontWeight: "700", color: COLORS.text, marginBottom: 5 },
    typeTitleActive: { color: COLORS.secondary },
    typeDescription: { fontSize: 12, color: COLORS.muted },
    passwordContainer: {
        minHeight: 50,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        flexDirection: "row",
        alignItems: "center",
    },
    passwordInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 12 },
    showPassword: { color: COLORS.secondary, fontSize: 13, fontWeight: "600", paddingLeft: 10 },
    toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 },
    toggleText: { flex: 1, paddingRight: 15 },
    toggleTitle: { fontSize: 14, fontWeight: "600", color: COLORS.text, marginBottom: 4 },
    toggleDescription: { fontSize: 12, lineHeight: 18, color: COLORS.muted },
    toggleDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
    securityNote: { padding: 15, borderRadius: 10, backgroundColor: COLORS.accent, marginBottom: 20 },
    securityTitle: { fontSize: 14, fontWeight: "700", color: COLORS.text, marginBottom: 6 },
    securityDescription: { fontSize: 12, lineHeight: 19, color: COLORS.text },
    primaryButton: {
        minHeight: 52,
        borderRadius: 10,
        backgroundColor: COLORS.primary,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 16,
    },
    primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
    disabledButton: { opacity: 0.65 },
    cancelButton: { padding: 15, alignItems: "center" },
    cancelButtonText: { color: COLORS.muted, fontSize: 14, fontWeight: "600" },
    loadingContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: { color: COLORS.muted, marginTop: 12, fontSize: 13 },
});
