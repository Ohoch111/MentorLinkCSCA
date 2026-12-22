import { ru } from "@/lib/i18n/ru";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
      <h1 className="text-3xl font-bold tracking-tight">{ru.appName}</h1>
      <p className="mt-3 text-slate-600">{ru.tagline}</p>
    </main>
  );
}
