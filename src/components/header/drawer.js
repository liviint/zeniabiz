
import { useState } from "react";
import { usePathname, useRouter } from "expo-router";
import {
    Linking,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSubscription } from "../AppDataProvider/PremiumSubscriptionsProvider";

export default function Header({ menuOpen, setMenuOpen }) {
    const { hasPremium, hasPremiumPlus } = useSubscription();
    const router = useRouter();
    const pathname = usePathname();

    const [items,setItems] = useState([
        { label: "Customers", path: "/customers", type: "internal" },
        { label: "Suppliers", path: "/suppliers", type: "internal" },
        { label: "Credit", path: "/credits", type: "internal" },
        { 
            expandable:true,
            expanded:false,
            label: "Business", 
            path: "/business", 
            type: "internal" ,
            items:[
                { label: "Profile", path: "/business" },
                { label: "Branches", path: "/business/branches" },
            ]
        },
        { label: "Data Backup & Sync", path: "/data-backup", type: "internal" },
        {
            label: "Learning Center",
            path: "https://zeniabiz.com/learning-center",
            type: "external",
        },
        { label: "Feedback", path: "/feedback", type: "internal" },
        { label: "Settings", path: "/settings", type: "internal" },
        { label: "M-Pesa Integration", path: "/mpesa", type: "internal" },
        {
            label: hasPremiumPlus
                ? "Premium Plus"
                : hasPremium
                ? "Premium"
                : "✨ Premium",
            path: "/subscriptions",
            type: "internal",
        },
    ])

    const handlePress = async (item) => {
        setMenuOpen(false);

        if (item.type === "external") {
            try {
                await Linking.openURL(item.path);
            } catch (error) {
                console.error("Failed to open external link:", error);
            }
            return;
        }

        router.push(item.path);
    };

    const isActive = (path) => {
        return pathname === path || pathname.startsWith(`${path}/`);
    };

    const isActiveExactMatch = (path) => {
        return pathname === path
    };

    const handleMenuItemExpansion = (activeItem) => {
        let updatedItems = items.map(item => {
            if(item.label === activeItem.label){
                return {
                    ...item,
                    expanded:!item.expanded
                }
            }
            return item
        })
        setItems(updatedItems)
    }

    return (
        <View>
            <Modal
                visible={menuOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setMenuOpen(false)}
            >
                <Pressable
                    style={styles.backdrop}
                    onPress={() => setMenuOpen(false)}
                >
                    <Pressable
                        style={styles.drawer}
                        onPress={(event) => event.stopPropagation()}
                    >
                        

                        {/* Other menu items */}
                        {items.map((item) => (
                            !item.expandable ?
                            <TouchableOpacity
                                key={item.label}
                                style={[
                                    styles.link,
                                    item.type === "internal" &&
                                        isActive(item.path) &&
                                        styles.active,
                                ]}
                                onPress={() => handlePress(item)}
                            >
                                <Text style={styles.linkText}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity> 
                            : 
                            <View key={item.label}>
                                <TouchableOpacity
                                    style={[
                                        styles.link
                                    ]}
                                    onPress={() => handleMenuItemExpansion(item) }
                                >
                            <View style={styles.menuRow}>
                                <Text style={styles.linkText}>
                                    {item.label}
                                </Text>

                                <Text style={styles.arrow}>
                                    {item.expanded ? "⌄" : "›"}
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {/* Business submenu */}
                        {item.expanded && (
                            <View style={styles.submenu}>
                                {item.items.map((item) => (
                                    <TouchableOpacity
                                        key={item.path}
                                        style={[
                                            styles.subLink,
                                            isActiveExactMatch(item.path) &&
                                                styles.subActive,
                                        ]}
                                        onPress={() =>
                                            handlePress({
                                                ...item,
                                                type: "internal",
                                            })
                                        }
                                    >
                                        <Text
                                            style={[
                                                styles.linkText,
                                                styles.subLinkText,
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                            </View>
                        ))}
                        
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        flexDirection: "row",
    },

    drawer: {
        width: 280,
        backgroundColor: "#2E8B8B",
        paddingTop: 60,
        paddingHorizontal: 20,
    },

    link: {
        paddingVertical: 14,
    },

    linkText: {
        color: "#FAF9F7",
        fontSize: 17,
        fontWeight: "600",
    },

    active: {
        borderLeftWidth: 4,
        borderLeftColor: "#FF6B6B",
        paddingLeft: 10,
    },

    menuRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    arrow: {
        color: "#FAF9F7",
        fontSize: 23,
        fontWeight: "600",
    },

    submenu: {
        marginLeft: 12,
        marginBottom: 8,
        borderLeftWidth: 1,
        borderLeftColor: "rgba(250,249,247,0.35)",
    },

    subLink: {
        paddingVertical: 11,
        paddingLeft: 18,
    },

    subLinkText: {
        fontSize: 15,
        fontWeight: "500",
    },

    subActive: {
        backgroundColor: "rgba(255,255,255,0.12)",
        borderLeftWidth: 3,
        borderLeftColor: "#FF6B6B",
    },
});
