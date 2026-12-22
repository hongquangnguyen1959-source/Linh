export interface BaziProfile {
  id: string;
  name: string;
  year: number | string;
  month: number | string;
  day: number | string;
  hour: number | string;
  minute?: number | string;
  gender: "male" | "female";
  isLunar: boolean;
  createdAt: number;
  note?: string;
}

const BAZI_STORAGE_KEY = "bazi_profiles";

export async function loadBaziProfiles(): Promise<BaziProfile[]> {
  try {
    const raw = localStorage.getItem(BAZI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Failed to read local bazi profiles:", e);
  }
  return [];
}

export async function saveBaziProfiles(profiles: BaziProfile[]): Promise<void> {
  try {
    localStorage.setItem(BAZI_STORAGE_KEY, JSON.stringify(profiles));
  } catch (e) {
    console.warn("Failed to write bazi profiles to localStorage:", e);
  }
}

export function exportDataToJsonFile(data: any, fileName: string): boolean {
  try {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName.endsWith(".json") ? fileName : `${fileName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (e) {
    console.error("Export failed:", e);
    return false;
  }
}

export function readJsonFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          resolve(parsed);
        } else if (parsed && typeof parsed === "object") {
          const key = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
          if (key && Array.isArray(parsed[key])) {
            resolve(parsed[key]);
          } else {
            resolve([parsed]);
          }
        } else {
          reject(
            new Error("Định dạng file không hợp lệ. Phải là file JSON danh sách lá số.")
          );
        }
      } catch {
        reject(new Error("File không đúng định dạng JSON hợp lệ."));
      }
    };
    reader.onerror = () => reject(new Error("Không thể đọc file."));
    reader.readAsText(file, "UTF-8");
  });
}
