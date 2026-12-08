// Offline queue for feedback notes (D-003, mirrors P-001 D-068/D-077/D-080). No DOM: the store and the two network
// calls are injected, so tests run in node and feedback.js wires in IndexedDB and fetch.
//   store: { all(): Promise<item[]>, put(item): Promise, del(id): Promise }
//   post(body) -> { ok, status, stamp? }   (POST /feedback)      put(stamp, {note, kind}) -> { ok, status }   (PUT /feedback/<stamp>)
// post/put may throw (offline). An item leaves the store only after the server said ok.
// Items: { id, type: "note", ts, ...body }  or  { id, type: "edit", ts, stamp, note, kind }.

export function memoryQueueStore() {
  const m = new Map();
  return {
    all: async () => [...m.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)),
    put: async (it) => { m.set(it.id, { ...it }); },
    del: async (id) => { m.delete(id); },
  };
}

let seq = 0;
const newId = (ts) => `${ts.toString(36)}-${(++seq).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function createQueue({ store, post, put, now = () => Date.now() }) {
  const tryCall = async (fn) => { try { return await fn(); } catch (e) { return { ok: false, status: 0, offline: true }; } };
  let running = null;

  async function send(body) {
    const ts = body.ts || now();
    const r = await tryCall(() => post({ ...body, ts }));
    if (r.ok) return { status: "sent", stamp: r.stamp };
    const id = newId(ts);
    await store.put({ ...body, id, type: "note", ts });
    return { status: "queued", id };
  }

  async function editSent(stamp, { note, kind }) {
    const body = { note, kind };
    const r = await tryCall(() => put(stamp, body));
    if (r.ok) return { status: "sent" };
    if (r.status === 404) return send({ note, kind });
    const ts = now();
    const id = newId(ts);
    await store.put({ id, type: "edit", ts, stamp, note, kind });
    return { status: "queued", id };
  }

  async function flushOnce() {
    let sent = 0;
    for (const it of await store.all()) {
      let r;
      if (it.type === "edit") {
        r = await tryCall(() => put(it.stamp, { note: it.note, kind: it.kind }));
        if (!r.ok && r.status === 404) {
          const { id, type, stamp, ...rest } = it;
          r = await tryCall(() => post({ ...rest, offline: true }));
        }
      } else {
        const { id, type, ...rest } = it;
        r = await tryCall(() => post({ ...rest, offline: true }));
      }
      if (r.ok) { await store.del(it.id); sent++; }
      else if (r.offline) break; // no network: try the rest next time
    }
    return sent;
  }

  /** Send everything queued; concurrent calls share one run. Resolves to the number sent. */
  function flush() {
    if (!running) running = flushOnce().finally(() => { running = null; });
    return running;
  }

  return {
    send, editSent, flush,
    list: () => store.all(),
    update: async (id, patch) => {
      const it = (await store.all()).find((x) => x.id === id);
      if (it) await store.put({ ...it, ...patch, id });
    },
    remove: (id) => store.del(id),
  };
}
