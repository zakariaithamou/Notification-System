import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type Values = Record<string, string>;
type PreviewProps = {
  template?: {
    subject?: string;
    body: string;
    channel: string;
    templateType: "single" | "diffusion";
  };
  department?: string;
  recipients: { email: string; variables: Values }[];
  variables: Values;
};

const sample = {
  firstName: "Sara",
  lastName: "Amrani",
  email: "sara@example.com",
  phone: "+1 202 555 0142",
};

// Use the same literal replacement for the preview and the queued message.
export function fillVariables(text: string, values: Values) {
  return text.replace(/\{\{([^}]+)\}\}/g, (token, key: string) => {
    const name = key.trim();
    return Object.hasOwn(values, name) && values[name] !== ""
      ? values[name]
      : token;
  });
}

function EmailBody({ body }: { body: string }) {
  // Parse in an inert template. Prevent navigation, remote content and scripts.
  const content = document.createElement("template");
  content.innerHTML = body;
  content.content
    .querySelectorAll("meta,base,link,iframe,object,embed,script,form,svg,math")
    .forEach((node) => node.remove());
  content.content
    .querySelectorAll("a,area")
    .forEach((node) => node.removeAttribute("href"));
  const page = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><style>body{margin:0;color:#334155;font:14px/1.65 system-ui;overflow-wrap:anywhere}img,table{max-width:100%}a{color:#1d4ed8;text-decoration:underline}</style>${content.innerHTML}`;
  return (
    <iframe
      title="Email body preview"
      sandbox=""
      referrerPolicy="no-referrer"
      className="block h-[55vh] w-full border-0"
      srcDoc={page}
    />
  );
}

export function MessagePreview({
  template,
  department,
  recipients,
  variables,
}: PreviewProps) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, recipients.length - 1);
  const [expanded, setExpanded] = useState(false);
  const group = template?.templateType === "diffusion";
  const recipient = recipients[index];
  const values = group
    ? { ...variables, ...sample }
    : (recipient?.variables ?? {});
  const subject = fillVariables(template?.subject ?? "", values);
  const body = fillVariables(template?.body ?? "", values);
  const missing = Array.from(
    new Set(
      Array.from((subject + " " + body).matchAll(/\{\{([^}]+)\}\}/g), (m) =>
        m[1].trim(),
      ),
    ),
  );
  return (
    <div>
      <button
        type="button"
        disabled={!template}
        aria-expanded={expanded}
        aria-controls="message-preview"
        onClick={() => setExpanded((open) => !open)}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-blue-900 bg-white px-4 py-3 text-sm font-medium text-blue-900 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {expanded ? <EyeOff size={18} /> : <Eye size={18} />}
        {expanded
          ? "Hide preview"
          : !template || template.channel === "email"
            ? "Preview email"
            : "Preview message"}
      </button>
      <div id="message-preview" hidden={!expanded}>
        {expanded && template && (
          <section
            aria-label="Message preview"
            className="text-sm text-slate-700"
          >
            {group ? (
              <p className="mt-4 rounded-lg bg-blue-50 p-3 text-blue-900">
                Sample student data. Each student&apos;s details are filled in
                at delivery.
              </p>
            ) : (
              recipients.length > 1 && (
                <label className="mt-4 block font-medium">
                  Preview recipient
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2"
                    value={index}
                    onChange={(e) => setSelected(Number(e.target.value))}
                  >
                    {recipients.map((r, i) => (
                      <option key={i} value={i}>
                        Recipient {i + 1} {r.email}
                      </option>
                    ))}
                  </select>
                </label>
              )
            )}
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm [overflow-wrap:anywhere]">
              <div className="space-y-1 border-b border-slate-100 p-4">
                {department && (
                  <p>
                    <span className="text-slate-500">From </span>
                    {department}
                  </p>
                )}
                <p>
                  <span className="text-slate-500">To </span>
                  {group
                    ? sample.email
                    : recipient?.email.trim() || "Enter a recipient"}
                </p>
                {(subject || template.channel === "email") && (
                  <h3 className="pt-2 text-base font-semibold text-slate-900">
                    {subject || "No subject"}
                  </h3>
                )}
              </div>
              <div className="p-4">
                {template.channel === "email" && /<[a-z][^>]*>/i.test(body) ? (
                  <EmailBody body={body} />
                ) : (
                  <p className="whitespace-pre-wrap">{body}</p>
                )}
              </div>
            </div>
            {missing.length > 0 && (
              <p
                className="mt-3 text-xs text-amber-800 [overflow-wrap:anywhere]"
                role="status"
              >
                Unfilled fields: {missing.join(", ")}
              </p>
            )}
            {template.channel === "email" && (
              <p className="mt-3 text-xs text-slate-500">
                Links and remote images are disabled in this preview.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
