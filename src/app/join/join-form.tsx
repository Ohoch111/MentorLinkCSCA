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
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          {ru.join.codeLabel}
        </label>
        <input
          id="code"
          name="code"
          type="text"
          required
          placeholder={ru.join.codePlaceholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm uppercase tracking-wider outline-none focus:border-slate-900"
        />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {pending ? ru.auth.loading : ru.buttons.join}
      </button>
    </form>
  );
}
