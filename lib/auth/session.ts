import { verifyAdminToken } from "./adminToken";
import Department from "@/db/models/Department";
import dbConnect from "@/lib/dbConnect";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

function secret() {
  if (!process.env.SESSION_SECRET)
    throw new Error("Missing session configuration");
  return new TextEncoder().encode(process.env.SESSION_SECRET);
}
const COOKIE_NAME = "session";

export async function createSession(departmentId: string, version = 0) {
  const token = await new SignJWT({ departmentId, version })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(allowTemporary = false) {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  let payload;
  try {
    payload = (
      await jwtVerify(token, secret(), {
        algorithms: ["HS256"],
        requiredClaims: ["exp"],
      })
    ).payload;
  } catch {
    return null;
  }
  const { departmentId, version = 0 } = payload;
  if (
    typeof departmentId !== "string" ||
    !/^[a-f0-9]{24}$/.test(departmentId) ||
    payload.role
  )
    return null;
  await dbConnect();
  const dept = await Department.findOne({ _id: departmentId, active: true })
    .select("sessionVersion passwordExpiresAt")
    .lean();
  if (!dept || (dept.sessionVersion ?? 0) !== version) return null;
  if (
    dept.passwordExpiresAt &&
    (!allowTemporary || dept.passwordExpiresAt <= new Date())
  )
    return null;
  return { departmentId, version: Number(version) };
}

export async function destroySession() {
  (await cookies()).delete(COOKIE_NAME);
}
/////////////////////////////////
//// admin session management
/////////////////////////////////
const ADMIN_COOKIE_NAME = "admin_session";

export async function createAdminSession() {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1d")
    .sign(secret());

  (await cookies()).set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 1,
  });
}

export async function getAdminSession() {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function destroyAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE_NAME);
}
