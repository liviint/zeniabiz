
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
    ScrollView
} from "react-native";

import DeleteButton from "../../../../../src/components/common/DeleteButton";

import {
    BodyText,
    Card,
    SecondaryText,
} from "../../../../../src/components/ThemeProvider/components";
import { fetchBranch } from "../../../../../src/db/query/branches";
import { useThemeStyles } from "../../../../../src/hooks/useThemeStyles";

export default function BranchDetailsPage() {
    const db = useSQLiteContext();
    const router = useRouter();
    const { globalStyles } = useThemeStyles();

    const { id } = useLocalSearchParams();

    const [branch, setBranch] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchBranchDetails = async () => {
        try {
            setLoading(true);

            const result = await fetchBranch(db,id)

            setBranch(result || null);
        } catch (error) {
            console.error("Failed to fetch branch:", error);
            Alert.alert("Error", "Unable to load branch details.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!id) return;

        fetchBranchDetails();
    }, [id]);

    const handleDelete = () => {
        if (!branch) return;

        if (Number(branch.is_main) === 1) {
            Alert.alert(
                "Cannot Delete",
                "The main branch cannot be deleted."
            );
            return;
        }

        Alert.alert(
            "Delete Branch",
            `Are you sure you want to delete ${branch.name}?`,
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await db.withTransactionAsync(async () => {
                                await db.runAsync(
                                    `
                                    UPDATE branches
                                    SET
                                        deleted_at = datetime('now'),
                                        updated_at = datetime('now')
                                    WHERE uuid = ?
                                    `,
                                    [uuid]
                                );

                                await db.runAsync(
                                    `
                                    UPDATE branch_members
                                    SET
                                        deleted_at = datetime('now'),
                                        updated_at = datetime('now'),
                                        is_default = 0
                                    WHERE branch = ?
                                        AND deleted_at IS NULL
                                    `,
                                    [uuid]
                                );
                            });

                            Alert.alert(
                                "Removed",
                                "This branch has been deleted."
                            );

                            router.replace("/branches");
                        } catch (error) {
                            console.error("Branch deletion failed:", error);

                            Alert.alert(
                                "Error",
                                error?.message || "Failed to delete branch."
                            );
                        }
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <View style={globalStyles.container}>
                <BodyText style={globalStyles.title}>
                    Branch Details
                </BodyText>

                <BodyText>Loading branch details...</BodyText>
            </View>
        );
    }

    if (!branch) {
        return (
            <View style={globalStyles.container}>
                <BodyText style={globalStyles.title}>
                    Branch Details
                </BodyText>

                <Card>
                    <BodyText style={styles.emptyTitle}>
                        Branch not found
                    </BodyText>

                    <SecondaryText>
                        This branch may have been deleted or is no longer
                        available.
                    </SecondaryText>
                </Card>
            </View>
        );
    }

    const isMain = Number(branch.is_main) === 1;
    const isActive = Number(branch.is_active) === 1;

    return (
        <ScrollView style={globalStyles.container}>
            <BodyText style={globalStyles.title}>
                Branch Details
            </BodyText>

            {/* Branch heading */}
            <Card style={styles.headerCard}>
                <View style={styles.branchHeader}>
                    <View style={styles.branchHeading}>
                        <BodyText style={styles.branchName}>
                            {branch.name}
                        </BodyText>

                        {isMain && (
                            <View style={styles.mainBadge}>
                                <Text style={styles.mainBadgeText}>
                                    Main Branch
                                </Text>
                            </View>
                        )}
                    </View>

                    <View
                        style={[
                            styles.statusBadge,
                            isActive
                                ? styles.activeBadge
                                : styles.inactiveBadge,
                        ]}
                    >
                        <Text
                            style={[
                                styles.statusText,
                                isActive
                                    ? styles.activeText
                                    : styles.inactiveText,
                            ]}
                        >
                            {isActive ? "Active" : "Inactive"}
                        </Text>
                    </View>
                </View>

                <SecondaryText style={styles.branchCode}>
                    Branch Code: {branch.code}
                </SecondaryText>
            </Card>

            {/* Branch information */}
            <Card style={styles.detailsCard}>
                <BodyText style={styles.sectionTitle}>
                    Branch Information
                </BodyText>

                <DetailRow
                    label="Branch Name"
                    value={branch.name}
                />

                <DetailRow
                    label="Branch Code"
                    value={branch.code}
                />

                <DetailRow
                    label="Phone Number"
                    value={branch.phone}
                />

                <DetailRow
                    label="Email Address"
                    value={branch.email}
                />

                <DetailRow
                    label="Address"
                    value={branch.address}
                />

                <DetailRow
                    label="Status"
                    value={isActive ? "Active" : "Inactive"}
                />
            </Card>

            {/* Branch members */}
            <Card style={styles.detailsCard}>
                <View style={styles.membersHeader}>
                    <View>
                        <BodyText style={styles.sectionTitle}>
                            Branch Members
                        </BodyText>

                        <SecondaryText>
                            Team members assigned to this branch.
                        </SecondaryText>
                    </View>

                    <BodyText style={styles.memberCount}>
                        {Number(branch.members_count || 0)}
                    </BodyText>
                </View>

                <DetailRow
                    label="Assigned Members"
                    value={Number(branch.members_count || 0).toLocaleString()}
                />
            </Card>

            {/* Actions */}
            <View style={styles.actionsRow}>
                <Pressable
                    style={globalStyles.editBtn}
                    onPress={() =>
                        router.push(`/branches/${uuid}/edit`)
                    }
                >
                    <Text style={globalStyles.editBtnText}>
                        Edit
                    </Text>
                </Pressable>

                {!isMain && (
                    <DeleteButton
                        handleOk={handleDelete}
                        item="branch"
                        cusomStyles={{ flex: 1 }}
                    />
                )}
            </View>
        </ScrollView>
    );
}

function DetailRow({ label, value }) {
    return (
        <View style={styles.detailRow}>
            <SecondaryText style={styles.detailLabel}>
                {label}
            </SecondaryText>

            <BodyText style={styles.detailValue}>
                {value || "—"}
            </BodyText>
        </View>
    );
}

const styles = StyleSheet.create({
    headerCard: {
        padding: 16,
    },
    branchHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 10,
    },
    branchHeading: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
    },
    branchName: {
        fontSize: 20,
        fontWeight: "700",
    },
    mainBadge: {
        backgroundColor: "rgba(46, 139, 139, 0.12)",
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 6,
    },
    mainBadgeText: {
        color: "#2E8B8B",
        fontSize: 10,
        fontWeight: "700",
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 6,
    },
    activeBadge: {
        backgroundColor: "rgba(46, 139, 139, 0.12)",
    },
    inactiveBadge: {
        backgroundColor: "rgba(255, 107, 107, 0.12)",
    },
    statusText: {
        fontSize: 11,
        fontWeight: "600",
    },
    activeText: {
        color: "#2E8B8B",
    },
    inactiveText: {
        color: "#FF6B6B",
    },
    branchCode: {
        marginTop: 8,
        fontSize: 12,
    },
    detailsCard: {
        padding: 16,
        borderRadius: 16,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "700",
        marginBottom: 16,
    },
    detailRow: {
        marginBottom: 14,
    },
    detailLabel: {
        fontSize: 12,
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 15,
        fontWeight: "600",
    },
    membersHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    memberCount: {
        fontSize: 22,
        fontWeight: "700",
        color: "#2E8B8B",
    },
    actionsRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 12,
        marginTop: 20,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: "700",
        marginBottom: 8,
    },
});
