import { useIsFocused, useRouter } from 'expo-router';
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState, useMemo } from "react";
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useSelector } from "react-redux";
import {
    BodyText,
    Card,
    SecondaryText
} from "../../../src/components/ThemeProvider/components";
import { AddButton } from "../../../src/components/common/AddButton";
import EmptyState from "../../../src/components/common/EmptyState";
import CustomersListHeader from "../../../src/components/customers/CustomersListHeader";
import { getCustomers } from "../../../src/db/query/customers";
import { useDebounce } from "../../../src/hooks/useDebounce";
import { useDeferredEffect } from "../../../src/hooks/useDeferredEffect";
import { useManualSync } from "../../../src/hooks/useManualSync";
import { useThemeStyles } from "../../../src/hooks/useThemeStyles";
import { createRange } from "../../../src/utils/timeNavigatorHelpers";
import { exportPdf } from '../../../src/db/query/exportData';
import ExportButton from '../../../src/components/common/exportButton';

export default function CustomersList() {
    const { onRefresh, refreshing } = useManualSync();
    const { globalStyles } = useThemeStyles();
    const isFocused = useIsFocused();
    const db = useSQLiteContext();
    const router = useRouter();

    const [customers, setCustomers] = useState([]);
    let stats = {}
    const [isLoading, setIsLoading] = useState(true);

    const [timeState, setTimeState] = useState(createRange("all"));

    const [sort, setSort] = useState("newest");
    const [filter, setFilter] = useState("all");
    const [search,setSearch] = useState("")
    const debouncedSearch = useDebounce(search)

    const lastSyncedAt = useSelector(
        (state) => state.sync.lastSyncedAt
    );

    useDeferredEffect(async (isMounted) => {
        if(isMounted()) setIsLoading(true);

        const data = await getCustomers(db, {
            sort,
            filter,
            search:debouncedSearch,
            timeState
        });
    
        if (isMounted()) {
            setCustomers(data || []);
            setIsLoading(false);
        }
    }, [
        db,
        isFocused,
        timeState,
        sort,
        lastSyncedAt,
        filter,
        debouncedSearch
    ],{enabled: isFocused,});

    const handleExport = async (format) => {
        try {
            if (format !== "pdf") return;

            await exportPdf({
                data: customers,
                type: "customers",
                fileName: "customers",
                options: {
                    filter,
                    sort,
                    search,
                    timeState,
                },
            });
        } catch (error) {
            console.error(
                "Customer export failed:",
                error
            );
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString("en-KE", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    };


    stats = useMemo(() => ({
        count: customers.length,
        totalRevenue: customers.reduce(
            (sum, customer) =>
                sum + Number(customer.total_revenue || 0),
            0
        ),
        outstanding: customers.reduce(
            (sum, customer) =>
                sum + Number(customer.balance_due || 0),
            0
        ),
    }), [customers]);

    return (
        <View style={globalStyles.container}>
            <View style={globalStyles.titleContainer}>
                <BodyText style={globalStyles.title}>
                    Customers
                </BodyText>

                <ExportButton 
                    onExport={handleExport}
                />
            </View>

        <FlatList
            data={customers}
            ListHeaderComponent={
                <CustomersListHeader 
                    customers={customers}
                    stats={stats}
                    timeState={timeState} 
                    setTimeState={setTimeState}
                    sort={sort}
                    setSort={setSort}
                    filter={filter}
                    setFilter={setFilter}
                    search={search}
                    setSearch={setSearch}
                />
            }
            keyExtractor={(item) => item.id}
            refreshControl={
            <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
            />
            }
            renderSectionHeader={({ section }) => (
            <BodyText
                style={{
                fontWeight: "700",
                marginVertical: 6,
                }}
            >
                {section.title}
            </BodyText>
            )}
            renderItem={({ item }) => {
                const totalPaid = Number(item.total_paid || 0);
                const totalDiscount = Number(item.total_discount || 0);
                const isOwing = item.balance_due > 0;

                return (
                    <Pressable
                    onPress={() => router.push(`/customers/${item.id}`)}
                    style={({ pressed }) => [
                        { opacity: pressed ? 0.7 : 1 },
                    ]}
                    >
                    <Card
                        style={[
                            styles.customerCard,
                            isOwing && styles.owingCard,
                        ]}
                    >
                        
                        {/* Avatar */}
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {item.name?.charAt(0)?.toUpperCase()}
                            </Text>
                        </View>

                        {/* Content */}
                        <View style={styles.customerInfo}>
                            <BodyText 
                                style={[
                                    styles.customerName,
                                    isOwing && styles.customerNameOwing,
                                ]}
                            >
                                {item.name}
                            </BodyText>

                            <SecondaryText style={styles.customerMeta}>
                                {item.phone ? item.phone : "No phone added"}
                            </SecondaryText>

                            <Text style={styles.customerMoney}>
                                    Paid: {totalPaid.toLocaleString()}
                            </Text>

                            <SecondaryText >
                                    Discount: {totalDiscount.toLocaleString()}
                            </SecondaryText>

                        {isOwing &&
                            <Text
                                style={[
                                styles.customerOutstanding,
                                isOwing && styles.owingText,
                                ]}
                            >
                            Owes: {item.balance_due.toLocaleString()}
                            </Text>
                            }

                        {/* Date */}
                        <SecondaryText style={styles.customerSub}>
                            Added {formatDate(item.created_at)}
                        </SecondaryText>

                        </View>

                        {/* Arrow */}
                        <Text style={styles.arrow}>›</Text>

                    </Card>
                    </Pressable>
                );
            }}
            ListEmptyComponent={
            <EmptyState
                title="No customers yet"
                description="Add customers to track credit sales and payments."
            />
            }
        />

        <AddButton
            primaryAction={{
                route: "/customers/add",
                label: "Add Customer",
            }}
        />
        </View>
    );
}

const styles = StyleSheet.create({
    statsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    customerCard: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
    },

    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#2E8B8B",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    avatarText: {
        color: "#FAF9F7",
        fontWeight: "700",
        fontSize: 16,
    },

    customerInfo: {
        flex: 1,
    },

    customerName: {
        fontSize: 16,
        fontWeight: "700",
        marginBottom: 2,
    },
    customerNameOwing:{
        color: "#333333",
    },

    customerMeta: {
        fontSize: 13,
    },

    customerSub: {
        fontSize: 12,
        marginTop: 2,
    },

    arrow: {
        fontSize: 22,
        color: "#999",
        paddingLeft: 10,
    },

    customerMoney: {
        marginTop: 4,
        fontSize: 13,
        fontWeight: "600",
        color: "#2E8B8B",
    },

    customerOutstanding: {
        fontSize: 13,
        marginTop: 2,
        color: "#666",
        fontWeight: "500",
    },

    owingText: {
        color: "#D9534F",
        fontWeight: "700",
    },

    owingCard: {
        borderLeftWidth: 4,
        borderLeftColor: "#D9534F",
        backgroundColor: "#FFF5F5",
    },
});