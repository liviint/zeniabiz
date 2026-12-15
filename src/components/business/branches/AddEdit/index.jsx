
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
    Alert,
    Keyboard,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { newUuid } from "../../../../db/utils";

import { useThemeStyles } from "../../../../../src/hooks/useThemeStyles";

import {
    BodyText,
    Card,
    FormLabel,
    Input,
} from "../../../../../src/components/ThemeProvider/components";

export default function AddEditBranch() {
    const db = useSQLiteContext();
    const router = useRouter();
    const { globalStyles } = useThemeStyles();

    const { uuid } = useLocalSearchParams();

    const isEditing = Boolean(uuid);

    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(isEditing);

    const [form, setForm] = useState({
        name: "",
        code: "",
        phone: "",
        email: "",
        address: "",
        is_active: 1,
    });

    const [isMain, setIsMain] = useState(false);

    const handleChange = (key, value) => {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const loadBranch = async () => {
        try {
            const branch = await db.getFirstAsync(
                `
                SELECT *
                FROM branches
                WHERE uuid = ?
                    AND deleted_at IS NULL
                LIMIT 1
                `,
                [uuid]
            );

            if (!branch) {
                Alert.alert(
                    "Not Found",
                    "This branch could not be found."
                );

                router.replace("/branches");
                return;
            }

            setForm({
                name: branch.name || "",
                code: branch.code || "",
                phone: branch.phone || "",
                email: branch.email || "",
                address: branch.address || "",
                is_active: Number(branch.is_active),
            });

            setIsMain(Number(branch.is_main) === 1);
        } catch (error) {
            console.error("Failed to load branch:", error);

            Alert.alert(
                "Error",
                "Unable to load branch details."
            );
        } finally {
            setInitialLoading(false);
        }
    };

    useEffect(() => {
        if (uuid) {
            loadBranch();
        }
    }, [uuid]);

    const validateForm = () => {
        if (!form.name.trim()) {
            Alert.alert(
                "Missing Name",
                "Please enter the branch name."
            );
            return false;
        }

        if (!form.code.trim()) {
            Alert.alert(
                "Missing Code",
                "Please enter a branch code."
            );
            return false;
        }

        if (
            form.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ) {
            Alert.alert(
                "Invalid Email",
                "Please enter a valid email address."
            );
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        Keyboard.dismiss();

        if (!validateForm()) return;

        try {
            setLoading(true);

            const name = form.name.trim();
            const code = form.code.trim().toUpperCase();

            const company = await db.getFirstAsync(`
                SELECT company_uuid
                FROM app_session
                LIMIT 1
            `);

            if (!company?.company_uuid) {
                throw new Error("No active company was found.");
            }

            // Check whether the branch code is already in use.
            const existingCode = await db.getFirstAsync(
                `
                SELECT uuid
                FROM branches
                WHERE company = ?
                    AND UPPER(code) = ?
                    AND deleted_at IS NULL
                    AND uuid != ?
                LIMIT 1
                `,
                [
                    company.company_uuid,
                    code,
                    uuid || "",
                ]
            );

            if (existingCode) {
                Alert.alert(
                    "Duplicate Code",
                    "This branch code is already being used by another branch."
                );
                return;
            }

            if (isEditing) {
                await db.runAsync(
                    `
                    UPDATE branches
                    SET
                        name = ?,
                        code = ?,
                        phone = ?,
                        email = ?,
                        address = ?,
                        is_active = ?,
                        updated_at = datetime('now')
                    WHERE uuid = ?
                        AND company = ?
                        AND deleted_at IS NULL
                    `,
                    [
                        name,
                        code,
                        form.phone.trim() || null,
                        form.email.trim() || null,
                        form.address.trim() || null,
                        form.is_active,
                        uuid,
                        company.company_uuid,
                    ]
                );

                Alert.alert(
                    "Updated",
                    "Branch details have been updated."
                );
            } else {
                const branchId = newUuid();

                await db.runAsync(
                    `
                    INSERT INTO branches (
                        uuid,
                        company,
                        name,
                        code,
                        phone,
                        email,
                        address,
                        is_main,
                        is_active
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1)
                    `,
                    [
                        branchId,
                        company.company_uuid,
                        name,
                        code,
                        form.phone.trim() || null,
                        form.email.trim() || null,
                        form.address.trim() || null,
                    ]
                );

                Alert.alert(
                    "Created",
                    "Your new branch has been created."
                );
            }

            if (router.canGoBack()) {
                router.back();
            } else {
                router.replace("/branches");
            }
        } catch (error) {
            console.error("Failed to save branch:", error);

            Alert.alert(
                "Error",
                error?.message || "Failed to save branch."
            );
        } finally {
            setLoading(false);
        }
    };

    if (initialLoading) {
        return (
            <View style={globalStyles.container}>
                <BodyText style={globalStyles.title}>
                    Loading Branch...
                </BodyText>
            </View>
        );
    }

    return (
        <ScrollView
            style={globalStyles.container}
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled"
        >
            <BodyText style={globalStyles.title}>
                {isEditing ? "Edit Branch" : "Add Branch"}
            </BodyText>

            <Card>
                <BodyText style={styles.sectionTitle}>
                    Branch Information
                </BodyText>

                {/* Branch name */}
                <View style={globalStyles.formGroup}>
                    <FormLabel>Branch Name *</FormLabel>

                    <Input
                        placeholder="e.g. Kisii Town Branch"
                        value={form.name}
                        onChangeText={(value) =>
                            handleChange("name", value)
                        }
                    />
                </View>

                {/* Branch code */}
                <View style={globalStyles.formGroup}>
                    <FormLabel>Branch Code *</FormLabel>

                    <Input
                        placeholder="e.g. KISII01"
                        value={form.code}
                        autoCapitalize="characters"
                        onChangeText={(value) =>
                            handleChange(
                                "code",
                                value.toUpperCase()
                            )
                        }
                    />

                    <Text style={styles.helperText}>
                        A unique identifier for this branch.
                    </Text>
                </View>

                {/* Phone */}
                <View style={globalStyles.formGroup}>
                    <FormLabel>Phone Number</FormLabel>

                    <Input
                        placeholder="e.g. 0712345678"
                        value={form.phone}
                        keyboardType="phone-pad"
                        onChangeText={(value) =>
                            handleChange("phone", value)
                        }
                    />
                </View>

                {/* Email */}
                <View style={globalStyles.formGroup}>
                    <FormLabel>Email Address</FormLabel>

                    <Input
                        placeholder="e.g. branch@example.com"
                        value={form.email}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        onChangeText={(value) =>
                            handleChange("email", value)
                        }
                    />
                </View>

                {/* Address */}
                <View style={globalStyles.formGroup}>
                    <FormLabel>Physical Address</FormLabel>

                    <Input
                        placeholder="e.g. Kisii Town"
                        value={form.address}
                        onChangeText={(value) =>
                            handleChange("address", value)
                        }
                    />
                </View>

                {/* Status - edit only */}
                {isEditing && !isMain && (
                    <View style={globalStyles.formGroup}>
                        <FormLabel>Branch Status</FormLabel>

                        <View style={styles.statusOptions}>
                            <TouchableOpacity
                                style={[
                                    styles.statusOption,
                                    form.is_active === 1 &&
                                        styles.selectedStatus,
                                ]}
                                onPress={() =>
                                    handleChange("is_active", 1)
                                }
                            >
                                <Text
                                    style={[
                                        styles.statusOptionText,
                                        form.is_active === 1 &&
                                            styles.selectedStatusText,
                                    ]}
                                >
                                    Active
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[
                                    styles.statusOption,
                                    form.is_active === 0 &&
                                        styles.selectedInactive,
                                ]}
                                onPress={() =>
                                    handleChange("is_active", 0)
                                }
                            >
                                <Text
                                    style={[
                                        styles.statusOptionText,
                                        form.is_active === 0 &&
                                            styles.selectedInactiveText,
                                    ]}
                                >
                                    Inactive
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {isMain && (
                    <View style={styles.mainBranchNotice}>
                        <BodyText style={styles.mainBranchNoticeText}>
                            This is your main branch. Its main-branch
                            status cannot be changed.
                        </BodyText>
                    </View>
                )}

                <TouchableOpacity
                    style={[
                        globalStyles.primaryBtn,
                        loading && styles.disabledButton,
                    ]}
                    onPress={handleSave}
                    disabled={loading}
                >
                    <Text style={globalStyles.primaryBtnText}>
                        {loading
                            ? "Saving..."
                            : isEditing
                                ? "Update Branch"
                                : "Create Branch"}
                    </Text>
                </TouchableOpacity>
            </Card>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: 40,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        marginBottom: 18,
    },
    helperText: {
        fontSize: 11,
        color: "#888",
        marginTop: 5,
    },
    statusOptions: {
        flexDirection: "row",
        gap: 10,
    },
    statusOption: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#DDDDDD",
        alignItems: "center",
    },
    selectedStatus: {
        borderColor: "#2E8B8B",
        backgroundColor: "rgba(46, 139, 139, 0.12)",
    },
    selectedInactive: {
        borderColor: "#FF6B6B",
        backgroundColor: "rgba(255, 107, 107, 0.12)",
    },
    statusOptionText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#777",
    },
    selectedStatusText: {
        color: "#2E8B8B",
    },
    selectedInactiveText: {
        color: "#FF6B6B",
    },
    mainBranchNotice: {
        padding: 12,
        borderRadius: 10,
        backgroundColor: "rgba(46, 139, 139, 0.10)",
        marginBottom: 16,
    },
    mainBranchNoticeText: {
        fontSize: 12,
        color: "#2E8B8B",
        lineHeight: 18,
    },
    disabledButton: {
        opacity: 0.6,
    },
});
