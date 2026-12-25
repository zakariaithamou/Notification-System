import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { Temporal } from "@js-temporal/polyfill";
import { query, range, summarize } from "../lib/adminReport";
import { verifyAdminToken } from "../lib/auth/adminToken";
import { NextRequest } from "next/server";
import { middleware } from "../middleware";
process.env.SESSION_SECRET = "unit-test-only-secret";
process.env.MONGO_URI_TEST = "mongodb://127.0.0.1:27017/unit";
process.env.MONGO_URI = process.env.MONGO_URI_TEST;
process.env.ADMIN_API_KEY = "unit-test-only-key";
async function sign(
  payload: Record<string, string>,
  expiry = "5m",
  secret = process.env.SESSION_SECRET,
) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiry)
    .sign(new TextEncoder().encode(secret));
}
test("only an unexpired admin session is accepted", async () => {
  const claim = { role: "admin" };
  for (const token of [
    undefined,
    "invalid",
    await sign({ departmentId: "example" }),
    await sign(claim, "-1h"),
    await sign(claim, "1h", "wrong"),
    await sign({ role: "student" }),
  ])
    assert.equal(await verifyAdminToken(token), null);
  assert.equal((await verifyAdminToken(await sign(claim)))?.role, "admin");
});
test("admin pages redirect on invalid cookie, login remains public", async () => {
  for (const [path, status] of [
    ["/admin", 307],
    ["/admin/departments", 307],
    ["/admin/login", 200],
  ] as const) {
    const req = new NextRequest("http://localhost" + path, {
      headers: { cookie: "admin_session=invalid" },
    });
    assert.equal((await middleware(req)).status, status);
  }
});
test("invalid filters cannot silently broaden a report", () => {
  for (const bad of [
    { page: -1 },
    { days: 91 },
    { days: "7x" },
    { channel: "unknown" },
    { departmentId: "abc" },
    { status: "x" },
  ])
    assert.equal(query.safeParse(bad).success, false);
  assert.equal(query.parse({ days: "30", status: "scheduled" }).days, 30);
});
test("Casablanca calendar days include today across the year boundary", () => {
  const { dates, from } = range(
    7,
    Temporal.ZonedDateTime.from("2026-01-02T03:00[Africa/Casablanca]"),
  );
  assert.equal(dates[0], "2025-12-27");
  assert.equal(dates[6], "2026-01-02");
  assert.equal(from.toISOString(), "2025-12-26T23:00:00.000Z");
});
test("delivery rate excludes unsent jobs, empty days stay visible", () => {
  const result = summarize(
    [
      { _id: { date: "a", status: "sent" }, count: 4, sent: 4, delivered: 3 },
      {
        _id: { date: "a", status: "scheduled" },
        count: 7,
        sent: 0,
        delivered: 0,
      },
    ],
    ["a", "b"],
  );
  assert.deepEqual(result.summary, {
    total: 11,
    totalSent: 4,
    deliverabilityRate: 75,
  });
  assert.equal(result.timeline[1].sent, 0);
  assert.equal(result.totals.scheduled, 7);
  assert.equal(summarize([], []).summary.deliverabilityRate, 0);
});
test("admin API key works and credential operations reject invalid parameters before writing", async () => {
  const { requireAdmin } = await import("../lib/auth/requireAdmin");
  assert.equal(
    await requireAdmin(
      new Request("http://localhost", {
        headers: { "x-api-key": "unit-test-only-key" },
      }),
    ),
    "api",
  );
  const { credentials, updateDepartmentService, listing } =
    await import("../services/department.service");
  const id = "123456789012345678901234";
  await assert.rejects(credentials(id, "unknown", "test"), {
    name: "ZodError",
  });
  await assert.rejects(credentials("invalid", "reset", "test"), {
    name: "ZodError",
  });
  await assert.rejects(
    updateDepartmentService(id, { apiKeyHash: "x" }, "test"),
    { name: "ZodError" },
  );
  await assert.rejects(
    updateDepartmentService(id, { allowedChannels: [] }, "test"),
    { name: "ZodError" },
  );
  assert.equal(listing.safeParse({ page: 0 }).success, false);
});
test("department list and profile queries only request public fields", async (t) => {
  const { default: Department } = await import("../db/models/Department");
  const { getAllDepartmentsService, getDepartmentByIdService } =
    await import("../services/department.service");
  const globalCache = global.mongoose;
  const old = globalCache.conn;
  globalCache.conn = {} as NonNullable<typeof globalCache.conn>;
  t.after(() => {
    globalCache.conn = old;
  });
  const projections: string[] = [];
  const chain = {
    select(fields: string) {
      projections.push(fields);
      return this;
    },
    sort() {
      return this;
    },
    skip() {
      return this;
    },
    limit() {
      return this;
    },
    lean() {
      return [];
    },
  };
  t.mock.method(Department, "find", () => chain);
  t.mock.method(Department, "findById", () => chain);
  t.mock.method(Department, "countDocuments", async () => 0);
  await getAllDepartmentsService({});
  await getDepartmentByIdService("123456789012345678901234");
  assert.equal(projections.length, 2);
  for (const fields of projections) {
    assert.match(fields, /^name /);
    assert.doesNotMatch(
      fields,
      /Hash|otp|trustedDevices|password|sessionVersion/,
    );
  }
});

test("rotation replaces the hash, revocation discards the key, reset invalidates existing sessions", async (t) => {
  const { default: Department } = await import("../db/models/Department");
  const { default: Event } = await import("../db/models/AdminEvent");
  const { credentials } = await import("../services/department.service");
  const { createHash } = await import("node:crypto");
  const { verifyPassword } = await import("../utils/password");
  const old = global.mongoose.conn;
  global.mongoose.conn = {} as NonNullable<typeof global.mongoose.conn>;
  t.after(() => {
    global.mongoose.conn = old;
  });
  const events: object[] = [];
  t.mock.method(Event, "create", async (data: object) => {
    events.push(data);
    return { save: async () => {} };
  });
  const writes: {
    $set: { apiKeyHash: string; apiKeyRevoked: boolean; passwordHash: string };
    $inc: { sessionVersion: number };
    $unset: object;
  }[] = [];
  t.mock.method(
    Department,
    "updateOne",
    async (_filter: unknown, data: (typeof writes)[number]) => {
      writes.push(data);
      return { matchedCount: 1 };
    },
  );
  const id = "123456789012345678901234";
  const key = (await credentials(id, "rotate", "admin")).secret;
  assert.ok(key);
  assert.equal(
    writes[0].$set.apiKeyHash,
    createHash("sha256").update(key).digest("hex"),
  );
  assert.equal(writes[0].$set.apiKeyRevoked, false);
  assert.equal((await credentials(id, "revoke", "admin")).secret, null);
  assert.equal(writes[1].$set.apiKeyRevoked, true);
  assert.notEqual(writes[1].$set.apiKeyHash, writes[0].$set.apiKeyHash);
  const pw = (await credentials(id, "reset", "admin")).secret;
  assert.ok(pw);
  assert.equal(await verifyPassword(pw, writes[2].$set.passwordHash), true);
  assert.equal(writes[2].$inc.sessionVersion, 1);
  assert.deepEqual(writes[2].$unset, { trustedDevices: 1, otp: 1 });
  assert.equal(events.length, 3);
  for (const secret of [key, pw])
    assert.equal(JSON.stringify([events, writes]).includes(secret), false);
});
