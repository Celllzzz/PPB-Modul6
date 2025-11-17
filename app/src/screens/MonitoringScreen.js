import { useCallback, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity, // Import TouchableOpacity
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useMqttSensor } from "../hooks/useMqttSensor.js";
import { Api } from "../services/api.js";
import { DataTable } from "../components/DataTable.js";
import { SafeAreaView } from "react-native-safe-area-context";

export function MonitoringScreen() {
  const { temperature, timestamp, connectionState, error: mqttError } = useMqttSensor();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [deletingId, setDeletingId] = useState(null); // State untuk melacak ID yang sedang dihapus

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const data = await Api.getSensorReadings();
      setReadings(data ?? []);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchReadings();
    }, [fetchReadings])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchReadings();
    } finally {
      setRefreshing(false);
    }
  }, [fetchReadings]);

  // Fungsi untuk menangani hapus
  const handleDeleteReading = useCallback(async (id) => {
    setDeletingId(id);
    setApiError(null);
    try {
      await Api.deleteSensorReading(id);
      await fetchReadings(); // Muat ulang data setelah sukses hapus
    } catch (err) {
      setApiError(err.message);
    } finally {
      setDeletingId(null);
    }
  }, [fetchReadings]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Realtime Temperature</Text>
        <View style={styles.valueRow}>
          <Text style={styles.temperatureText}>
            {typeof temperature === "number" ? `${temperature.toFixed(2)}°C` : "--"}
          </Text>
        </View>
        <Text style={styles.metaText}>MQTT status: {connectionState}</Text>
        {timestamp && (
          <Text style={styles.metaText}>
            Last update: {new Date(timestamp).toLocaleString()}
          </Text>
        )}
        {mqttError && <Text style={styles.errorText}>MQTT error: {mqttError}</Text>}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Triggered Readings History</Text>
        {loading && <ActivityIndicator />}
      </View>
      {apiError && <Text style={styles.errorText}>Failed to load history: {apiError}</Text>}
      <DataTable
        columns={[
          {
            key: "recorded_at",
            title: "Timestamp",
            flex: 1.5, // Beri ruang lebih
            render: (value) => (value ? new Date(value).toLocaleString() : "--"),
          },
          {
            key: "temperature",
            title: "Temp (°C)", // Persingkat judul
            flex: 1,
            render: (value) =>
              typeof value === "number" ? `${Number(value).toFixed(2)}` : "--",
          },
          {
            key: "threshold_value",
            title: "Thresh. (°C)", // Persingkat judul
            flex: 1,
            render: (value) =>
              typeof value === "number" ? `${Number(value).toFixed(2)}` : "--",
          },
          // KOLOM BARU UNTUK TOMBOL HAPUS
          {
            key: "actions",
            title: "Action",
            flex: 0.7, // Kolom lebih kecil
            render: (value, item) => (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteReading(item.id)}
                disabled={deletingId === item.id}
              >
                {deletingId === item.id ? (
                  <ActivityIndicator size="small" color="#c82333" />
                ) : (
                  <Text style={styles.deleteButtonText}>Hapus</Text>
                )}
              </TouchableOpacity>
            ),
          },
        ]}
        data={readings}
        keyExtractor={(item) => item.id}
      />
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fb",
    padding: 16,
  },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  temperatureText: {
    fontSize: 48,
    fontWeight: "700",
    color: "#ff7a59",
  },
  metaText: {
    marginTop: 8,
    color: "#555",
  },
  errorText: {
    marginTop: 8,
    color: "#c82333",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  // STYLE UNTUK TOMBOL HAPUS
  deleteButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: "#ffebee", // Latar belakang merah muda
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButtonText: {
    color: "#c82333", // Teks merah
    fontWeight: "500",
    fontSize: 12,
  },
});