"use client";
import { useState } from "react";
type Department = { id: string; name: string };
export default function DepartmentPicker({
  list,
  selected,
  className,
}: {
  list: Department[];
  selected: string;
  className: string;
}) {
  const [text, setText] = useState(
    list.find((d) => d.id === selected)?.name ?? "",
  );
  const match = list.find(
    (d) => d.name.toLowerCase() === text.trim().toLowerCase(),
  );
  return (
    <>
      <input
        type="search"
        list="department-options"
        aria-label="Department"
        placeholder="All departments"
        value={text}
        className={className}
        onChange={(e) => {
          const value = e.currentTarget.value;
          setText(value);
          e.currentTarget.setCustomValidity(
            !value.trim() ||
              list.some(
                (d) => d.name.toLowerCase() === value.trim().toLowerCase(),
              )
              ? ""
              : "Select a department or clear the search.",
          );
        }}
      />
      <input type="hidden" name="departmentId" value={match?.id ?? "all"} />
      <datalist id="department-options">
        {list.map((d) => (
          <option key={d.id} value={d.name} />
        ))}
      </datalist>
    </>
  );
}
