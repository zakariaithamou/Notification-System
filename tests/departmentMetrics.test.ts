import test from "node:test";
import assert from "node:assert/strict";
import { query, range } from "../lib/adminReport";
process.env.MONGO_URI_TEST = process.env.MONGO_URI =
  "mongodb://127.0.0.1:1/test";
test("one aggregation combines daily totals and separates departments including empty ones", async (t) => {
  const { departmentMetrics } = await import("../services/adminReport.service");
  const { default: Notification } = await import("../db/models/Notification");
  const cache = global.mongoose;
  const old = cache.conn;
  cache.conn = {} as NonNullable<typeof cache.conn>;
  t.after(() => {
    cache.conn = old;
  });
  const list = ["A", "B", "C"].map((name, i) => ({
    name,
    id: String(i + 1).repeat(24),
  }));
  const date = range(7).dates[5];
  const aggregate = t.mock.method(Notification, "aggregate", async () =>
    [2, 3].map((count, i) => ({
      _id: { date, status: "sent", departmentId: list[i].id },
      count,
      sent: count,
      delivered: i ? 0 : 2,
    })),
  );
  const f = query.parse({ channel: "email" });
  const result = await departmentMetrics(f, list);
  assert.equal(aggregate.mock.callCount(), 1);
  assert.equal(result.total.timeline[5].sent, 5);
  assert.equal(result.total.summary.deliverabilityRate, 40);
  assert.deepEqual(
    result.departments.map((d) => d.report.summary.total),
    [2, 3, 0],
  );
  const selected = await departmentMetrics(
    { ...f, departmentId: list[1].id },
    list,
  );
  assert.equal(selected.total.summary.total, 5);
  assert.deepEqual(
    selected.departments.map((d) => d.name),
    ["B"],
  );
});
