import mongoose, { Schema, type Model, type InferSchemaType } from "mongoose";
const schema = new Schema({
  actor: { type: String, required: true },
  action: { type: String, required: true },
  target: String,
  outcome: { type: String, default: "started" },
  at: { type: Date, default: Date.now, index: true },
});
type Event = InferSchemaType<typeof schema>;
export default (mongoose.models.AdminEvent as Model<Event> | undefined) ??
  mongoose.model("AdminEvent", schema);
