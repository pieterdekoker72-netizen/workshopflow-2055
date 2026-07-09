import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { COLORS, STATUS_ORDER, STATUS_META, formatCountdown } from "../../lib/job-meta";
import { getSelectedWorker, type SelectedWorker } from "../../lib/worker-storage";

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [worker, setWorker] = useState<SelectedWorker | null>(null);
  const [note, setNote] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);

  useEffect(() => {
    getSelectedWorker().then(setWorker);
  }, []);

  const jobQuery = useQuery({
    queryKey: ["job", id],
    queryFn: async () => (await api.jobs[":id"].$get({ param: { id } })).json(),
  });

  const updatesQuery = useQuery({
    queryKey: ["job-updates", id],
    queryFn: async () => (await api.jobs[":id"].updates.$get({ param: { id } })).json(),
  });

  const submitProgress = useMutation({
    mutationFn: async (status: string) => {
      let photoKey: string | null = null;
      if (photoUri) {
        const filename = photoUri.split("/").pop() ?? `photo-${Date.now()}.jpg`;
        const contentType = "image/jpeg";
        const presign = await api.upload.presign.$post({ json: { filename, contentType } });
        const presignData = (await presign.json()) as { url: string; key: string };
        const { url, key } = presignData;
        const fileResp = await fetch(photoUri);
        const blob = await fileResp.blob();
        await fetch(url, { method: "PUT", body: blob, headers: { "Content-Type": contentType } });
        photoKey = key;
      }

      return (
        await api.jobs[":id"].progress.$post({
          param: { id },
          json: { status, note, photoKey, workerId: worker?.id ?? null },
        })
      ).json();
    },
    onSuccess: () => {
      setNote("");
      setPhotoUri(null);
      setPendingStatus(null);
      queryClient.invalidateQueries({ queryKey: ["job", id] });
      queryClient.invalidateQueries({ queryKey: ["job-updates", id] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: () => {
      Alert.alert("Upload failed", "Could not submit progress update. Try again.");
    },
  });

  const pickPhoto = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please allow access to continue.");
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ["images"] });
    if (!result.canceled && result.assets?.[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  if (jobQuery.isLoading || !jobQuery.data) {
    return (
      <SafeAreaView style={styles.center} edges={["left", "right"]}>
        <ActivityIndicator color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  const job = (jobQuery.data as any).job;
  const deadline = formatCountdown(job.deadline);
  const eta = formatCountdown(job.etaDeadline);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <SafeAreaView style={styles.container} edges={["left", "right"]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.jobCode}>{job.jobCode}</Text>
          <Text style={styles.jobTitle}>{job.title}</Text>
          {job.description ? <Text style={styles.description}>{job.description}</Text> : null}

          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Material</Text>
              <Text style={styles.infoValue}>{job.material || "—"}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Resources</Text>
              <Text style={styles.infoValue}>{job.resourcesNeeded || "—"}</Text>
            </View>
          </View>

          <View style={styles.chipRow}>
            {deadline && (
              <View style={[styles.chip, deadline.overdue && styles.chipDanger]}>
                <Feather name="clock" size={12} color={deadline.overdue ? "#EF4444" : COLORS.textSecondary} />
                <Text style={[styles.chipText, deadline.overdue && { color: "#EF4444" }]}>
                  Deadline: {deadline.overdue ? `-${deadline.label} overdue` : `${deadline.label} left`}
                </Text>
              </View>
            )}
            {eta && (
              <View style={[styles.chip, eta.overdue && styles.chipDanger]}>
                <Feather name="target" size={12} color={eta.overdue ? "#EF4444" : COLORS.textSecondary} />
                <Text style={[styles.chipText, eta.overdue && { color: "#EF4444" }]}>
                  ETA: {eta.overdue ? `-${eta.label} overdue` : `${eta.label} left`}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>Update Progress</Text>
          <View style={styles.stageGrid}>
            {STATUS_ORDER.map((s) => {
              const meta = STATUS_META[s];
              const active = job.status === s;
              return (
                <Pressable
                  key={s}
                  style={[
                    styles.stageBtn,
                    { borderColor: meta.color },
                    active && { backgroundColor: meta.color },
                  ]}
                  onPress={() => setPendingStatus(s)}
                >
                  <Text style={[styles.stageBtnText, { color: active ? COLORS.background : meta.color }]}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {pendingStatus && (
            <View style={styles.submitPanel}>
              <Text style={styles.submitTitle}>
                Confirm: <Text style={{ color: STATUS_META[pendingStatus as keyof typeof STATUS_META].color }}>{STATUS_META[pendingStatus as keyof typeof STATUS_META].label}</Text>
              </Text>

              <Pressable style={styles.photoPicker} onPress={() => pickPhoto(false)}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Feather name="camera" size={20} color={COLORS.textSecondary} />
                    <Text style={styles.photoPlaceholderText}>Tap to attach photo</Text>
                  </View>
                )}
              </Pressable>
              <View style={styles.photoActionsRow}>
                <Pressable style={styles.smallBtn} onPress={() => pickPhoto(true)}>
                  <Feather name="camera" size={14} color={COLORS.text} />
                  <Text style={styles.smallBtnText}>Camera</Text>
                </Pressable>
                <Pressable style={styles.smallBtn} onPress={() => pickPhoto(false)}>
                  <Feather name="image" size={14} color={COLORS.text} />
                  <Text style={styles.smallBtnText}>Gallery</Text>
                </Pressable>
                {photoUri && (
                  <Pressable style={styles.smallBtn} onPress={() => setPhotoUri(null)}>
                    <Feather name="x" size={14} color="#EF4444" />
                    <Text style={[styles.smallBtnText, { color: "#EF4444" }]}>Remove</Text>
                  </Pressable>
                )}
              </View>

              <TextInput
                placeholder="Add a note (optional)"
                placeholderTextColor={COLORS.textSecondary}
                value={note}
                onChangeText={setNote}
                style={styles.noteInput}
                multiline
              />

              <View style={styles.confirmRow}>
                <Pressable style={styles.cancelBtn} onPress={() => setPendingStatus(null)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.confirmBtn, submitProgress.isPending && { opacity: 0.6 }]}
                  disabled={submitProgress.isPending}
                  onPress={() => submitProgress.mutate(pendingStatus)}
                >
                  {submitProgress.isPending ? (
                    <ActivityIndicator color={COLORS.background} size="small" />
                  ) : (
                    <Text style={styles.confirmBtnText}>Submit Update</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          <Text style={styles.sectionTitle}>History</Text>
          {updatesQuery.data?.updates?.map((u: any) => (
            <View key={u.id} style={styles.historyItem}>
              <View style={styles.historyTop}>
                <Text style={[styles.historyStatus, { color: STATUS_META[u.status as keyof typeof STATUS_META]?.color ?? COLORS.text }]}>
                  {STATUS_META[u.status as keyof typeof STATUS_META]?.label ?? u.status}
                </Text>
                <Text style={styles.historyDate}>{new Date(u.createdAt).toLocaleString()}</Text>
              </View>
              {u.note ? <Text style={styles.historyNote}>{u.note}</Text> : null}
              {u.photoUrl && <Image source={{ uri: u.photoUrl }} style={styles.historyPhoto} />}
            </View>
          ))}
          {updatesQuery.data?.updates?.length === 0 && (
            <Text style={styles.emptyText}>No updates yet.</Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center" },
  jobCode: { color: COLORS.primary, fontFamily: "monospace", fontWeight: "700", fontSize: 13 },
  jobTitle: { color: COLORS.text, fontSize: 20, fontWeight: "700", marginTop: 4 },
  description: { color: COLORS.textSecondary, fontSize: 13, marginTop: 8, lineHeight: 19 },
  infoGrid: { flexDirection: "row", gap: 10, marginTop: 14 },
  infoBox: { flex: 1, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 10 },
  infoLabel: { color: COLORS.textSecondary, fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  infoValue: { color: COLORS.text, fontSize: 13, fontWeight: "600", marginTop: 4 },
  chipRow: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: COLORS.surface, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  chipDanger: { backgroundColor: "#EF444422" },
  chipText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "600" },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700", textTransform: "uppercase", marginTop: 22, marginBottom: 10 },
  stageGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stageBtn: { width: "48%", borderWidth: 1.5, borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  stageBtnText: { fontSize: 13, fontWeight: "700" },
  submitPanel: { marginTop: 18, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 14 },
  submitTitle: { color: COLORS.text, fontSize: 14, fontWeight: "700", marginBottom: 10 },
  photoPicker: { width: "100%" },
  photoPreview: { width: "100%", height: 160, borderRadius: 8 },
  photoPlaceholder: { height: 100, borderWidth: 1, borderStyle: "dashed", borderColor: COLORS.border, borderRadius: 8, alignItems: "center", justifyContent: "center", gap: 6 },
  photoPlaceholderText: { color: COLORS.textSecondary, fontSize: 12 },
  photoActionsRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  smallBtn: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: COLORS.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  smallBtnText: { color: COLORS.text, fontSize: 11, fontWeight: "600" },
  noteInput: { marginTop: 12, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 10, color: COLORS.text, minHeight: 60, textAlignVertical: "top", fontSize: 13 },
  confirmRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  cancelBtn: { flex: 1, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingVertical: 12 },
  cancelBtnText: { color: COLORS.textSecondary, fontWeight: "600", fontSize: 13 },
  confirmBtn: { flex: 2, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 12 },
  confirmBtnText: { color: COLORS.background, fontWeight: "700", fontSize: 13 },
  historyItem: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, marginBottom: 10 },
  historyTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  historyStatus: { fontSize: 12, fontWeight: "700" },
  historyDate: { color: COLORS.textSecondary, fontSize: 10 },
  historyNote: { color: COLORS.text, fontSize: 12, marginTop: 6 },
  historyPhoto: { width: "100%", height: 140, borderRadius: 8, marginTop: 8 },
  emptyText: { color: "#5B6068", fontSize: 12, fontStyle: "italic" },
});
