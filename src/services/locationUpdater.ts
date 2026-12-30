import { appStateApi, locationApi } from "@/lib/api";
import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import appLog from "@/lib/logger";

const LOCATION_TASK = "background-location-update";
const MIN_BACKGROUND_UPDATE_INTERVAL_MS = 5 * 60 * 60 * 1000;

let locationUpdaterInitialization: Promise<void> | null = null;
let locationUpdaterInitialized = false;

async function updateLocation(location: Location.LocationObject) {
    try {
        const [address] = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
        })

        const response = await locationApi.update({
            longitude: location.coords.longitude,
            latitude: location.coords.latitude,
            speed: location.coords.speed || null,
            street: address.street,
            street_number: address.streetNumber,
            city: address.city,
            region: address.region,
            country: address.country
        });

        await appLog("location", "Location Update response:", response.err || response.data);
    } catch (err) {
        await appLog("location", "Failed sending location:", err);
    }
}

TaskManager.defineTask(
    LOCATION_TASK,
    async ({ data, error }) => {
        if (error) {
            await appLog("location", "Location task error:", error);
            return;
        }

        if (!data) return;

        const { locations } = data as {
            locations: Location.LocationObject[];
        };

        if (!locations || locations.length === 0) {
            return;
        }

        // Temporarily disabled: send background location updates to the server.
        // await updateLocation(locations[0]);
    }
);


export async function initializeLocationUpdater() {
    if (locationUpdaterInitialized) return;

    while (locationUpdaterInitialization) {
        await locationUpdaterInitialization;
        if (locationUpdaterInitialized) return;
    }

    // Prevent concurrent duplicate initialization requests from starting the task multiple times.
    locationUpdaterInitialization = (async () => {
        try {
            // Check login state
            const response = await appStateApi.getAppState();

            if (response.err || !response.data || !response.data.loggedin) return;

            // Permissions
            const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

            if (foregroundStatus !== "granted") {
                await appLog("location", "Foreground permission denied");
                return;
            }

            const { status: backgroundStatus } =
                await Location.requestBackgroundPermissionsAsync();

            if (backgroundStatus !== "granted") {
                await appLog("location", "Background permission denied");
                return;
            }

            // always update when you open up the app
            let currentLocation = await Location.getCurrentPositionAsync();

            if (!currentLocation)
                currentLocation = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

            // Temporarily disabled: always update location when app opens.
            // await updateLocation(currentLocation);
            const isStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
            
            if (isStarted) {
                // always restart background service on app open
                await Location.stopLocationUpdatesAsync(LOCATION_TASK)

                await Location.startLocationUpdatesAsync(
                    LOCATION_TASK,
                    /** High sensitivity testing
                     * {
                        accuracy: Location.Accuracy.BestForNavigation,
                        distanceInterval: 1,
                        timeInterval: 1000,
                        pausesUpdatesAutomatically: false,
                        activityType: Location.ActivityType.Fitness,
                        showsBackgroundLocationIndicator: true,
                    }
                     */
                    {
                        accuracy: Location.Accuracy.High,
                        distanceInterval: 10,
                        pausesUpdatesAutomatically: false,
                        activityType: Location.ActivityType.OtherNavigation,
                        showsBackgroundLocationIndicator: true,
                    }
                );

                await appLog("location", "Background location started");
            }

            if (isStarted || await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
                locationUpdaterInitialized = true;
            }
        } catch (err) {
            await appLog("location", "Location updater initialization failed:", err);
        } finally {
            locationUpdaterInitialization = null;
        }
    })();

    return locationUpdaterInitialization;
}