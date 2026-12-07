
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { BodyText, SecondaryText } from "../../../../../src/components/ThemeProvider/components";
import { useThemeStyles } from "../../../../../src/hooks/useThemeStyles";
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
    danger: "#D9534F",
};

export default function AddReceivingAccount() {
    const router = useRouter();
    const { globalStyles } = useThemeStyles()
    const [credentials, setCredentials] = useState([]);
    const [loadingCredentials, setLoadingCredentials] = useState(true);
    const [saving, setSaving] = useState(false);

    const [credential, setCredential] = useState("");
    const [credentialModalVisible, setCredentialModalVisible] = useState(false);

    const [name, setName] = useState("");
    const [accountType, setAccountType] = useState("till");
    const [shortcode, setShortcode] = useState("");
    const [tillNumber, setTillNumber] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [passkey, setPasskey] = useState("");

    const [isDefault, setIsDefault] = useState(false);
    const [isActive, setIsActive] = useState(true);
    const [showPasskey, setShowPasskey] = useState(false);

    useEffect(() => {
        loadCredentials();
    }, []);

    const loadCredentials = async () => {
        try {
            setLoadingCredentials(true);

            const response = await mpesaApi.getCredentials();
            const activeCredentials = response.filter(
                item => item.is_active
            );

            setCredentials(activeCredentials);

            if (activeCredentials.length === 1) {
                setCredential(activeCredentials[0].id);
            }
        } catch (error) {
            console.error("Failed to load M-Pesa credentials:", error);

            Alert.alert(
                "Unable to load credentials",
                "Please try again."
            );
        } finally {
            setLoadingCredentials(false);
        }
    };

    const selectedCredential = credentials.find(
        item => item.id === credential
    );

    const handleAccountTypeChange = type => {
        setAccountType(type);

        // Clear fields that do not apply to the selected account type.
        setTillNumber("");
        setAccountNumber("");
    };

    const validateForm = () => {
        if (!credential) {
            Alert.alert(
                "Daraja credentials required",
                "Please select the API credentials to use."
            );
            return false;
        }

        if (!name.trim()) {
            Alert.alert("Account name required", "Enter a name for this account.");
            return false;
        }

        if (!shortcode.trim()) {
            Alert.alert(
                "Business shortcode required",
                "Enter your M-Pesa business shortcode."
            );
            return false;
        }

        if (!/^\d+$/.test(shortcode.trim())) {
            Alert.alert(
                "Invalid shortcode",
                "The shortcode should contain digits only."
            );
            return false;
        }

        if (accountType === "till" && !tillNumber.trim()) {
            Alert.alert(
                "Till number required",
                "Enter your Buy Goods Till number."
            );
            return false;
        }

        if (accountType === "paybill" && !accountNumber.trim()) {
            Alert.alert(
                "Account number required",
                "Enter the Paybill account number."
            );
            return false;
        }

        if (!passkey.trim()) {
            Alert.alert(
                "Passkey required",
                "Enter the Lipa na M-Pesa passkey."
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
            passkey,
            is_default: isDefault,
            is_active: isActive,
        };

        try {
            setSaving(true);

            await mpesaApi.createReceivingAccount(payload);

            Alert.alert(
                "Account added",
                "Your M-Pesa receiving account has been configured successfully.",
                [
                    {
                        text: "Continue",
                        onPress: () => router.back(),
                    },
                ]
            );
        } catch (error) {
            console.error("Failed to create receiving account:", error);

            const data = error?.response?.data;
            const message =
                data?.detail ||
                Object.values(data || {})
                    .flat()
                    .join("\n") ||
                "We couldn't save your receiving account. Please check your details and try again.";

            Alert.alert("Unable to save account", message);
        } finally {
            setSaving(false);
        }
    };

    const InputField = ({
        label,
        value,
        onChangeText,
        placeholder,
        keyboardType = "default",
        secureTextEntry = false,
        autoCapitalize = "none",
        helper,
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
                secureTextEntry={secureTextEntry}
                autoCapitalize={autoCapitalize}
                autoCorrect={false}
            />

            {helper ? (
                <Text style={styles.helper}>{helper}</Text>
            ) : null}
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

    if (loadingCredentials) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                    Loading Daraja credentials...
                </Text>
            </View>
        );
    }

    if (credentials.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>
                    No active Daraja credentials
                </Text>

                <Text style={styles.emptyDescription}>
                    You need to configure your Safaricom Daraja API credentials
                    before adding a receiving account.
                </Text>

                <Pressable
                    style={styles.primaryButton}
                    onPress={() =>
                        router.push("/mpesa/settings/credentials/add")
                    }
                >
                    <Text style={styles.primaryButtonText}>
                        Add Daraja Credentials
                    </Text>
                </Pressable>

                <Pressable
                    style={styles.cancelButton}
                    onPress={() => router.back()}
                >
                    <Text style={styles.cancelButtonText}>Go Back</Text>
                </Pressable>
            </View>
        );
    }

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
                    <Text style={styles.title}>Add Receiving Account</Text>
                    <Text style={styles.subtitle}>
                        Configure the Till or Paybill account that will receive
                        M-Pesa payments through ZeniaBiz.
                    </Text>
                </View>

                {/* Daraja credentials */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        API Configuration
                    </Text>

                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Daraja API Credentials *
                        </Text>

                        <Pressable
                            style={styles.selectInput}
                            onPress={() => setCredentialModalVisible(true)}
                        >
                            <View>
                                <Text style={[
                                    styles.selectText,
                                    !selectedCredential && styles.placeholder,
                                ]}>
                                    {selectedCredential
                                        ? selectedCredential.name
                                        : "Select credentials"}
                                </Text>

                                {selectedCredential && (
                                    <Text style={styles.selectSubtext}>
                                        {selectedCredential.environment?.toUpperCase()}
                                    </Text>
                                )}
                            </View>

                            <Text style={styles.dropdownIcon}>⌄</Text>
                        </Pressable>

                        <Text style={styles.helper}>
                            Select the Daraja application associated with
                            this receiving account.
                        </Text>
                    </View>
                </View>

                {/* Account information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Account Information
                    </Text>

                    <InputField
                        label="Account Name *"
                        value={name}
                        onChangeText={setName}
                        placeholder="e.g. Main Business Till"
                        autoCapitalize="words"
                    />

                    <View style={styles.field}>
                        <Text style={styles.label}>Account Type *</Text>

                        <View style={styles.typeContainer}>
                            <Pressable
                                style={[
                                    styles.typeOption,
                                    accountType === "till" &&
                                        styles.typeOptionActive,
                                ]}
                                onPress={() => handleAccountTypeChange("till")}
                            >
                                <Text style={[
                                    styles.typeTitle,
                                    accountType === "till" &&
                                        styles.typeTitleActive,
                                ]}>
                                    Till Number
                                </Text>

                                <Text style={[
                                    styles.typeDescription,
                                    accountType === "till" &&
                                        styles.typeDescriptionActive,
                                ]}>
                                    Buy Goods
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.typeOption,
                                    accountType === "paybill" &&
                                        styles.typeOptionActive,
                                ]}
                                onPress={() => handleAccountTypeChange("paybill")}
                            >
                                <Text style={[
                                    styles.typeTitle,
                                    accountType === "paybill" &&
                                        styles.typeTitleActive,
                                ]}>
                                    Paybill
                                </Text>

                                <Text style={[
                                    styles.typeDescription,
                                    accountType === "paybill" &&
                                        styles.typeDescriptionActive,
                                ]}>
                                    Business Paybill
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    <InputField
                        label="Business Shortcode *"
                        value={shortcode}
                        onChangeText={setShortcode}
                        placeholder="e.g. 174379"
                        keyboardType="numeric"
                        helper="The shortcode configured in your Daraja application."
                    />

                    {accountType === "till" ? (
                        <InputField
                            label="Till Number *"
                            value={tillNumber}
                            onChangeText={setTillNumber}
                            placeholder="Enter your Buy Goods Till number"
                            keyboardType="numeric"
                        />
                    ) : (
                        <InputField
                            label="Paybill Account Number *"
                            value={accountNumber}
                            onChangeText={setAccountNumber}
                            placeholder="Enter your Paybill account number"
                            helper="The account number used for this business."
                        />
                    )}
                </View>

                {/* Passkey */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Lipa na M-Pesa Configuration
                    </Text>

                    <View style={styles.field}>
                        <Text style={styles.label}>Passkey *</Text>

                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={styles.passwordInput}
                                value={passkey}
                                onChangeText={setPasskey}
                                placeholder="Enter your Lipa na M-Pesa passkey"
                                placeholderTextColor={COLORS.muted}
                                secureTextEntry={!showPasskey}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />

                            <Pressable
                                onPress={() => setShowPasskey(!showPasskey)}
                            >
                                <Text style={styles.showPassword}>
                                    {showPasskey ? "Hide" : "Show"}
                                </Text>
                            </Pressable>
                        </View>

                        <Text style={styles.helper}>
                            Your passkey is encrypted and stored securely
                            by ZeniaBiz. It will not be displayed after saving.
                        </Text>
                    </View>
                </View>

                {/* Preferences */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Account Preferences
                    </Text>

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
                    <Text style={styles.securityTitle}>
                        Security Notice
                    </Text>

                    <Text style={styles.securityDescription}>
                        Your Daraja passkey is sent securely to the ZeniaBiz
                        backend and encrypted before storage. Never share your
                        API credentials or passkey with anyone.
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
                        <Text style={styles.primaryButtonText}>
                            Save Receiving Account
                        </Text>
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

            {/* Credentials selector */}
            <Modal
                visible={credentialModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setCredentialModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setCredentialModalVisible(false)}
                >
                    <Pressable
                        style={styles.modalContent}
                        onPress={event => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>
                            Select Daraja Credentials
                        </Text>

                        {credentials.map(item => (
                            <Pressable
                                key={item.id}
                                style={[
                                    styles.credentialOption,
                                    credential === item.id &&
                                        styles.credentialOptionActive,
                                ]}
                                onPress={() => {
                                    setCredential(item.id);
                                    setCredentialModalVisible(false);
                                }}
                            >
                                <View style={styles.credentialOptionText}>
                                    <Text style={styles.credentialName}>
                                        {item.name}
                                    </Text>
                                    <Text style={styles.credentialEnvironment}>
                                        {item.environment?.toUpperCase()}
                                    </Text>
                                </View>

                                {credential === item.id && (
                                    <Text style={styles.selectedMark}>✓</Text>
                                )}
                            </Pressable>
                        ))}

                        <Pressable
                            style={styles.modalCloseButton}
                            onPress={() => setCredentialModalVisible(false)}
                        >
                            <Text style={styles.modalCloseText}>Close</Text>
                        </Pressable>
                    </Pressable>
                </Pressable>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    header: {
        marginBottom: 24,
    },
    title: {
        fontSize: 23,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        lineHeight: 21,
        color: COLORS.muted,
    },
    section: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        marginBottom: 18,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 18,
    },
    field: {
        marginBottom: 18,
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.text,
        marginBottom: 8,
    },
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
    helper: {
        fontSize: 12,
        lineHeight: 18,
        color: COLORS.muted,
        marginTop: 7,
    },
    selectInput: {
        minHeight: 54,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    selectText: {
        fontSize: 14,
        color: COLORS.text,
        fontWeight: "500",
    },
    placeholder: {
        color: COLORS.muted,
    },
    selectSubtext: {
        fontSize: 11,
        color: COLORS.secondary,
        marginTop: 3,
    },
    dropdownIcon: {
        fontSize: 22,
        color: COLORS.muted,
    },
    typeContainer: {
        flexDirection: "row",
        gap: 10,
    },
    typeOption: {
        flex: 1,
        padding: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        backgroundColor: COLORS.surface,
    },
    typeOptionActive: {
        borderColor: COLORS.secondary,
        backgroundColor: "#EAF4F3",
    },
    typeTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 5,
    },
    typeTitleActive: {
        color: COLORS.secondary,
    },
    typeDescription: {
        fontSize: 12,
        color: COLORS.muted,
    },
    typeDescriptionActive: {
        color: COLORS.secondary,
    },
    passwordContainer: {
        minHeight: 50,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        flexDirection: "row",
        alignItems: "center",
    },
    passwordInput: {
        flex: 1,
        fontSize: 14,
        color: COLORS.text,
        paddingVertical: 12,
    },
    showPassword: {
        color: COLORS.secondary,
        fontSize: 13,
        fontWeight: "600",
        paddingLeft: 10,
    },
    toggleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 8,
    },
    toggleText: {
        flex: 1,
        paddingRight: 15,
    },
    toggleTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.text,
        marginBottom: 4,
    },
    toggleDescription: {
        fontSize: 12,
        lineHeight: 18,
        color: COLORS.muted,
    },
    toggleDivider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 12,
    },
    securityNote: {
        padding: 15,
        borderRadius: 10,
        backgroundColor: COLORS.accent,
        marginBottom: 20,
    },
    securityTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 6,
    },
    securityDescription: {
        fontSize: 12,
        lineHeight: 19,
        color: COLORS.text,
    },
    primaryButton: {
        minHeight: 52,
        borderRadius: 10,
        backgroundColor: COLORS.primary,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 16,
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },
    disabledButton: {
        opacity: 0.65,
    },
    cancelButton: {
        padding: 15,
        alignItems: "center",
    },
    cancelButtonText: {
        color: COLORS.muted,
        fontSize: 14,
        fontWeight: "600",
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        color: COLORS.muted,
        marginTop: 12,
        fontSize: 13,
    },
    emptyContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: 25,
        justifyContent: "center",
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: COLORS.text,
        textAlign: "center",
        marginBottom: 10,
    },
    emptyDescription: {
        fontSize: 14,
        lineHeight: 21,
        color: COLORS.muted,
        textAlign: "center",
        marginBottom: 25,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        paddingBottom: 30,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 18,
    },
    credentialOption: {
        padding: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        marginBottom: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    credentialOptionActive: {
        borderColor: COLORS.secondary,
        backgroundColor: "#EAF4F3",
    },
    credentialOptionText: {
        flex: 1,
    },
    credentialName: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.text,
    },
    credentialEnvironment: {
        fontSize: 11,
        color: COLORS.muted,
        marginTop: 4,
    },
    selectedMark: {
        color: COLORS.secondary,
        fontSize: 20,
        fontWeight: "700",
    },
    modalCloseButton: {
        padding: 14,
        alignItems: "center",
    },
    modalCloseText: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.secondary,
    },
});
