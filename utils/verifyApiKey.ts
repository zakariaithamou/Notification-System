import dbConnect from "@/lib/dbConnect";
import Department from "@/db/models/Department";
import crypto from "crypto";

export const verifyApiKey = async (apiKey: string) => {
  await dbConnect();

  // Hash the incoming key exactly how it was hashed during creation
  const hashedIncomingKey = crypto
    .createHash("sha256")
    .update(apiKey)
    .digest("hex");

  const department = await Department.findOne({
    apiKeyRevoked: { $ne: true },
    apiKeyHash: hashedIncomingKey,
    active: true,
  });
  if (department) return department;
  throw new Error("UNAUTHORIZED: Invalid API key");
};
