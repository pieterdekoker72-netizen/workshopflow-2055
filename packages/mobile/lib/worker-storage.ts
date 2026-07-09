import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "workshop-flow:selected-worker";

export interface SelectedWorker {
  id: number;
  name: string;
  role: string;
  avatarColor: string;
}

export async function getSelectedWorker(): Promise<SelectedWorker | null> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setSelectedWorker(worker: SelectedWorker) {
  await AsyncStorage.setItem(KEY, JSON.stringify(worker));
}

export async function clearSelectedWorker() {
  await AsyncStorage.removeItem(KEY);
}
