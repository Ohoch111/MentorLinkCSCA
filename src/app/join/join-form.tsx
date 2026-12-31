"use client";

import { useActionState } from "react";
import { joinGroupAction, type JoinState } from "./actions";
import { ru } from "@/lib/i18n/ru";

const initialState: JoinState = { error: null, success: null };

export function JoinForm() {
  const [state, action, pending] = useActionState(joinGroupAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      <div>
        <label
          htmlFor="code"
          className="mb-1.5 block text-sm font-medium text-[#0F172A]"
        >
          {ru.join.codeLabel}
        </label>
        <input
          id="code"
          name="code"
          type="text"
          required
          placeholder={ru.join.codePlaceholder}
          className="ml-input w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-[#0F172A] placeholder:text-[#94A3B8]"
        />
      </div>

      {state.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="ml-btn-primary min-h-11 w-full rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60"
      >
        {pending ? ru.auth.loading : ru.buttons.join}
      </button>
    </form>
  );
}
