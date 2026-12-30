import { formattedLocationName, humanReadable, formatSince, timeAgo } from '@/lib/functions';
import { StyleSheet, useColorScheme, Image, Pressable, TouchableWithoutFeedback } from 'react-native';
import MapView, { MapViewProps, Marker } from 'react-native-maps';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HistoryResponse, UserLocation } from '@/lib/api';
import ExpandableSheet from '@/components/ui/expandableSheet';
import HorizontalLine from '@/components/ui/horizontalLine';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { LogoAnimation } from '@/components/ui/logo';
import Navigation from '@/components/ui/navigation';
import { useTheme } from '@/hooks/use-theme';
import { MapPin } from 'lucide-react-native';
import Loader from '@/components/ui/loader';
import { locationApi } from '@/lib/api';
import appLog from '@/lib/logger';

export default function App() {
    const scheme = useColorScheme();
    const theme = useTheme();
    const mapTheme: MapViewProps["userInterfaceStyle"] = scheme === 'light' || scheme === 'dark' ? scheme : undefined;
    const [isLoading, setIsLoading] = useState(false); // for loader
    const [isFetchingHistory, setFetchingHistory] = useState(false); // for data
    const [userHistory, setUserHistory] = useState<null | HistoryResponse & { user: UserLocation }>(null); // for dispaly
    const [showUserHisotry, setShowUserHistory] = useState(false);
    const [users, setUsers] = useState<UserLocation[]>([]);
    const mapRef = useRef<MapView>(null);
    const userHistoryRef = useRef<null | HistoryResponse & { user: UserLocation }>(null);
    const showUserHistoryRef = useRef(false);
    // Match react-native-maps' default initial region so grouping is correct before
    // the first region-change callback.
    const [mapLatitudeDelta, setMapLatitudeDelta] = useState(0.0922);

    const zoomToLocation = useCallback((
        latitude: number,
        longitude: number,
        latitudeDelta = 0.01,
        longitudeDelta = 0.01,
    ) => {
        mapRef.current?.animateToRegion({
            latitude,
            longitude,
            latitudeDelta,
            longitudeDelta,
        }, 500);
    }, []);

    const userGroups = useMemo(() => {
        const groups: UserLocation[][] = [];
        const nearbyDistance = mapLatitudeDelta * 0.15;

        users.forEach((user) => {
            const group = groups.find((members) =>
                members.some((member) =>
                    Math.hypot(
                        member.latitude - user.latitude,
                        member.longitude - user.longitude
                    ) <= nearbyDistance
                )
            );

            if (group) {
                group.push(user);
            } else {
                groups.push([user]);
            }
        });

        return groups;
    }, [mapLatitudeDelta, users]);

    useEffect(() => {
        userHistoryRef.current = userHistory;
    }, [userHistory]);

    useEffect(() => {
        showUserHistoryRef.current = showUserHisotry;
    }, [showUserHisotry]);

    const styles = StyleSheet.create({
        page: {
            width: "100%",
            height: "100%"
        },
        map: {
            width: '100%',
            height: '100%',
        },
        marker: {

        },
        markerContainer: {
            padding: 2,
            borderStyle: 'solid',
            borderWidth: 1,
            borderColor: theme.text,
            backgroundColor: `${theme.backgroundSecondary}D9`,
            borderRadius: 55,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
        },
        groupedMarkerContainer: {
            backgroundColor: theme.background,
            borderWidth: 0,
            flexDirection: 'row',
            padding: 2,
            borderRadius: 55,
        },
        groupedProfile: {
            borderRadius: 55,
            borderWidth: 2,
            borderColor: theme.background,
            overflow: 'hidden',
        },
        profileSlot: {
            position: 'relative',
            borderRadius: 55,
            backgroundColor: 'transparent',
        },
        speedIndicator: {
            position: 'absolute',
            top: -8,
            right: -30,
            zIndex: 2,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            paddingHorizontal: 8,
            borderRadius: 10,
            backgroundColor: theme.backgroundSecondary,
            boxShadow: theme.boxShadow,
        },
        singleGroupProfile: {
            borderWidth: 0
        },
        groupedProfileSpacing: {
            marginLeft: -9,
        },
        profileImage: {
            width: 50,
            height: 50,
            borderRadius: 55,
        },
        groupProfileImage: {
            width: 35,
            height: 35
        },
        profileFallback: {
            width: 50,
            height: 50,
            borderRadius: 55,
            overflow: 'hidden',
            justifyContent: 'center',
            alignItems: 'center',
        },
        historyContainer: {
            width: "100%",
            display: "flex",
            justifyContent: "center",
            padding: 10
        },
        historyImageContainer: {
            width: 50,
            height: 50,
            padding: 2,
            borderStyle: 'solid',
            borderWidth: 1,
            borderColor: theme.text,
            backgroundColor: `${theme.backgroundSecondary}D9`,
            borderRadius: 55,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
        },
        historyUserStatus: {
            width: 13,
            height: 13,
            padding: 2,
            position: 'absolute',
            marginTop: 36,
            marginLeft: 32,
            borderRadius: 50,
            borderStyle: "solid",
            borderColor: theme.background,
            borderWidth: 2
        },
        historyListContainer: {

        },
        historyEmptyText: {
            color: theme.textSecondary,
            fontSize: 14,
            textAlign: "center",
            paddingVertical: 18,
        },
        historyRecord: {
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 22
        },
        historyIcon: {
            borderRadius: 50,
            justifyContent: "center",
            alignItems: "center",
            display: 'flex',
            width: 32,
            height: 32,
            padding: 10,
            backgroundColor: theme.accentTertiary,
            marginHorizontal: 9
        },
        historyTextContainer: {
            marginHorizontal: 4
        },
        historyRecordText: {
            fontSize: 14,
            margin: 0,
            marginBottom: -2.5
        },
        historyRecordDetails: {
            color: theme.textSecondary,
            fontSize: 12,
            marginTop: -2.5
        }
    });

    const fetchUserHistory = useCallback(async (user: UserLocation, refresh = false) => {
        const activeHistory = userHistoryRef.current;
        const shouldKeepOpen = showUserHistoryRef.current;

        // already open
        if (!refresh && shouldKeepOpen && activeHistory && activeHistory.user.userid === user.userid) return;

        if (refresh && !showUserHistoryRef.current) return;

        // reset user history
        setUserHistory(null);
        userHistoryRef.current = null;

        setFetchingHistory(true);
        setShowUserHistory(true);

        const response = await locationApi.fetchHistory(user.userid);
        if (response.err || !response.data) {
            appLog("location", `Unable to pull location history for ${user.user}`, response.err);
            setFetchingHistory(false);
            return;
        }

        const nextUserHistory = { ...response.data, user };
        userHistoryRef.current = nextUserHistory;
        setUserHistory(nextUserHistory);
        setFetchingHistory(false);
    }, []);

    useEffect(() => {
        let connection: { close: () => void } | null = null;
        let isMounted = true;
        let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

        async function aurbitConnectLocations() {
            setIsLoading(true);

            try {
                connection = await locationApi.stream(
                    (users: UserLocation[]) => {
                        setUsers(users);
                        setIsLoading(false);
                        const currentHistory = userHistoryRef.current;
                        if (currentHistory) {
                            void fetchUserHistory(currentHistory.user, true);
                        }
                    },
                    (error: Error) => {
                        appLog("location", "Location websocket error", error.message);
                        setIsLoading(false);
                    },
                    (event: { wasClean: boolean; code: number }) => {
                        appLog("location", "Location websocket error", event.code);

                        reconnectTimeout = setTimeout(() => {
                            if (isMounted) {
                                void aurbitConnectLocations();
                            }
                        }, 5000);
                    }
                );
            } catch (error) {
                appLog("location", "Location websocket failed to connect", error instanceof Error ? error.message : String(error));
                setIsLoading(false);
            }
        }

        void aurbitConnectLocations();

        return () => {
            isMounted = false;

            if (reconnectTimeout) {
                clearTimeout(reconnectTimeout);
            }

            connection?.close();
        };
    }, [fetchUserHistory]);

    // if is loading
    if (isLoading) {
        return (
            <Loader></Loader>
        )
    }

    return (

        <ThemedView>
            <TouchableWithoutFeedback onPress={() => setShowUserHistory(false)}>
                <ThemedView style={styles.page}>
                    <MapView
                        ref={mapRef}
                        userInterfaceStyle={mapTheme}
                        style={styles.map}
                        onRegionChangeComplete={(region) => {
                            setMapLatitudeDelta(region.latitudeDelta);
                        }}
                    >
                        {userGroups.map((group) => {
                            const coordinate = {
                                longitude:
                                    group.reduce((sum, user) => sum + user.longitude, 0) /
                                    group.length,
                                latitude:
                                    group.reduce((sum, user) => sum + user.latitude, 0) /
                                    group.length,
                            };

                            return (
                                <Marker
                                    style={styles.marker}
                                    key={group.map((user) => user.userid).join('-')}
                                    coordinate={coordinate}
                                    onPress={() => {
                                        if (group.length === 1) return;

                                        zoomToLocation(
                                            coordinate.latitude,
                                            coordinate.longitude,
                                            0.02,
                                            0.02,
                                        );
                                    }}
                                >
                                    <ThemedView
                                        style={[
                                            styles.markerContainer,
                                            group.length > 1 && styles.groupedMarkerContainer,
                                        ]}
                                    >
                                        {group.map((user, index) => (
                                            <ThemedView
                                                key={user.userid}
                                                style={[
                                                    styles.profileSlot,
                                                    index > 0 && styles.groupedProfileSpacing,
                                                ]}
                                            >
                                                <Pressable
                                                    onPress={(event) => {
                                                        event.stopPropagation();
                                                        const zoomDelta = Math.max(mapLatitudeDelta * 0.5, 0.001);
                                                        zoomToLocation(
                                                            user.latitude,
                                                            user.longitude,
                                                            zoomDelta,
                                                            zoomDelta,
                                                        );
                                                        void fetchUserHistory(user);
                                                    }}
                                                    style={[
                                                        styles.groupedProfile,
                                                        group.length === 1 && styles.singleGroupProfile,
                                                    ]}
                                                >
                                                    {user.image ? (
                                                        <Image
                                                            source={{
                                                                uri: `data:image/jpeg;base64,${user.image}`,
                                                            }}
                                                            style={[
                                                                styles.profileImage,
                                                                group.length > 1 && styles.groupProfileImage,
                                                            ]}
                                                        />
                                                    ) : (
                                                        <ThemedView style={styles.profileFallback}>
                                                            <ThemedText>
                                                                {user.user.trim().split(/\s+/).map(n => n[0]).slice(0, 2).join("").toUpperCase()}
                                                            </ThemedText>
                                                        </ThemedView>
                                                    )}
                                                </Pressable>
                                                {group.length === 1 &&
                                                    user.speed > 30 / 3.6 && (
                                                    <ThemedView style={styles.speedIndicator}>
                                                        <Image
                                                            source={require('../../../assets/images/car.gif')}
                                                            style={{
                                                                width: 28,
                                                                height: 28,
                                                            }}
                                                        />
                                                    </ThemedView>
                                                )}
                                            </ThemedView>
                                        ))}
                                    </ThemedView>
                                </Marker>
                            );
                        })}
                    </MapView>
                    <Navigation></Navigation>



                </ThemedView>
            </TouchableWithoutFeedback>

            <ExpandableSheet visible={showUserHisotry} disableExpand={isFetchingHistory} style={isFetchingHistory ? { justifyContent: "center" } : {}}>
                {isFetchingHistory && (
                    <ThemedView
                        style={{
                            width: "100%",
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                        }}
                    >
                        <LogoAnimation height={45} width={45} />
                    </ThemedView>
                )}

                {userHistory && (
                    <ThemedView style={styles.historyContainer}>
                        <ThemedView style={{ display: "flex", flexDirection: "row" }}>
                            <ThemedView style={[styles.historyImageContainer]}>
                                <Image
                                    source={{
                                        uri: `data:image/jpeg;base64,${userHistory.user.image}`,
                                    }}
                                    style={{
                                        width: 45,
                                        height: 45,
                                        borderRadius: 55,
                                        margin: 0,
                                    }}
                                />

                                <ThemedView style={[styles.historyUserStatus,
                                {
                                    backgroundColor: userHistory.records[0] &&
                                        timeAgo(userHistory.records[0].last_timestamp) / (1000 * 60 * 60) < 5 ? theme.success : theme.fail
                                }]}
                                ></ThemedView>
                            </ThemedView>
                            <ThemedView style={{ paddingLeft: 15, height: 50, display: "flex", justifyContent: "center" }}>
                                <ThemedText style={{ marginBottom: -2, fontSize: 16 }}>
                                    {userHistory.user.user}
                                </ThemedText>
                                <ThemedText style={{ fontWeight: 400, fontSize: 13, color: theme.textSecondary }}>
                                    {userHistory.records[0] && formattedLocationName(userHistory.records[0])}
                                </ThemedText>
                                <ThemedText style={{ marginTop: -5, fontWeight: 400, fontSize: 13, color: theme.textSecondary }}>
                                    Since {userHistory.records[0] && formatSince(userHistory.records[0].timestamp)}
                                </ThemedText>
                                
                            </ThemedView>

                        </ThemedView>

                        <HorizontalLine />

                        <ThemedView style={styles.historyListContainer}>
                            {userHistory.records.length === 0 ? (
                                <ThemedText style={styles.historyEmptyText}>
                                    No location history available
                                </ThemedText>
                            ) : (
                                userHistory.records.map((record, index: number) => (
                                    <ThemedView key={record.id}>
                                        <ThemedView style={styles.historyRecord}>
                                            <ThemedView style={styles.historyIcon}>
                                                <MapPin size={18} color={theme.text}></MapPin>
                                            </ThemedView>
                                            <ThemedView style={styles.historyTextContainer}>
                                                <ThemedText style={styles.historyRecordText}>{formattedLocationName(record)}</ThemedText>
                                                <ThemedText style={styles.historyRecordDetails}>
                                                    {formatSince(record.timestamp)}
                                                </ThemedText>
                                            </ThemedView>
                                        </ThemedView>
                                        {index !== (userHistory.records.length-1) && (<ThemedView style={{zIndex: 4, position: "absolute", marginTop: 40, left: 24.5, height: 29, borderLeftWidth: 1, borderStyle: "dashed", borderColor: theme.backgroundTertiary}}></ThemedView>)}
                                    </ThemedView>
                                ))
                            )}
                        </ThemedView>

                    </ThemedView>
                )}
            </ExpandableSheet>
        </ThemedView>

    );
}

