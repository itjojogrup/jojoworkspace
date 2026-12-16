import Ledger from "./ledger";
import Team from "./team";
import { render } from "preact";
import { useState } from "preact/hooks";
import Work, { areas, areaName, Switches } from "../workspace/app/work";
import WorkspaceShell, { SignOut } from "../workspace/app/workspace-shell";
import Administration, { adminMenus } from "../workspace/app/administration";
import Admin from "../workspace/app/admin";
const root = document.querySelector("#preview");
function Workspace() {
  const [settings, save] = useState(() => JSON.parse(root.dataset.profile));
  const owner = settings.role === "owner",
    admin = owner || settings.role === "hr";
  const [busy, wait] = useState(false);
  const [warning, warn] = useState("");
  const [gap, focusGap] = useState("");
  const [tab, choose] = useState(location.pathname === "/recruitment" ? 2 : 0);
  const menus = [
    "Data karyawan",
    "Data master",
    "Rekrutmen",
    "Pengaturan modul",
    ...areas.map(areaName),
    ...adminMenus,
    "Struktur organisasi",
    "Inventaris aset",
    "Checklist karyawan",
  ];
  const adminStart = 4 + areas.length;
  const workAreas = {
    operations_manager: ["operations", "performance", "attendance"],
    area_manager: ["operations", "performance", "attendance"],
    outlet_supervisor: ["operations", "performance", "attendance"],
    payroll: ["finance"],
    finance: ["finance"],
    training: ["training"],
  };
  const teamIndex = adminStart + adminMenus.length;
  const visible = (i) =>
    i > teamIndex
      ? owner && settings.active.includes("hr")
      : i === teamIndex
        ? settings.active.includes("hr") &&
          (admin ||
            [
              "operations_manager",
              "area_manager",
              "outlet_supervisor",
            ].includes(settings.role))
        : i >= adminStart
          ? owner || (settings.role === "auditor" && i === adminStart + 3)
          : i === 3 ||
            ((admin ||
              (settings.role === "recruiter" && i === 2) ||
              areas[i - 4] === "self_service" ||
              workAreas[settings.role]?.includes(areas[i - 4])) &&
              settings.active.includes(
                i === 2 ? "recruitment" : i < 2 ? "hr" : areas[i - 4],
              ));
  const fallback = menus.findIndex((_, i) => i !== 3 && visible(i));
  const current = visible(tab)
    ? tab
    : settings.role === "auditor"
      ? adminStart + 3
      : fallback < 0
        ? 3
        : fallback;
  async function change(id) {
    if (!owner || busy) return;
    wait(true);
    warn("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          module: id,
          revision: settings.revision,
          enabled: !settings.active.includes(id),
        }),
      });
      if (res.status === 401) return location.reload();
      if (!res.ok) throw Error();
      save(await res.json());
    } catch {
      warn(
        "Pengaturan belum terkonfirmasi. Muat ulang dan periksa dependensi modul.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <WorkspaceShell
      current={current}
      menus={menus}
      busy={busy}
      visible={visible}
      organization={settings.organization}
      role={settings.role}
      select={(i) => {
        focusGap("");
        choose(i);
        history.replaceState(null, "", i === 2 ? "/recruitment" : "/");
      }}
      actions={
        <details style={{ position: "relative" }}>
          <summary
            aria-label="Pilihan keluar"
            style={{ cursor: "pointer", display: "flex", padding: "9px" }}
          >
            <SignOut />
          </summary>
          <form
            action="/logout"
            method="post"
            style={{
              position: "absolute",
              right: 0,
              top: "100%",
              zIndex: 50,
              background: "white",
              padding: "8px",
              borderRadius: "12px",
              boxShadow: "0 4px 20px #0002",
              whiteSpace: "nowrap",
            }}
          >
            <button type="submit">Keluar dari perangkat ini</button>
            <button type="submit" formaction="/logout-all">
              Keluar dari semua perangkat
            </button>
          </form>
        </details>
      }
    >
      {current > teamIndex ? (
        <Ledger key={current} asset={current === teamIndex + 1} onBusy={wait} />
      ) : current === teamIndex ? (
        <Team
          owner={owner}
          onBusy={wait}
          review={
            admin
              ? (value) => {
                  focusGap(value);
                  choose(0);
                  window.scrollTo(0, 0);
                }
              : null
          }
        />
      ) : current >= adminStart ? (
        <Administration
          key={current}
          menu={current - adminStart}
          onBusy={wait}
        />
      ) : current === 3 ? (
        <>
          <div className="heading">
            <div>
              <h1>Pengaturan modul</h1>
              <p>
                Perubahan disimpan untuk organisasi ini. Menonaktifkan modul
                tidak menghapus data.
              </p>
            </div>
          </div>
          {!visible(tab) && (
            <p role="alert">
              {menus[tab]} sedang nonaktif. Aktifkan modul untuk membuka menu
              ini.
            </p>
          )}
          {warning && <p role="alert">{warning}</p>}
          <Switches
            active={settings.active}
            disabled={!owner || busy}
            change={change}
          />
        </>
      ) : current >= 4 ? (
        <Work key={current} area={areas[current - 4]} role={settings.role} />
      ) : (
        <Admin
          initialGap={current === 0 ? gap : ""}
          documents={!!JSON.parse(root.dataset.profile).documents}
          extended
          key={current}
          tab={current}
          token=""
          owner={owner}
        />
      )}
    </WorkspaceShell>
  );
}
render(<Workspace />, root);
