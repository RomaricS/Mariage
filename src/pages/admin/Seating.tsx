import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { newTableId, saveSeating, useAdmin, watchSeating, type SeatTable, type Seating } from '../../data/admin';
import type { Guest } from '../../lib/model';
import { CloseIcon } from '../../components/Icons';

const EMPTY: Seating = { tables: [], assign: {} };

function csv(rows: string[][]) {
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function tableSize(t: SeatTable) {
  return t.shape === 'long' ? { w: 56 + t.seats * 9, h: 46 } : { w: 66 + t.seats * 3.5, h: 66 + t.seats * 3.5 };
}

export default function SeatingPage() {
  const a = useAdmin();
  const [seating, setSeating] = useState<Seating>(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [tilt, setTilt] = useState(false);
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [q, setQ] = useState('');
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);
  const [dropOver, setDropOver] = useState<string | null>(null);
  const floor = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  useEffect(
    () =>
      watchSeating(
        (s) => {
          setSeating(s);
          setReady(true);
        },
        (e) => setError(e.message),
      ),
    [],
  );

  const save = (next: Seating) => {
    setSeating(next);
    saveSeating(next).catch((e: Error) => setError(e.message));
  };

  const guestById = useMemo(() => new Map(a.guests.map((g) => [g.id, g])), [a.guests]);
  const householdOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const h of a.households) for (const g of [...h.members, ...h.plusOnes]) m.set(g.id, h.name);
    return m;
  }, [a.households]);
  const tableIds = useMemo(() => new Set(seating.tables.map((t) => t.id)), [seating.tables]);
  /** Only assignments that still point at a real guest and a real table. */
  const seatOf = (g: Guest) => (tableIds.has(seating.assign[g.id]) ? seating.assign[g.id] : undefined);
  const seatedAt = (tableId: string) => a.guests.filter((g) => seating.assign[g.id] === tableId);

  const toSeat = a.guests.filter((g) => g.rsvp !== 'declined' && (!onlyConfirmed || g.rsvp === 'confirmed'));
  const unseated = toSeat.filter((g) => !seatOf(g));
  const needle = q.trim().toLowerCase();
  const groups = a.households
    .map((h) => ({
      h,
      people: [...h.members, ...h.plusOnes].filter(
        (g) => unseated.includes(g) && (!needle || (g.name + ' ' + h.name).toLowerCase().includes(needle)),
      ),
    }))
    .filter((x) => x.people.length);

  const sel = seating.tables.find((t) => t.id === selected) ?? null;

  const assign = (ids: string[], tableId: string | null) => {
    const next = { ...seating.assign };
    for (const id of ids) {
      if (tableId) next[id] = tableId;
      else delete next[id];
    }
    save({ ...seating, assign: next });
  };

  const addTable = (shape: SeatTable['shape']) => {
    const i = seating.tables.length;
    const t: SeatTable = {
      id: newTableId(),
      name: `Table ${i + 1}`,
      seats: shape === 'long' ? 10 : 8,
      shape,
      x: 14 + (i % 5) * 18,
      y: 22 + (Math.floor(i / 5) % 4) * 22,
    };
    save({ ...seating, tables: [...seating.tables, t] });
    setSelected(t.id);
  };

  const patchTable = (id: string, patch: Partial<SeatTable>) =>
    save({ ...seating, tables: seating.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  const removeTable = (id: string) => {
    const nextAssign = Object.fromEntries(Object.entries(seating.assign).filter(([, t]) => t !== id));
    save({ tables: seating.tables.filter((t) => t.id !== id), assign: nextAssign });
    setSelected(null);
  };

  /* ----- moving tables on the plan (flat view only) ----- */
  const onDown = (e: ReactPointerEvent, t: SeatTable) => {
    setSelected(t.id);
    if (tilt) return;
    drag.current = { id: t.id, sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const box = floor.current?.getBoundingClientRect();
    if (!d || !box) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    const clamp = (v: number) => Math.min(96, Math.max(4, v));
    setDragPos({ id: d.id, x: clamp(d.ox + (dx / box.width) * 100), y: clamp(d.oy + (dy / box.height) * 100) });
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved && dragPos) patchTable(d.id, { x: Math.round(dragPos.x * 10) / 10, y: Math.round(dragPos.y * 10) / 10 });
    setDragPos(null);
  };

  const exportCsv = () => {
    const rows = [['Table', 'Guest', 'Household', 'RSVP', 'Dietary']];
    for (const t of seating.tables)
      for (const g of seatedAt(t.id)) rows.push([t.name, g.name, householdOf.get(g.id) ?? '', g.rsvp, g.dietary ?? '']);
    for (const g of unseated) rows.push(['(not seated)', g.name, householdOf.get(g.id) ?? '', g.rsvp, g.dietary ?? '']);
    download('seating.csv', csv(rows));
  };

  const seatedCount = toSeat.length - unseated.length;
  const capacity = seating.tables.reduce((n, t) => n + t.seats, 0);

  return (
    <div className="apage">
      <header className="apage__head">
        <div>
          <div className="akicker">
            {seatedCount} of {toSeat.length} seated · {capacity} seats on the plan
          </div>
          <h1 className="admin-h1">Seating</h1>
        </div>
        <div className="row-wrap">
          <button type="button" className="abtn abtn--outline" onClick={() => addTable('round')}>
            + Round table
          </button>
          <button type="button" className="abtn abtn--outline" onClick={() => addTable('long')}>
            + Long table
          </button>
          <button type="button" className="abtn abtn--outline" aria-pressed={tilt} onClick={() => setTilt(!tilt)}>
            {tilt ? 'Flat view' : '3D view'}
          </button>
          <button type="button" className="abtn abtn--navy" onClick={exportCsv} disabled={!seating.tables.length}>
            Export CSV
          </button>
        </div>
      </header>
      {error && (
        <div className="admin-alert" role="alert">
          {error}
        </div>
      )}

      <div className="seating">
        <section className="acard seating__list" aria-label="Guests to seat">
          <div className="acard__row">
            <h2 className="ah2">To seat · {unseated.length}</h2>
          </div>
          <label className="search">
            <span className="sr-only">Search guests</span>
            <input type="search" placeholder="Search a name…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label className="afield afield--check small">
            <input type="checkbox" checked={onlyConfirmed} onChange={(e) => setOnlyConfirmed(e.target.checked)} />
            Only guests who confirmed
          </label>
          <p className="admin-muted small">
            {sel ? `Click a name to seat them at ${sel.name}, or drag it onto any table.` : 'Select a table, then click names — or drag a name onto a table.'}
          </p>
          <div className="seating__people">
            {groups.map(({ h, people }) => (
              <div key={h.key} className="seat-group">
                <div className="seat-group__head">
                  <span>{h.name}</span>
                  {sel && people.length > 1 && (
                    <button type="button" className="linklike small" onClick={() => assign(people.map((p) => p.id), sel.id)}>
                      Seat all {people.length}
                    </button>
                  )}
                </div>
                {people.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`seat-chip${g.rsvp === 'confirmed' ? '' : ' seat-chip--pending'}`}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', g.id)}
                    onClick={() => sel && assign([g.id], sel.id)}
                    title={g.rsvp === 'confirmed' ? 'Confirmed' : 'Has not confirmed yet'}
                  >
                    {g.name}
                    {g.rsvp !== 'confirmed' && <i>?</i>}
                  </button>
                ))}
              </div>
            ))}
            {ready && !groups.length && <p className="admin-muted small">{unseated.length ? 'No match.' : 'Everyone has a seat.'}</p>}
          </div>
        </section>

        <div className="seating__main">
          <div className={`floor-wrap${tilt ? ' is-tilt' : ''}`}>
            <div className="floor" ref={floor} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
              {!seating.tables.length && ready && <p className="floor__empty">Add a table to start your plan.</p>}
              {seating.tables.map((t) => {
                const people = seatedAt(t.id);
                const pos = dragPos?.id === t.id ? dragPos : t;
                const { w, h } = tableSize(t);
                const over = people.length > t.seats;
                return (
                  <div
                    key={t.id}
                    className={`tbl tbl--${t.shape}${selected === t.id ? ' is-selected' : ''}${dropOver === t.id ? ' is-drop' : ''}${over ? ' is-over' : ''}`}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: w, height: h }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${t.name}, ${people.length} of ${t.seats} seats`}
                    onPointerDown={(e) => onDown(e, t)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelected(t.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropOver(t.id);
                    }}
                    onDragLeave={() => setDropOver(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDropOver(null);
                      const id = e.dataTransfer.getData('text/plain');
                      if (guestById.has(id)) assign([id], t.id);
                    }}
                  >
                    <span className="tbl__base" />
                    <span className="tbl__top">
                      {t.shape === 'round' &&
                        Array.from({ length: t.seats }, (_, i) => {
                          const ang = (i / t.seats) * Math.PI * 2 - Math.PI / 2;
                          return (
                            <i
                              key={i}
                              className={i < people.length ? 'is-taken' : ''}
                              style={{ left: `${50 + Math.cos(ang) * 58}%`, top: `${50 + Math.sin(ang) * 58}%` }}
                            />
                          );
                        })}
                    </span>
                    <span className="tbl__label">
                      <b>{t.name}</b>
                      <span>
                        {people.length}/{t.seats}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          {tilt && <p className="admin-muted small">3D view is for looking around — switch to flat view to move tables.</p>}

          {sel && (
            <section className="acard" aria-label={`${sel.name} details`}>
              <div className="grid2">
                <label className="afield">
                  Table name
                  <input value={sel.name} onChange={(e) => patchTable(sel.id, { name: e.target.value })} />
                </label>
                <label className="afield">
                  Seats
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={sel.seats}
                    onChange={(e) => patchTable(sel.id, { seats: Math.min(30, Math.max(1, Number(e.target.value) || 1)) })}
                  />
                </label>
                <label className="afield">
                  Shape
                  <select value={sel.shape} onChange={(e) => patchTable(sel.id, { shape: e.target.value as SeatTable['shape'] })}>
                    <option value="round">Round</option>
                    <option value="long">Long</option>
                  </select>
                </label>
              </div>
              <div className="seat-at">
                {seatedAt(sel.id).map((g) => (
                  <span key={g.id} className={`seat-chip seat-chip--on${g.rsvp === 'declined' ? ' seat-chip--declined' : ''}`}>
                    {g.name}
                    {g.rsvp === 'declined' && <i>declined</i>}
                    <button type="button" aria-label={`Remove ${g.name} from ${sel.name}`} onClick={() => assign([g.id], null)}>
                      <CloseIcon size={12} />
                    </button>
                  </span>
                ))}
                {!seatedAt(sel.id).length && <span className="admin-muted small">Nobody here yet.</span>}
              </div>
              <div className="drawer__actions">
                <button
                  type="button"
                  className="abtn abtn--danger-text"
                  onClick={() => confirm(`Delete ${sel.name}? Its guests go back to the "to seat" list.`) && removeTable(sel.id)}
                >
                  Delete table
                </button>
                <span className={`small ${seatedAt(sel.id).length > sel.seats ? 'seat-warn' : 'admin-muted'}`}>
                  {seatedAt(sel.id).length} of {sel.seats} seats used
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
