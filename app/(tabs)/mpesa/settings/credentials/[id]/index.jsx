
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
import {
    useFocusEffect,
    useLocalSearchParams,
    useRouter,
} from "expo-router";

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

export default function EditDarajaCredentials() {
    const router = useRouter();
    const { id } = useLocalSearchParams();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [name, setName] = useState("");
    const [environment, setEnvironment] = useState("sandbox");
    const [consumerKey, setConsumerKey] = useState("");
    const [consumerSecret, setConsumerSecret] = useState("");
    const [isActive, setIsActive] = useState(true);

    const [showConsumerKey, setShowConsumerKey] = useState(false);
    const [showConsumerSecret, setShowConsumerSecret] = useState(false);

    const loadCredential = useCallback(async () => {
        try {
            setLoading(true);

            const response = await mpesaApi.getCredentials();

            const credentials = Array.isArray(response)
                ? response
                : response?.results || [];

            const item = credentials.find(
                credential => String(credential.id) === String(id)
            );

            if (!item) {
                Alert.alert(
                    "Credentials not found",
                    "These credentials may have been deleted or are no longer available.",
                    [{ text: "Go Back", onPress: () => router.back() }]
                );
                return;
            }

            setName(item.name || "");
            setEnvironment(item.environment || "sandbox");
            setIsActive(Boolean(item.is_active));
        } catch (error) {
            console.error("Failed to load Daraja credentials:", error);

            Alert.alert(
                "Unable to load credentials",
                "Please check your connection and try again."
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useFocusEffect(
        useCallback(() => {
            loadCredential();
        }, [loadCredential])
    );

    const validateForm = () => {
        if (!name.trim()) {
            Alert.alert(
                "Name required",
                "Enter a name for these Daraja credentials."
            );
            return false;
        }

        // Both credentials must be supplied together when replacing them.
        if (Boolean(consumerKey.trim()) !== Boolean(consumerSecret)) {
            Alert.alert(
                "Incomplete API credentials",
                "To replace your API credentials, provide both the Consumer Key and Consumer Secret."
            );
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        if (!validateForm()) return;

        const payload = {
            name: name.trim(),
            environment,
            is_active: isActive,
        };

        // Only send secrets when the user wants to replace them.
        if (consumerKey.trim() && consumerSecret) {
            payload.consumer_key = consumerKey.trim();
            payload.consumer_secret = consumerSecret;
        }

        try {
            setSaving(true);

            await mpesaApi.updateCredential(id, payload);

            Alert.alert(
                "Changes saved",
                "Your Daraja API credentials have been updated successfully.",
                [
                    {
                        text: "Continue",
                        onPress: () => router.back(),
                    },
                ]
            );
        } catch (error) {
            console.error("Failed to update Daraja credentials:", error);

            const data = error?.response?.data;

            const message =
                data?.detail ||
                Object.values(data || {})
                    .flat()
                    .join("\n") ||
                "Unable to update your credentials. Please try again.";

            Alert.alert("Update failed", message);
        } finally {
            setSaving(false);
        }
    };

    const InputField = ({
        label,
        value,
        onChangeText,
        placeholder,
        secureTextEntry = false,
        autoCapitalize = "none",
        helper,
        keyboardType = "default",
    }) => (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>

            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={COLORS.muted}
                secureTextEntry={secureTextEntry}
                autoCapitalize={autoCapitalize}
                autoCorrect={false}
                keyboardType={keyboardType}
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

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                    Loading Daraja credentials...
                </Text>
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
                    <Text style={styles.title}>
                        Edit Daraja Credentials
                    </Text>

                    <Text style={styles.subtitle}>
                        Update the API credentials used to connect ZeniaBiz
                        to Safaricom Daraja.
                    </Text>
                </View>

                {/* Application information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Application Information
                    </Text>

                    <InputField
                        label="Application Name"
                        value={name}
                        onChangeText={setName}
                        placeholder="e.g. ZeniaBiz Test"
                        autoCapitalize="words"
                    />

                    <View style={styles.field}>
                        <Text style={styles.label}>Environment</Text>

                        <View style={styles.environmentContainer}>
                            <Pressable
                                style={[
                                    styles.environmentOption,
                                    environment === "sandbox" &&
                                        styles.environmentOptionActive,
                                ]}
                                onPress={() => setEnvironment("sandbox")}
                            >
                                <Text
                                    style={[
                                        styles.environmentTitle,
                                        environment === "sandbox" &&
                                            styles.environmentTitleActive,
                                    ]}
                                >
                                    Sandbox
                                </Text>

                                <Text style={styles.environmentDescription}>
                                    Testing environment
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.environmentOption,
                                    environment === "production" &&
                                        styles.environmentOptionActive,
                                ]}
                                onPress={() => setEnvironment("production")}
                            >
                                <Text
                                    style={[
                                        styles.environmentTitle,
                                        environment === "production" &&
                                            styles.environmentTitleActive,
                                    ]}
                                >
                                    Production
                                </Text>

                                <Text style={styles.environmentDescription}>
                                    Live transactions
                                </Text>
                            </Pressable>
                        </View>

                        {environment === "production" && (
                            <View style={styles.warningBox}>
                                <Text style={styles.warningTitle}>
                                    Production environment
                                </Text>

                                <Text style={styles.warningDescription}>
                                    These credentials will connect to live
                                    Safaricom services. Ensure that your
                                    application has been approved for production.
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* API credentials */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        API Credentials
                    </Text>

                    <Text style={styles.sectionDescription}>
                        Your existing credentials are not displayed for
                        security reasons. Leave both fields blank to retain
                        your current credentials.
                    </Text>

                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Replace Consumer Key
                        </Text>

                        <View style={styles.secretContainer}>
                            <TextInput
                                style={styles.secretInput}
                                value={consumerKey}
                                onChangeText={setConsumerKey}
                                placeholder="Enter new Consumer Key"
                                placeholderTextColor={COLORS.muted}
                                secureTextEntry={!showConsumerKey}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />

                            <Pressable
                                onPress={() =>
                                    setShowConsumerKey(!showConsumerKey)
                                }
                            >
                                <Text style={styles.showPassword}>
                                    {showConsumerKey ? "Hide" : "Show"}
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Replace Consumer Secret
                        </Text>

                        <View style={styles.secretContainer}>
                            <TextInput
                                style={styles.secretInput}
                                value={consumerSecret}
                                onChangeText={setConsumerSecret}
                                placeholder="Enter new Consumer Secret"
                                placeholderTextColor={COLORS.muted}
                                secureTextEntry={!showConsumerSecret}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />

                            <Pressable
                                onPress={() =>
                                    setShowConsumerSecret(!showConsumerSecret)
                                }
                            >
                                <Text style={styles.showPassword}>
                                    {showConsumerSecret ? "Hide" : "Show"}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>

                {/* Status */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Application Status
                    </Text>

                    <ToggleRow
                        title="Active Credentials"
                        description="Allow these credentials to be used for M-Pesa operations."
                        value={isActive}
                        onValueChange={setIsActive}
                    />
                </View>

                <View style={styles.securityNote}>
                    <Text style={styles.securityTitle}>
                        Protect Your API Credentials
                    </Text>

                    <Text style={styles.securityDescription}>
                        Consumer keys and secrets are sensitive API credentials.
                        ZeniaBiz encrypts them before storage and never returns
                        them to the mobile application.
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
                            Save Changes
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
        marginBottom: 16,
    },
    sectionDescription: {
        fontSize: 12,
        lineHeight: 19,
        color: COLORS.muted,
        marginTop: -7,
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
    environmentContainer: {
        flexDirection: "row",
        gap: 10,
    },
    environmentOption: {
        flex: 1,
        padding: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
    },
    environmentOptionActive: {
        borderColor: COLORS.secondary,
        backgroundColor: "#EAF4F3",
    },
    environmentTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 5,
    },
    environmentTitleActive: {
        color: COLORS.secondary,
    },
    environmentDescription: {
        fontSize: 11,
        color: COLORS.muted,
    },
    warningBox: {
        marginTop: 13,
        backgroundColor: COLORS.accent,
        padding: 13,
        borderRadius: 9,
    },
    warningTitle: {
        fontSize: 13,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: 5,
    },
    warningDescription: {
        fontSize: 12,
        lineHeight: 18,
        color: COLORS.text,
    },
    secretContainer: {
        minHeight: 50,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 9,
        paddingHorizontal: 13,
        flexDirection: "row",
        alignItems: "center",
    },
    secretInput: {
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
});
