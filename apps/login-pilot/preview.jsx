import { render } from "preact";
import { useState } from "preact/hooks";
import Work, { areas, areaName, Switches } from "../workspace/app/work";
import Admin from "../workspace/app/admin";
const root = document.querySelector("#preview");
function Workspace() {
  const [settings, save] = useState(() => JSON.parse(root.dataset.profile));
  const owner = settings.role === "owner",
    admin = owner || settings.role === "hr";
  const [busy, wait] = useState(false);
  const [warning, warn] = useState("");
  const [tab, choose] = useState(location.pathname === "/recruitment" ? 2 : 0);
  const menus = [
    "Human Resources",
    "Master data",
    "Recruitment",
    "Administration",
    ...areas.map(areaName),
  ];
  const visible = (i) =>
    i === 3 ||
    ((admin || areas[i - 4] === "self_service") &&
      settings.active.includes(
        i === 2 ? "recruitment" : i < 2 ? "hr" : areas[i - 4],
      ));
  const current = visible(tab) ? tab : 3;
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
    <div className="shell">
      <aside>
        <h2>
          <span>JOJO.</span> Workspace
        </h2>
        <small>WORKSPACE</small>
        <nav>
          {menus.map(
            (title, i) =>
              visible(i) && (
                <button
                  key={title}
                  className={current === i ? "selected" : ""}
                  onClick={() => {
                    choose(i);
                    history.replaceState(
                      null,
                      "",
                      i === 2 ? "/recruitment" : "/",
                    );
                  }}
                >
                  {title}
                </button>
              ),
          )}
        </nav>
        <small>JOJO GROUP / INTERNAL</small>
      </aside>
      <main>
        <div className="top">
          <span>Workspace　/　{menus[current]}</span>
          <span className="badge">
            {settings.organization + " · " + settings.role.toUpperCase()}
          </span>
          <form action="/logout" method="post">
            <button>Keluar</button>
          </form>
        </div>
        {current === 3 ? (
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
            documents={!!JSON.parse(root.dataset.profile).documents}
            extended
            key={current}
            tab={current}
            token=""
            owner={owner}
          />
        )}
      </main>
    </div>
  );
}
render(<Workspace />, root);
