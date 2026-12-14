
import { useIsFocused, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
    Pressable,
    RefreshControl,
    SectionList,
    StyleSheet,
    View,
} from "react-native";

import {
    BodyText,
    Card,
    SecondaryText,
} from "../../../../src/components/ThemeProvider/components";

import { AddButton } from "../../../../src/components/common/AddButton";
import EmptyState from "../../../../src/components/common/EmptyState";
import PageLoader from "../../../../src/components/common/PageLoader";
import { StatCard } from "../../../../src/components/common/StatCard";

import { useDeferredEffect } from "../../../../src/hooks/useDeferredEffect";
import { useManualSync } from "../../../../src/hooks/useManualSync";
import { useThemeStyles } from "../../../../src/hooks/useThemeStyles";

export default function BranchesListPage() {
    const db = useSQLiteContext();
    const router = useRouter();
    const isFocused = useIsFocused();

    const { onRefresh, refreshing } = useManualSync();
    const { globalStyles } = useThemeStyles();

    const [branches, setBranches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showTip, setShowTip] = useState(false);

    const lastSyncedAt = require("react-redux").useSelector(
        (state) => state.sync.lastSyncedAt
    );

    const fetchBranches = async () => {
        const session = await db.getFirstAsync(`
            SELECT company_uuid
            FROM app_session
            LIMIT 1
        `);

        if (!session?.company_uuid) {
            setBranches([]);
            return;
        }

        const result = await db.getAllAsync(
            `
            SELECT
                branches.*,
                COUNT(
                    CASE
                        WHEN branch_members.is_active = 1
                            AND branch_members.deleted_at IS NULL
                        THEN branch_members.uuid
                    END
                ) AS members_count

            FROM branches

            LEFT JOIN branch_members
                ON branch_members.branch = branches.uuid

            WHERE branches.company = ?
                AND branches.deleted_at IS NULL

            GROUP BY branches.uuid

            ORDER BY
                branches.is_main DESC,
                branches.name ASC
            `,
            [session.company_uuid]
        );

        setBranches(result);
    };

    useDeferredEffect(
        async (isMounted) => {
            if (isMounted()) setIsLoading(true);

            try {
                await fetchBranches();
            } catch (error) {
                console.error("Failed to fetch branches:", error);
            } finally {
                if (isMounted()) {
                    setIsLoading(false);
                }
            }
        },
        [db, isFocused, lastSyncedAt],
        { enabled: isFocused }
    );

    const activeBranches = branches.filter(
        (branch) => branch.is_active === 1
    );

    const inactiveBranches = branches.filter(
        (branch) => branch.is_active !== 1
    );

    const sections = [
        {
            title: "Active Branches",
            data: activeBranches,
        },
        {
            title: "Inactive Branches",
            data: inactiveBranches,
        },
    ].filter((section) => section.data.length > 0);

    const renderItem = ({ item }) => (
        <Pressable
            onPress={() => router.push(`/branches/${item.uuid}`)}
        >
            <Card>
                <View style={styles.row}>
                    <View style={styles.left}>
                        <View style={styles.titleRow}>
                            <BodyText style={styles.title}>
                                {item.name}
                            </BodyText>

                            {item.is_main === 1 && (
                                <View style={styles.mainBadge}>
                                    <BodyText style={styles.mainBadgeText}>
                                        Main
                                    </BodyText>
                                </View>
                            )}
                        </View>

                        <SecondaryText style={styles.meta}>
                            Code: {item.code}
                        </SecondaryText>

                        {item.address ? (
                            <SecondaryText style={styles.meta}>
                                {item.address}
                            </SecondaryText>
                        ) : null}

                        {item.phone ? (
                            <SecondaryText style={styles.meta}>
                                {item.phone}
                            </SecondaryText>
                        ) : null}

                        <SecondaryText style={styles.meta}>
                            {Number(item.members_count || 0).toLocaleString()}{" "}
                            {Number(item.members_count || 0) === 1
                                ? "member"
                                : "members"}
                        </SecondaryText>
                    </View>

                    <View style={styles.right}>
                        <View
                            style={[
                                styles.statusBadge,
                                item.is_active
                                    ? styles.activeBadge
                                    : styles.inactiveBadge,
                            ]}
                        >
                            <BodyText style={styles.statusText}>
                                {item.is_active ? "Active" : "Inactive"}
                            </BodyText>
                        </View>
                    </View>
                </View>
            </Card>
        </Pressable>
    );

    return (
        <View style={globalStyles.container}>
            <View style={globalStyles.titleContainer}>
                <BodyText style={globalStyles.title}>
                    Branches
                </BodyText>
            </View>

            {!isLoading ? (
                <>
                    <SectionList
                        sections={sections}
                        keyExtractor={(item) => String(item.uuid)}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                            />
                        }
                        renderItem={renderItem}
                        renderSectionHeader={({ section }) => (
                            <BodyText
                                style={{
                                    fontWeight: "bold",
                                    padding: 10,
                                }}
                            >
                                {section.title}
                            </BodyText>
                        )}
                        ListHeaderComponent={
                            <ListHeader
                                branches={branches}
                                activeBranches={activeBranches}
                                inactiveBranches={inactiveBranches}
                            />
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <EmptyState
                                    title="No branches yet"
                                    description="Create branches to manage your business locations and assign team members to the right locations."
                                />
                            </View>
                        }
                        contentContainerStyle={{
                            paddingBottom: 96,
                        }}
                    />

                    <AddButton
                        primaryAction={{
                            route: "/branches/add",
                            label: "Add Branch",
                        }}
                        secondaryActions={[]}
                        showTip={showTip}
                        setShowTip={setShowTip}
                    />
                </>
            ) : (
                <PageLoader />
            )}
        </View>
    );
}

const ListHeader = ({
    branches,
    activeBranches,
    inactiveBranches,
}) => {
    return (
        <View style={styles.statsRow}>
            <StatCard
                label="Total branches"
                value={branches.length.toLocaleString()}
                subText=""
                color="#2E8B8B"
            />

            <StatCard
                label="Active branches"
                value={activeBranches.length.toLocaleString()}
                subText=""
                color="#2E8B8B"
            />

            <StatCard
                label="Inactive branches"
                value={inactiveBranches.length.toLocaleString()}
                subText=""
                color="#FF6B6B"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    statsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
        marginBottom: 12,
    },

    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    left: {
        flex: 1,
        marginRight: 12,
        minWidth: 0,
    },

    right: {
        alignItems: "flex-end",
        justifyContent: "center",
    },

    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
    },

    title: {
        fontWeight: "600",
        maxWidth: "100%",
    },

    meta: {
        fontSize: 12,
        marginTop: 3,
    },

    mainBadge: {
        backgroundColor: "rgba(46,139,139,0.12)",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },

    mainBadgeText: {
        color: "#2E8B8B",
        fontSize: 10,
        fontWeight: "700",
    },

    statusBadge: {
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 8,
    },

    activeBadge: {
        backgroundColor: "rgba(46,139,139,0.12)",
    },

    inactiveBadge: {
        backgroundColor: "rgba(255,107,107,0.12)",
    },

    statusText: {
        fontSize: 11,
        fontWeight: "600",
    },

    emptyContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 40,
    },
});
