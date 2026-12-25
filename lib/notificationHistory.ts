export const channels = {
  email: "Email",
  sms: "SMS",
  push: "Push",
  whatsapp: "WhatsApp",
};
export const statuses = {
  scheduled: "bg-violet-50 text-violet-800",
  pending: "bg-amber-50 text-amber-800",
  sending: "bg-indigo-50 text-indigo-800",
  sent: "bg-blue-50 text-blue-800",
  delivered: "bg-emerald-50 text-emerald-800",
  opened: "bg-cyan-50 text-cyan-800",
  failed: "bg-red-50 text-red-800",
  retrying: "bg-purple-50 text-purple-800",
  cancelled: "bg-slate-100 text-slate-700",
};
export const periods = [7, 15, 30, 90];
export const pageSize = 20;
export interface HistoryResult {
  total: number;
  page: number;
  items: {
    _id: string;
    renderedSubject?: string;
    channel: keyof typeof channels;
    status: keyof typeof statuses;
    firstRecipient?: string;
    recipientCount: number;
    createdAt: string;
  }[];
}
