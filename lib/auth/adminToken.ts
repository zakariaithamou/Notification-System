import { jwtVerify } from "jose";
export async function verifyAdminToken(token?: string) {
  if (!token || !process.env.SESSION_SECRET) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.SESSION_SECRET),
      { algorithms: ["HS256"], requiredClaims: ["exp"] },
    );
    return payload.role === "admin" && !payload.departmentId
      ? { role: "admin" as const }
      : null;
  } catch {
    return null;
  }
}
