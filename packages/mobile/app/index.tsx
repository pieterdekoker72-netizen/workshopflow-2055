import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "../lib/api";
import { COLORS, STATUS_META, formatCountdown } from "../lib/job-meta";
import { getSelectedWorker, setSelectedWorker, clearSelectedWorker, type SelectedWorker } from "../lib/worker-storage";

export default function Index() {
  const router = useRouter();
  const [worker, setWorker] = useState<SelectedWorker | null | undefined>(undefined);

  useEffect(() => {
    getSelectedWorker().then(setWorker);
  }, []);

  const workersQuery = useQuery({
    queryKey: ["workers"],
    queryFn: async () => (await api.workers.$get()).json(),
    enabled: worker === null,
  });

  const jobsQuery = useQuery({
    queryKey: ["jobs"],
    queryFn: async () => (await api.jobs.$get()).json(),
    enabled: !!worker,
    refetchInterval: 15_000,
  });

  const handleSelectWorker = useCallback(async (w: SelectedWorker) => {
    await setSelectedWorker(w);
    setWorker(w);
  }, []);

  const handleSwitchWorker = useCallback(async () => {
    await clearSelectedWorker();
    setWorker(null);
  }, []);

  if (worker === undefined) {
    return (
      <SafeAreaView style={styles.center} edges={["top", "left", "right"]}>
        <ActivityIndicator color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!worker) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.headerRow}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons name="hard-hat" size={22} color={COLORS.background} />
          </View>
          <View>
            <Text style={styles.title}>Workshop Flow</Text>
            <Text style={styles.subtitle}>Who's on the tools?</Text>
          </View>
        </View>

        {workersQuery.isLoading ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginTop: 24 }} />
        ) : (
          <FlatList
            data={workersQuery.data?.workers ?? []}
            keyExtractor={(w) => String(w.id)}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            renderItem={({ item }) => (
              <Pressable style={styles.workerCard} onPress={() => handleSelectWorker(item)}>
                <View style={[styles.avatar, { backgroundColor: item.avatarColor }]}>
                  <Text style={styles.avatarText}>
                    {item.name.split(" ").map((n: string) => n[0]).join("")}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.workerName}>{item.name}</Text>
                  <Text style={styles.workerRole}>{item.role}</Text>
                </View>
                <Feather name="chevron-right" size={20} color={COLORS.textSecondary} />
              </Pressable>
            )}
          />
        )}
      </SafeAreaView>
    );
  }

  const jobs = jobsQuery.data?.jobs ?? [];
  const myJobs = jobs.filter((j: any) => j.worker?.id === worker.id && j.status !== "completed");
  const otherJobs = jobs.filter((j: any) => j.worker?.id !== worker.id && j.status !== "completed");
  const doneJobs = jobs.filter((j: any) => j.status === "completed");

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <View style={styles.headerRow}>
          <View style={[styles.avatar, { backgroundColor: worker.avatarColor, width: 36, height: 36 }]}>
            <Text style={styles.avatarText}>
              {worker.name.split(" ").map((n) => n[0]).join("")}
            </Text>
          </View>
          <View>
            <Text style={styles.title}>{worker.name}</Text>
            <Text style={styles.subtitle}>{worker.role}</Text>
          </View>
        </View>
        <Pressable onPress={handleSwitchWorker} style={styles.switchBtn}>
          <Feather name="log-out" size={18} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <FlatList
        data={
          [
            { type: "header", title: `My Jobs (${myJobs.length})` },
            ...myJobs.map((j: any) => ({ type: "job", job: j })),
            ...(myJobs.length === 0 ? [{ type: "empty" }] : []),
            { type: "header", title: `Other Active Jobs (${otherJobs.length})` },
            ...otherJobs.map((j: any) => ({ type: "job", job: j })),
            { type: "header", title: `Completed (${doneJobs.length})` },
            ...doneJobs.slice(0, 5).map((j: any) => ({ type: "job", job: j })),
          ] as Array<{ type: string; title?: string; job?: any }>
        }
        keyExtractor={(item, i) =>
          item.type === "job" ? `job-${item.job.id}` : `${item.type}-${i}`
        }
        refreshControl={
          <RefreshControl refreshing={jobsQuery.isFetching} onRefresh={() => jobsQuery.refetch()} tintColor={COLORS.primary} />
        }
        contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 32 }}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return <Text style={styles.sectionHeader}>{item.title}</Text>;
          }
          if (item.type === "empty") {
            return <Text style={styles.emptyText}>No jobs assigned right now.</Text>;
          }
          const job = item.job;
          const meta = STATUS_META[job.status as keyof typeof STATUS_META];
          const deadline = formatCountdown(job.deadline);
          const flagged = job.overdue || job.stuck;
          return (
            <Pressable
              style={[styles.jobCard, flagged && styles.jobCardFlagged]}
              onPress={() => router.push({ pathname: "/job/[id]", params: { id: String(job.id) } })}
            >
              <View style={styles.jobCardTop}>
                <Text style={styles.jobCode}>{job.jobCode}</Text>
                {flagged && <Feather name="alert-triangle" size={16} color="#EF4444" />}
              </View>
              <Text style={styles.jobTitle} numberOfLines={2}>
                {job.title}
              </Text>
              <View style={styles.jobCardBottom}>
                <View style={[styles.statusPill, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}55` }]}>
                  <View style={[styles.dot, { backgroundColor: meta.color }]} />
                  <Text style={[styles.statusPillText, { color: meta.color }]}>{meta.label}</Text>
                </View>
                {deadline && (
                  <Text style={[styles.deadlineText, deadline.overdue && { color: "#EF4444" }]}>
                    {deadline.overdue ? `-${deadline.label} overdue` : `${deadline.label} left`}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: COLORS.border },
  logoBadge: { width: 40, height: 40, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  title: { color: COLORS.text, fontSize: 17, fontWeight: "700" },
  subtitle: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  switchBtn: { padding: 10, marginRight: 8 },
  workerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { color: COLORS.background, fontWeight: "700", fontSize: 14 },
  workerName: { color: COLORS.text, fontWeight: "700", fontSize: 15 },
  workerRole: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  sectionHeader: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700", textTransform: "uppercase", marginTop: 12, marginBottom: 2 },
  emptyText: { color: "#5B6068", fontSize: 13, fontStyle: "italic" },
  jobCard: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14 },
  jobCardFlagged: { borderColor: "#EF444488" },
  jobCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  jobCode: { color: COLORS.primary, fontWeight: "700", fontSize: 12, fontFamily: "monospace" },
  jobTitle: { color: COLORS.text, fontWeight: "600", fontSize: 15, marginTop: 6 },
  jobCardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 11, fontWeight: "700" },
  deadlineText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "600" },
});
