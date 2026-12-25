import mongoose, { Schema, type Model, type InferSchemaType } from "mongoose";
export const actions = {
  login: "Sign in",
  logout: "Sign out",
  password: "Password changed",
  otp: "OTP verification",
  device: "New trusted device",
} as const;
export type Action = keyof typeof actions;
const schema = new Schema({
  departmentId: {
    type: Schema.Types.ObjectId,
    ref: "Department",
    required: true,
  },
  action: {
    type: String,
    enum: Object.keys(actions) as Action[],
    required: true,
  },
  success: { type: Boolean, required: true },
  at: { type: Date, default: Date.now, required: true },
});
schema.index({ at: -1, _id: -1 });
schema.index({ departmentId: 1, at: -1, _id: -1 });
type Entry = InferSchemaType<typeof schema>;
const Activity: Model<Entry> =
  mongoose.models.DepartmentActivity ??
  mongoose.model<Entry>("DepartmentActivity", schema);
export default Activity;
