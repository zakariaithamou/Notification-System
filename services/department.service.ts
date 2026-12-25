import { z } from "zod";
import { randomBytes } from "node:crypto";
import Department from "@/db/models/Department";
import { generateApiKey } from "@/utils/crypto";
import { hashPassword } from "@/utils/password";
import { audited } from "./audit.service";
import dbConnect from "@/lib/dbConnect";
import { pageSize } from "@/lib/notificationHistory";
const fields =
  "name contactEmail active allowedChannels createdAt updatedAt programType filieres apiKeyRevoked";
const channel = z.enum(["email", "sms", "push", "whatsapp"]);
const profile = z.object({
  contactEmail: z.email().toLowerCase(),
  allowedChannels: z.array(channel).min(1).max(4),
});
const tracks = z
  .array(
    z.object({
      name: z.string().trim().min(1),
      code: z.string().trim().min(1),
    }),
  )
  .default([]);
const create = profile.extend({
  name: z.string().trim().min(2).max(120),
  programType: z.enum(["licence_master", "prepa_ingenieur"]),
  filieres: z
    .object({ licence: tracks, master: tracks, ingenieur: tracks })
    .optional(),
});
const update = profile.extend({ active: z.boolean() }).partial().strict();
export const idSchema = z.string().regex(/^[a-f\d]{24}$/i);
export const listing = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  q: z.string().trim().max(100).default(""),
  active: z.enum(["true", "false", ""]).default(""),
  channel: z.union([channel, z.literal("")]).default(""),
});
function temporary() {
  return randomBytes(16).toString("base64url");
}
function expires() {
  return new Date(Date.now() + 86400000);
}
export async function createDepartmentService(input: unknown, actor: string) {
  const body = create.parse(input);
  return audited(actor, "Create department", body.name, async () => {
    if (
      await Department.exists({ name: body.name }).collation({
        locale: "en",
        strength: 2,
      })
    )
      throw new Error("DUPLICATE_ERROR: Department name already exists.");
    const temporaryPassword = temporary();
    const { rawKey, keyHash } = generateApiKey();
    const dept = await Department.create({
      ...body,
      apiKeyHash: keyHash,
      passwordHash: await hashPassword(temporaryPassword),
      passwordExpiresAt: expires(),
    });
    return {
      id: dept.id,
      ...body,
      active: dept.active,
      createdAt: dept.createdAt,
      apiKey: rawKey,
      temporaryPassword,
    };
  });
}
export async function getAllDepartmentsService(input: unknown) {
  const { page, q, active, channel } = listing.parse(input);
  await dbConnect();
  const match = new RegExp(q.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"), "i");
  const filter = {
    ...(q && { $or: [{ name: match }, { contactEmail: match }] }),
    ...(active && { active: active === "true" }),
    ...(channel && { allowedChannels: channel }),
  };
  const [items, total] = await Promise.all([
    Department.find(filter)
      .select("name contactEmail active allowedChannels createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Department.countDocuments(filter),
  ]);
  return { items, total, page, pageSize };
}
export async function getDepartmentByIdService(id: string) {
  idSchema.parse(id);
  await dbConnect();
  const dept = await Department.findById(id).select(fields).lean();
  if (!dept) throw new Error("NOT_FOUND_ERROR: Department not found");
  return dept;
}
export async function updateDepartmentService(
  id: string,
  input: unknown,
  actor: string,
) {
  idSchema.parse(id);
  const changes = update.parse(input);
  if (!Object.keys(changes).length)
    throw new Error("VALIDATION_ERROR: No changes");
  return audited(
    actor,
    "Edit " +
      Object.keys(changes).join(", ") +
      (changes.active === undefined
        ? ""
        : changes.active
          ? " (enabled)"
          : " (disabled)"),
    id,
    async () => {
      const before = await getDepartmentByIdService(id);
      const invalidate =
        changes.active === false ||
        (changes.contactEmail && changes.contactEmail !== before.contactEmail);
      const dept = await Department.findOneAndUpdate(
        { _id: id, contactEmail: before.contactEmail },
        {
          $set: changes,
          ...(invalidate && {
            $inc: { sessionVersion: 1 },
            $unset: { trustedDevices: 1, otp: 1 },
          }),
        },
        { new: true, runValidators: true },
      )
        .select(fields)
        .lean();
      if (!dept)
        throw new Error(
          "DUPLICATE_ERROR: Department changed. Reload this page.",
        );
      return dept;
    },
  );
}
export async function credentials(id: string, input: unknown, actor: string) {
  idSchema.parse(id);
  const action = z.enum(["rotate", "revoke", "reset"]).parse(input);
  return audited(
    actor,
    action === "reset"
      ? "Reset password"
      : action === "rotate"
        ? "Rotate key"
        : "Revoke key",
    id,
    async () => {
      const { rawKey, keyHash } = generateApiKey();
      const password = temporary();
      const changes =
        action === "reset"
          ? {
              $set: {
                passwordHash: await hashPassword(password),
                passwordExpiresAt: expires(),
              },
              $unset: { trustedDevices: 1, otp: 1 },
              $inc: { sessionVersion: 1 },
            }
          : {
              $set: { apiKeyHash: keyHash, apiKeyRevoked: action === "revoke" },
            };
      const result = await Department.updateOne({ _id: id }, changes);
      if (!result.matchedCount)
        throw new Error("NOT_FOUND_ERROR: Department not found");
      return {
        secret:
          action === "reset" ? password : action === "rotate" ? rawKey : null,
      };
    },
  );
}
