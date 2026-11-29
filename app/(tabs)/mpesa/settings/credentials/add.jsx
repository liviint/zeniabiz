
import { useState } from "react";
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
import { useRouter } from "expo-router";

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
    danger: "#D64545",
};

export default function AddDarajaCredentialsScreen() {
    const router = useRouter();

    const [name, setName] = useState("");
    const [consumerKey, setConsumerKey] = useState("");
    const [consumerSecret, setConsumerSecret] = useState("");
    const [environment, setEnvironment] = useState("sandbox");
    const [isActive, setIsActive] = useState(true);

    const [showConsumerKey, setShowConsumerKey] = useState(false);
    const [showConsumerSecret, setShowConsumerSecret] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const validateForm = () => {
        if (!name.trim()) {
            Alert.alert("Name required", "Enter a name for these credentials.");
            return false;
        }

        if (!consumerKey.trim()) {
            Alert.alert("Consumer Key required", "Enter your Daraja Consumer Key.");
            return false;
        }

        if (!consumerSecret) {
            Alert.alert(
                "Consumer Secret required",
                "Enter your Daraja Consumer Secret."
            );
            return false;
        }

        return true;
    };

    const getErrorMessage = (error) => {
        const data = error.response?.data;

        if (typeof data?.detail === "string") return data.detail;
        if (typeof data?.error === "string") return data.error;

        if (data && typeof data === "object") {
            const messages = Object.entries(data)
                .map(([field, errors]) => {
                    const message = Array.isArray(errors)
                        ? errors.join(" ")
                        : String(errors);

                    return `${field}: ${message}`;
                })
                .join("\n");

            if (messages) return messages;
        }

        return "Unable to save Daraja credentials. Please try again.";
    };

    const handleSave = async () => {
        if (!validateForm()) return;

        Alert.alert(
            "Save Daraja credentials?",
            `You are configuring ${environment.toUpperCase()} credentials. Continue?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Save credentials",
                    onPress: submitCredentials,
                },
            ]
        );
    };

    const submitCredentials = async () => {
        try {
            setSubmitting(true);

            await mpesaApi.createCredential({
                name: name.trim(),
                consumer_key: consumerKey,
                consumer_secret: consumerSecret,
                environment,
                is_active: isActive,
            });

            Alert.alert(
                "Credentials saved",
                "Your Daraja API credentials have been saved successfully.",
                [
                    {
                        text: "Done",
                        onPress: () => router.back(),
                    },
                ]
            );
        } catch (error) {
            console.error(
                "Failed to save Daraja credentials:",
                error.response?.status
            );

            Alert.alert("Unable to save credentials", getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    const renderInput = ({
        label,
        value,
        onChangeText,
        placeholder,
        secureTextEntry = false,
        showValue,
        onToggleVisibility,
        autoCapitalize = "none",
    }) => (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>

            <View style={styles.inputWrapper}>
                <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#999999"
                    secureTextEntry={secureTextEntry && !showValue}
                    autoCapitalize={autoCapitalize}
                    autoCorrect={false}
                    editable={!submitting}
                />

                {secureTextEntry && (
                    <Pressable
                        onPress={onToggleVisibility}
                        style={styles.visibilityButton}
                    >
                        <Text style={styles.visibilityText}>
                            {showValue ? "Hide" : "Show"}
                        </Text>
                    </Pressable>
                )}
            </View>
        </View>
    );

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
                    <Pressable
                        onPress={() => router.back()}
                        disabled={submitting}
                    >
                        <Text style={styles.backText}>‹ Back</Text>
                    </Pressable>

                    <Text style={styles.title}>
                        Add Daraja Credentials
                    </Text>

                    <Text style={styles.subtitle}>
                        Connect your Safaricom Daraja application to ZeniaBiz
                        to enable M-Pesa STK Push.
                    </Text>
                </View>

                {/* Application information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Application details
                    </Text>

                    <Text style={styles.sectionDescription}>
                        Give these credentials a recognizable name so you
                        can identify them later.
                    </Text>

                    {renderInput({
                        label: "Configuration name",
                        value: name,
                        onChangeText: setName,
                        placeholder: "e.g. My Business M-Pesa",
                        autoCapitalize: "words",
                    })}
                </View>

                {/* Environment */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Environment
                    </Text>

                    <Text style={styles.sectionDescription}>
                        Choose the Daraja environment associated with
                        these credentials.
                    </Text>

                    <View style={styles.environmentContainer}>
                        <Pressable
                            style={[
                                styles.environmentOption,
                                environment === "sandbox" &&
                                    styles.selectedEnvironment,
                            ]}
                            onPress={() => setEnvironment("sandbox")}
                            disabled={submitting}
                        >
                            <Text
                                style={[
                                    styles.environmentTitle,
                                    environment === "sandbox" &&
                                        styles.selectedEnvironmentText,
                                ]}
                            >
                                Sandbox
                            </Text>

                            <Text
                                style={[
                                    styles.environmentDescription,
                                    environment === "sandbox" &&
                                        styles.selectedEnvironmentText,
                                ]}
                            >
                                For testing
                            </Text>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.environmentOption,
                                environment === "production" &&
                                    styles.selectedEnvironment,
                            ]}
                            onPress={() => setEnvironment("production")}
                            disabled={submitting}
                        >
                            <Text
                                style={[
                                    styles.environmentTitle,
                                    environment === "production" &&
                                        styles.selectedEnvironmentText,
                                ]}
                            >
                                Production
                            </Text>

                            <Text
                                style={[
                                    styles.environmentDescription,
                                    environment === "production" &&
                                        styles.selectedEnvironmentText,
                                ]}
                            >
                                Real payments
                            </Text>
                        </Pressable>
                    </View>

                    {environment === "production" && (
                        <View style={styles.warningBox}>
                            <Text style={styles.warningText}>
                                Production credentials are used for real
                                M-Pesa payment requests. Verify your Daraja
                                application and receiving account before
                                enabling them.
                            </Text>
                        </View>
                    )}
                </View>

                {/* API credentials */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        API credentials
                    </Text>

                    <Text style={styles.sectionDescription}>
                        Copy these values from your Safaricom Daraja
                        application dashboard.
                    </Text>

                    {renderInput({
                        label: "Consumer Key",
                        value: consumerKey,
                        onChangeText: setConsumerKey,
                        placeholder: "Enter Consumer Key",
                        secureTextEntry: true,
                        showValue: showConsumerKey,
                        onToggleVisibility: () =>
                            setShowConsumerKey(previous => !previous),
                    })}

                    {renderInput({
                        label: "Consumer Secret",
                        value: consumerSecret,
                        onChangeText: setConsumerSecret,
                        placeholder: "Enter Consumer Secret",
                        secureTextEntry: true,
                        showValue: showConsumerSecret,
                        onToggleVisibility: () =>
                            setShowConsumerSecret(previous => !previous),
                    })}
                </View>

                {/* Activation */}
                <View style={styles.activationCard}>
                    <View style={styles.activationTextContainer}>
                        <Text style={styles.activationTitle}>
                            Activate credentials
                        </Text>

                        <Text style={styles.activationDescription}>
                            Allow this configuration to be used when
                            processing M-Pesa requests.
                        </Text>
                    </View>

                    <Switch
                        value={isActive}
                        onValueChange={setIsActive}
                        trackColor={{
                            false: COLORS.border,
                            true: COLORS.secondary,
                        }}
                        thumbColor="#FFFFFF"
                        disabled={submitting}
                    />
                </View>

                {/* Security notice */}
                <View style={styles.securityBox}>
                    <Text style={styles.securityTitle}>
                        <Text>🔒 </Text>
                        Your credentials are protected
                    </Text>

                    <Text style={styles.securityDescription}>
                        Your Consumer Key and Consumer Secret are sent
                        securely to ZeniaBiz and encrypted by the backend.
                        They are not displayed again after saving.
                    </Text>
                </View>

                {/* Submit */}
                <Pressable
                    style={[
                        styles.submitButton,
                        submitting && styles.disabledButton,
                    ]}
                    onPress={handleSave}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.submitButtonText}>
                            Save Credentials
                        </Text>
                    )}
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
    content: {
        padding: 18,
        paddingBottom: 40,
    },
    header: {
        marginBottom: 25,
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
        fontSize: 13,
        color: COLORS.muted,
        lineHeight: 20,
        marginTop: 7,
    },
    section: {
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
    },
    sectionDescription: {
        fontSize: 12,
        color: COLORS.muted,
        lineHeight: 19,
        marginTop: 5,
        marginBottom: 16,
    },
    field: {
        marginBottom: 17,
    },
    label: {
        fontSize: 13,
        fontWeight: "600",
        color: COLORS.text,
        marginBottom: 8,
    },
    inputWrapper: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        paddingHorizontal: 13,
    },
    input: {
        flex: 1,
        height: 50,
        fontSize: 14,
        color: COLORS.text,
    },
    visibilityButton: {
        paddingHorizontal: 8,
        paddingVertical: 10,
    },
    visibilityText: {
        color: COLORS.secondary,
        fontSize: 12,
        fontWeight: "700",
    },
    environmentContainer: {
        flexDirection: "row",
        gap: 10,
    },
    environmentOption: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        padding: 14,
    },
    selectedEnvironment: {
        borderColor: COLORS.secondary,
        borderWidth: 2,
        backgroundColor: "#EAF5F4",
    },
    environmentTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: "700",
    },
    environmentDescription: {
        color: COLORS.muted,
        fontSize: 11,
        marginTop: 5,
    },
    selectedEnvironmentText: {
        color: COLORS.secondary,
    },
    warningBox: {
        backgroundColor: COLORS.accent,
        padding: 12,
        borderRadius: 9,
        marginTop: 12,
    },
    warningText: {
        color: COLORS.text,
        fontSize: 12,
        lineHeight: 18,
    },
    activationCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 15,
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 18,
    },
    activationTextContainer: {
        flex: 1,
        paddingRight: 12,
    },
    activationTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: "700",
    },
    activationDescription: {
        color: COLORS.muted,
        fontSize: 11,
        lineHeight: 17,
        marginTop: 4,
    },
    securityBox: {
        backgroundColor: "#EAF5F4",
        borderRadius: 10,
        padding: 14,
        marginBottom: 22,
    },
    securityTitle: {
        color: COLORS.secondary,
        fontSize: 13,
        fontWeight: "700",
        marginBottom: 6,
    },
    securityDescription: {
        color: COLORS.text,
        fontSize: 12,
        lineHeight: 19,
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
        fontSize: 15,
        fontWeight: "700",
    },
});
