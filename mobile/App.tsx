import { useEffect, useState, useCallback } from "react"
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native"
import {
  checkHealthConnectAvailable,
  requestHealthPermissions,
  readSnapshot,
  WearableSnapshot,
} from "./services/healthConnect"
import { postSnapshot } from "./services/api"

const USER_ID = process.env.EXPO_PUBLIC_USER_ID ?? "demo-user"

type SyncStatus = "idle" | "loading" | "success" | "error"

export default function App() {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [permitted, setPermitted] = useState(false)
  const [status, setStatus] = useState<SyncStatus>("idle")
  const [snapshot, setSnapshot] = useState<WearableSnapshot | null>(null)
  const [lastSync, setLastSync] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    checkHealthConnectAvailable().then(setAvailable)
  }, [])

  // Auto-sync toutes les 5 min
  useEffect(() => {
    if (!permitted) return
    const interval = setInterval(handleSync, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [permitted])

  const handleRequestPermissions = useCallback(async () => {
    const ok = await requestHealthPermissions()
    setPermitted(ok)
    if (!ok) Alert.alert("Permissions refusées", "Autorisez l'accès dans les paramètres Health Connect.")
  }, [])

  const handleSync = useCallback(async () => {
    setStatus("loading")
    setErrorMsg(null)
    try {
      const data = await readSnapshot()
      setSnapshot(data)
      await postSnapshot(USER_ID, data)
      setLastSync(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }))
      setStatus("success")
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Erreur inconnue")
      setStatus("error")
    }
  }, [])

  if (available === null) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#f97316" /></View>
  }

  if (available === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.title}>Health Connect non disponible</Text>
        <Text style={styles.sub}>Installez l'app Health Connect depuis le Play Store puis relancez.</Text>
      </View>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.appTitle}>GlycéO Sync</Text>
      <Text style={styles.appSub}>Pont entre votre montre et le dashboard</Text>

      {!permitted && (
        <TouchableOpacity style={styles.btnPrimary} onPress={handleRequestPermissions}>
          <Text style={styles.btnText}>Autoriser Health Connect</Text>
        </TouchableOpacity>
      )}

      {permitted && (
        <TouchableOpacity
          style={[styles.btnPrimary, status === "loading" && styles.btnDisabled]}
          onPress={handleSync}
          disabled={status === "loading"}
        >
          {status === "loading"
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>{status === "success" ? "🔄 Resynchroniser" : "Synchroniser maintenant"}</Text>
          }
        </TouchableOpacity>
      )}

      {lastSync && <Text style={styles.lastSync}>Dernière sync : {lastSync}</Text>}
      {status === "error" && <Text style={styles.errorText}>Erreur : {errorMsg}</Text>}

      {snapshot && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Données envoyées au dashboard</Text>
          <Row label="Pas aujourd'hui" value={snapshot.steps_today.toLocaleString("fr-FR")} />
          <Row label="BPM au repos" value={`${snapshot.resting_bpm} bpm`} />
          <Row label="VRC (HRV)" value={snapshot.hrv_rmssd !== null ? `${snapshot.hrv_rmssd.toFixed(0)} ms` : "—"} />
          <Row label="SpO2" value={snapshot.spo2_avg !== null ? `${snapshot.spo2_avg.toFixed(1)} %` : "—"} />
          <Row label="Qualité sommeil" value={snapshot.sleep_efficiency !== null ? `${Math.round(snapshot.sleep_efficiency * 100)} %` : "—"} />
        </View>
      )}

      <Text style={styles.hint}>
        Sync automatique toutes les 5 min quand l'app est ouverte.
      </Text>
    </ScrollView>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, gap: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  appTitle: { fontSize: 28, fontWeight: "700", color: "#f97316" },
  appSub: { fontSize: 14, color: "#6b7280", marginTop: -8 },
  emoji: { fontSize: 48 },
  title: { fontSize: 20, fontWeight: "600", textAlign: "center" },
  sub: { fontSize: 14, color: "#6b7280", textAlign: "center" },
  btnPrimary: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  lastSync: { textAlign: "center", color: "#6b7280", fontSize: 13 },
  errorText: { color: "#ef4444", textAlign: "center", fontSize: 13 },
  card: { backgroundColor: "#f9fafb", borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: "#e5e7eb" },
  cardTitle: { fontWeight: "700", fontSize: 15, marginBottom: 4, color: "#111827" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { color: "#6b7280", fontSize: 14 },
  rowValue: { fontWeight: "600", fontSize: 14, color: "#111827" },
  hint: { fontSize: 12, color: "#9ca3af", textAlign: "center", marginTop: 8 },
})
