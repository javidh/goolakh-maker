// Offline feedback queue (D-003): written test-first (D-006).
import test from "node:test";
import assert from "node:assert/strict";
import { createQueue, memoryQueueStore } from "../../app/js/feedback-queue.js";

// A fake server: online flag, records what was sent, answers like scripts/serve.py.
function fakeServer() {
  const srv = { online: true, posts: [], puts: [], inbox: new Set(), n: 0 };
  srv.post = async (item) => {
    if (!srv.online) throw new TypeError("Failed to fetch");
    srv.posts.push(item);
    const stamp = "2026-01-05-100000-" + ++srv.n;
    srv.inbox.add(stamp);
    return { ok: true, status: 200, stamp };
  };
  srv.put = async (stamp, body) => {
    if (!srv.online) throw new TypeError("Failed to fetch");
    if (!srv.inbox.has(stamp)) return { ok: false, status: 404 };
    srv.puts.push({ stamp, ...body });
    return { ok: true, status: 200 };
  };
  return srv;
}

const mk = (srv, store = memoryQueueStore()) => ({ q: createQueue({ store, post: srv.post, put: srv.put, now: () => 1767607200000 }), store });

test("online: send goes straight to the server, nothing queued", async () => {
  const srv = fakeServer();
  const { q } = mk(srv);
  const r = await q.send({ note: "hi", kind: "do" });
  assert.equal(r.status, "sent");
  assert.equal(srv.posts.length, 1);
  assert.equal(srv.posts[0].ts, 1767607200000, "carries the recording time");
  assert.deepEqual(await q.list(), []);
});

test("offline: send is queued, then flushed with offline:true and the original ts", async () => {
  const srv = fakeServer();
  srv.online = false;
  const { q } = mk(srv);
  const r = await q.send({ note: "later", kind: "ask" });
  assert.equal(r.status, "queued");
  assert.equal((await q.list()).length, 1);
  assert.equal(await q.flush(), 0, "still offline: nothing sent");
  assert.equal((await q.list()).length, 1, "kept");
  srv.online = true;
  assert.equal(await q.flush(), 1);
  assert.deepEqual(await q.list(), []);
  assert.equal(srv.posts[0].offline, true);
  assert.equal(srv.posts[0].ts, 1767607200000);
  assert.equal(srv.posts[0].kind, "ask");
});

test("an item is deleted only after a 200; a server error keeps it", async () => {
  const srv = fakeServer();
  const store = memoryQueueStore();
  let fail = true;
  const q = createQueue({ store, post: async (it) => (fail ? { ok: false, status: 500 } : srv.post(it)), put: srv.put, now: () => 1 });
  assert.equal((await q.send({ note: "x" })).status, "queued");
  assert.equal(await q.flush(), 0);
  assert.equal((await q.list()).length, 1);
  fail = false;
  assert.equal(await q.flush(), 1);
  assert.equal((await q.list()).length, 0);
});

test("concurrent flushes send each item once", async () => {
  const srv = fakeServer();
  srv.online = false;
  const { q } = mk(srv);
  await q.send({ note: "a" });
  await q.send({ note: "b" });
  srv.online = true;
  await Promise.all([q.flush(), q.flush(), q.flush()]);
  assert.deepEqual(srv.posts.map((p) => p.note).sort(), ["a", "b"]);
});

test("queued notes can be edited and deleted before they send", async () => {
  const srv = fakeServer();
  srv.online = false;
  const { q } = mk(srv);
  const { id } = await q.send({ note: "typo", kind: "do" });
  await q.update(id, { note: "fixed", kind: "ask" });
  const [it] = await q.list();
  assert.equal(it.note, "fixed");
  assert.equal(it.kind, "ask");
  const other = await q.send({ note: "drop me" });
  await q.remove(other.id);
  srv.online = true;
  await q.flush();
  assert.deepEqual(srv.posts.map((p) => p.note), ["fixed"]);
});

test("editing a sent note offline queues the edit; flush PUTs it; a 404 sends it as a new note", async () => {
  const srv = fakeServer();
  const { q } = mk(srv);
  const sent = await q.send({ note: "v1" });
  srv.online = false;
  const e = await q.editSent(sent.stamp, { note: "v2", kind: "ask" });
  assert.equal(e.status, "queued");
  srv.online = true;
  await q.flush();
  assert.deepEqual(srv.puts, [{ stamp: sent.stamp, note: "v2", kind: "ask" }]);
  // the team already took the note: PUT 404 -> new POST with the text
  srv.online = false;
  await q.editSent(sent.stamp, { note: "v3" });
  srv.inbox.clear();
  srv.online = true;
  await q.flush();
  assert.equal(srv.posts.at(-1).note, "v3");
  assert.deepEqual(await q.list(), []);
});

test("editSent online PUTs straight away", async () => {
  const srv = fakeServer();
  const { q } = mk(srv);
  const sent = await q.send({ note: "v1" });
  assert.equal((await q.editSent(sent.stamp, { note: "v2" })).status, "sent");
  assert.equal(srv.puts.length, 1);
});
