import test from "node:test";
import assert from "node:assert/strict";
process.env.MONGO_URI_TEST = process.env.MONGO_URI =
  "mongodb://127.0.0.1:1/test";
const { activityQuery, activityFilter, recordActivity, activityReport } =
  await import("../services/departmentActivity.service");
const { default: Activity } = await import("../db/models/DepartmentActivity");
test("activity filters validate dates, action and department", () => {
  for (const f of [
    { from: "2026-02-30" },
    { from: "2026-01-02", to: "2026-01-01" },
    { action: "unknown" },
    { departmentId: "abc" },
    { page: 0 },
  ])
    assert.equal(activityQuery.safeParse(f).success, false);
  assert.deepEqual(activityFilter(activityQuery.parse({})), {});
  assert.deepEqual(
    activityFilter(
      activityQuery.parse({
        from: "2026-01-01",
        to: "2026-01-01",
        outcome: "failed",
        action: "otp",
      }),
    ),
    {
      action: "otp",
      success: false,
      at: {
        $gte: new Date("2025-12-31T23:00Z"),
        $lt: new Date("2026-01-01T23:00Z"),
      },
    },
  );
});
test("only department event metadata is stored and failures remain separate", async (t) => {
  const old = global.mongoose.conn;
  global.mongoose.conn = {} as NonNullable<typeof global.mongoose.conn>;
  t.after(() => {
    global.mongoose.conn = old;
  });
  const id = "123456789012345678901234";
  const entries: object[] = [];
  t.mock.method(Activity, "create", async (data: object) => entries.push(data));
  await recordActivity(id, "login", false);
  assert.deepEqual(entries, [
    { departmentId: id, action: "login", success: false },
  ]);
  const chain = {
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
      return entries;
    },
  };
  t.mock.method(Activity, "find", () => chain);
  t.mock.method(Activity, "countDocuments", async () => 1);
  t.mock.method(Activity, "aggregate", async () => [
    { _id: { action: "login", success: false }, count: 1 },
    { _id: { action: "otp", success: false }, count: 3 },
  ]);
  const report = await activityReport(activityQuery.parse({}));
  assert.equal(report.failed, 1);
  assert.equal(report.otp, 3);
  assert.equal(report.signIns, 0);
  t.mock.method(Activity, "create", async () => {
    throw Error("offline");
  });
  t.mock.method(console, "error", () => {});
  await assert.doesNotReject(recordActivity(id, "logout"));
});
