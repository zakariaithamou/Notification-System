"use client";
import { secondaryButton, dangerButton } from "@/app/admin/buttons";
import { useState } from "react";
const actions = {
  rotate: "Rotate API key",
  revoke: "Revoke API key",
  reset: "Reset password",
};
export default function Credentials({
  id,
  revoked,
}: {
  id: string;
  revoked: boolean;
}) {
  const [disabled, setDisabled] = useState(revoked);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [secret, setSecret] = useState("");
  async function change(action: keyof typeof actions) {
    if (
      !confirm(
        actions[action] +
          "? " +
          (action === "reset"
            ? "Existing sign-ins will end immediately."
            : "The previous API key will stop working immediately."),
      )
    )
      return;
    setBusy(true);
    setMessage("");
    setSecret("");
    try {
      const res = await fetch("/api/departments/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Request failed");
      if (action !== "reset") setDisabled(action === "revoke");
      setSecret(result.data.secret || "");
      setMessage(
        action === "revoke"
          ? "API key revoked."
          : (action === "reset"
              ? "Temporary password expires in 24 hours. "
              : "API key rotated. ") +
              "Copy it now and share securely. It will only appear once.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-semibold">Credentials</h2>
      <p className="text-sm">API key · {disabled ? "Revoked" : "Active"}</p>
      <div className="flex flex-wrap gap-3">
        {(Object.keys(actions) as (keyof typeof actions)[]).map((k) => (
          <button
            className={k === "revoke" ? dangerButton : secondaryButton}
            key={k}
            disabled={busy || (k === "revoke" && disabled)}
            onClick={() => change(k)}
          >
            {actions[k]}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
      {secret && (
        <>
          <code className="block select-all break-all rounded-lg bg-slate-100 p-3">
            {secret}
          </code>
          <button
            className={secondaryButton}
            onClick={() => {
              setSecret("");
              setMessage("");
            }}
          >
            Dismiss credential
          </button>
        </>
      )}
    </section>
  );
}
