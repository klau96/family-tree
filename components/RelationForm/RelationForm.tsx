"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { PersonPhoto } from "@/components/PersonPhoto/PersonPhoto";
import { RELATIONS, type PersonData, type Relation } from "@/lib/tree/types";

type Props = {
  personName: string;
  /** Returns an error message to show, or null if the relation was added. */
  onConfirm: (relation: Relation, data: PersonData) => string | null;
  onClose: () => void;
};

const field = "w-full rounded border border-stone-400 bg-white px-2 py-1.5";

export function RelationForm({ personName, onConfirm, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [imageUrl, setImageUrl] = useState<string>();
  const [error, setError] = useState<string | null>(null);

  // showModal() (unlike the `open` attribute) traps focus and closes on Escape.
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(file ? URL.createObjectURL(file) : undefined);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const birthYear = text("birthYear");

    setError(
      onConfirm(text("relation") as Relation, {
        firstName: text("firstName"),
        lastName: text("lastName"),
        birthYear: birthYear ? Number(birthYear) : undefined,
        imageUrl,
      }),
    );
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="relation-form-title"
      className="m-auto w-full max-w-md rounded-md bg-white p-5 text-stone-800 shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-sm">
        <h2 id="relation-form-title" className="text-lg font-semibold">
          Add a relation to {personName}
        </h2>

        <div className="flex gap-4">
          <label className="flex shrink-0 cursor-pointer flex-col items-center gap-1 self-start rounded focus-within:outline-2">
            <span className="relative block size-28 overflow-hidden rounded border-2 border-dashed border-stone-400 bg-stone-100">
              <PersonPhoto src={imageUrl} />
            </span>
            {imageUrl ? "Change photo" : "Add photo"}
            <input type="file" accept="image/*" onChange={handleImageChange} className="sr-only" />
          </label>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <label>
              Relation
              <select name="relation" required defaultValue="" className={field}>
                <option value="" disabled>
                  Select a relation
                </option>
                {RELATIONS.map((relation) => (
                  <option key={relation} value={relation}>
                    {relation[0].toUpperCase() + relation.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            {/* The pattern rejects names made only of spaces. */}
            <label>
              First name
              <input name="firstName" required pattern=".*\S.*" title="Enter a name" className={field} />
            </label>
            <label>
              Last name
              <input name="lastName" required pattern=".*\S.*" title="Enter a name" className={field} />
            </label>
            <label>
              Birth year (optional)
              <input name="birthYear" type="number" min={1} max={new Date().getFullYear()} className={field} />
            </label>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="cursor-pointer rounded px-4 py-2 hover:bg-stone-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded bg-amber-900 px-4 py-2 font-medium text-white hover:bg-amber-800"
          >
            Confirm
          </button>
        </div>
      </form>
    </dialog>
  );
}
