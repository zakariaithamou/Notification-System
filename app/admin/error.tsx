"use client";
import { secondaryButton } from "@/app/admin/buttons";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <section role="alert">
      Unable to load this page.{" "}
      <button className={secondaryButton} onClick={reset}>
        Try again
      </button>
    </section>
  );
}
