import { render } from "preact";
import { useState } from "preact/hooks";
import Admin from "../workspace/app/admin";
const root = document.querySelector("#preview");
const rows = JSON.parse(root.dataset.rows);
let serial = 100;
const items = (names, props = {}) =>
  Array.from(new Set(names)).map((name, i) => ({ name, id: i + 1, ...props }));
const positions = items(
    rows.map((r) => r.job),
    { division_id: 1 },
  ),
  locations = items(
    rows.map((r) => r.location),
    { brand_id: 1 },
  );
const data = {
  brands: items(["JOJO Uji"]),
  companies: items(["CV Uji"], { brand_id: 1 }),
  locations,
  positions,
  divisions: items(["Operasional"]),
  zones: ["Asia/Jakarta", "Asia/Pontianak", "Asia/Makassar", "Asia/Jayapura"],
  reasons: items(["Mengundurkan diri"]),
  recruitment: true,
  canRecruit: true,
  staff: rows.map((r, i) => ({
    name: r.name,
    id: i + 1,
    code: r.code,
    active: true,
    brand_id: 1,
    company_id: 1,
    position_id: positions.find((p) => p.name === r.job).id,
    location_id: locations.find((l) => l.name === r.location).id,
  })),
  jobs: [
    {
      id: "1",
      title: "Crew outlet",
      location: "Outlet Uji A",
      headcount: 2,
      status: "Simulasi",
    },
    {
      id: "2",
      title: "Baker",
      location: "Outlet Uji B",
      headcount: 1,
      status: "Simulasi",
    },
  ],
  applications: Array.from({ length: 8 }, (_, i) => ({
    id: String(i + 1),
    name: "Kandidat 0" + (i + 1),
    title: i % 2 ? "Baker" : "Crew outlet",
    stage: ["Applied", "Screening", "Interview", "Offering"][Math.floor(i / 2)],
    link_state: "Simulasi",
  })),
};
function simulate(f) {
  const { action, name, code, id } = f;
  if (action === "read") {
    const list = data.staff.filter(
      (s) =>
        (!f.brandFilter || s.brand_id == f.brandFilter) &&
        (!f.locationFilter || s.location_id == f.locationFilter) &&
        (!f.state || String(s.active) === f.state) &&
        (s.name + " " + s.code).toLowerCase().includes(f.query.toLowerCase()),
    );
    const activeCount = data.staff.filter((s) => s.active).length;
    const stages = {};
    for (const c of data.applications)
      stages[c.stage] = (stages[c.stage] || 0) + 1;
    return {
      ...data,
      staff: list.slice(f.page * 50, f.page * 50 + 51),
      activeCount,
      inactiveCount: data.staff.length - activeCount,
      stages,
    };
  }
  const item = {
    id: serial++,
    name,
    code,
    brand_id: +f.brand,
    division_id: +f.division,
    company_id: +f.company,
    position_id: +f.position,
    location_id: +f.location,
    active: true,
  };
  const employee = data.staff.find((s) => s.id == id);
  if (action === "create") {
    if (data.staff.some((s) => s.code === code))
      throw Error("Kode sudah digunakan.");
    data.staff.unshift(item);
  } else if (action === "edit")
    Object.assign(employee, { ...item, id: employee.id, code: employee.code });
  else if (action === "exit") employee.active = false;
  else if (action === "stage")
    data.applications.find((c) => c.id === id).stage = f.to;
  else if (action === "job")
    data.jobs.unshift({
      id: item.id,
      title: name,
      headcount: f.count,
      location: locations.find((l) => l.id == f.location).name,
      status: "DRAFT",
    });
  else
    data[
      {
        brand: "brands",
        location: "locations",
        company: "companies",
        position: "positions",
        division: "divisions",
        reason: "reasons",
      }[action]
    ].push(item);
}
function Preview() {
  const [tab, choose] = useState(location.pathname === "/recruitment" ? 2 : 0);
  const menus = ["Human Resources", "Master data", "Recruitment"];
  return (
    <div className="shell">
      <aside>
        <h2>
          <span>JOJO.</span> Workspace
        </h2>
        <small>WORKSPACE</small>
        <nav>
          {menus.map((title, i) => (
            <button
              key={title}
              className={tab === i ? "selected" : ""}
              onClick={() => {
                choose(i);
                history.replaceState(null, "", i === 2 ? "/recruitment" : "/");
              }}
            >
              {title}
            </button>
          ))}
        </nav>
        <small>JOJO GROUP / INTERNAL</small>
      </aside>
      <main>
        <div className="top">
          <span>Workspace　/　{menus[tab]}</span>
          <span className="badge">HR Uji</span>
          <form action="/logout" method="post">
            <button>Keluar</button>
          </form>
        </div>
        <p className="notice">
          Simulasi · {root.dataset.source} · Perubahan hilang saat halaman
          dimuat ulang. Gunakan data fiktif.
        </p>
        <Admin key={tab} tab={tab} token="" owner={true} simulate={simulate} />
      </main>
    </div>
  );
}
render(<Preview />, root);
