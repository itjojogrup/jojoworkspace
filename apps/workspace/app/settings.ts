export const catalog = [
  ["hr", "HR Management", "Karyawan, kontrak dan surat"],
  ["finance", "Finance & Payroll", "Periode dan verifikasi payroll"],
  ["attendance", "Attendance", "Jadwal dan koreksi kehadiran"],
  ["operations", "Operations", "Planning, laporan dan target"],
  ["performance", "Performance", "Evaluasi dan tindak lanjut"],
  ["training", "Learning & Training", "Rencana dan evaluasi pelatihan"],
  ["recruitment", "Recruitment", "Lowongan dan seleksi kandidat"],
  ["self_service", "Employee Self-Service", "Pengajuan cuti dan surat"],
] as const;

export type Id = (typeof catalog)[number][0];
const modes = ["manual", "import", "integrated", "hybrid"] as const;
export type Mode = (typeof modes)[number];
export type Settings = { active: Id[]; mode: Mode };
export const defaults: Settings = { active: ["hr", "finance"], mode: "manual" };

export function needsAttendance(mode: Mode) {
  return mode === "integrated" || mode === "hybrid";
}

export function parseSettings(raw: string): Settings {
  const { active, mode } = JSON.parse(raw);
  if (
    !Array.isArray(active) ||
    new Set(active).size !== active.length ||
    !active.every((id) => catalog.some(([key]) => key === id)) ||
    !modes.includes(mode) ||
    (needsAttendance(mode) && !active.includes("attendance"))
  ) {
    throw new Error("Invalid module preferences");
  }
  return { active, mode };
}

export function toggle(
  settings: Settings,
  id: Id,
  allowManual = false,
): Settings | null {
  const { active, mode } = settings;
  const removing = active.includes(id);
  const conflict = removing && id === "attendance" && needsAttendance(mode);
  if (conflict && !allowManual) return null;
  return {
    active: removing ? active.filter((key) => key !== id) : [...active, id],
    mode: conflict ? "manual" : mode,
  };
}
