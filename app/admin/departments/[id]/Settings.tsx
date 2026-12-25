"use client";
import { button, secondaryButton } from "@/app/admin/buttons";
import { channels } from "@/lib/notificationHistory";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function Settings({
  id,
  email,
  enabled,
  allowed,
}: {
  id: string;
  email: string;
  enabled: boolean;
  allowed: string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const active = form.has("active");
    const allowedChannels = form.getAll("channel");
    if (!allowedChannels.length) {
      setError("Select at least one channel.");
      return;
    }
    if (
      enabled &&
      !active &&
      !confirm(
        "Disable access? Existing sessions will end and queued emails may fail.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/departments/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active,
          allowedChannels,
          contactEmail: form.get("email"),
        }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Unable to save");
      router.refresh();
      setError("Settings saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={save}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-xl font-semibold">Access settings</h2>
      <label className="block text-sm font-medium">
        Contact email
        <input
          type="email"
          name="email"
          required
          defaultValue={email}
          className="mt-2 block w-full max-w-lg rounded-lg border border-slate-300 p-2"
        />
      </label>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Allowed channels</legend>
        {Object.entries(channels).map(([key, label]) => (
          <label
            key={key}
            className="mr-5 inline-flex items-center gap-2 text-sm"
          >
            <input
              name="channel"
              type="checkbox"
              value={key}
              defaultChecked={allowed.includes(key)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm">
        <input type="checkbox" name="active" defaultChecked={enabled} /> Active
        department
      </label>
      {error && (
        <p
          role="alert"
          className={
            error === "Settings saved." ? "text-emerald-700" : "text-red-700"
          }
        >
          {error}
        </p>
      )}
      <button disabled={busy} className={button}>
        {busy ? "Saving…" : "Save changes"}
      </button>
      <button type="reset" className={secondaryButton + " ml-4"}>
        Cancel
      </button>
    </form>
  );
}
