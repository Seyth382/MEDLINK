export function App() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-5 py-12 text-slate-900 sm:px-8">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-12">
        <p className="text-sm font-medium tracking-wide text-teal-800">
          Historial médico personal
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          MEDLINK
        </h1>
        <p className="mt-5 text-xl leading-relaxed sm:text-2xl">
          Tu historia de salud, en un solo lugar.
        </p>
        <p className="mt-6 border-t border-slate-200 pt-6 text-base leading-relaxed text-slate-600">
          Estamos preparando MEDLINK. Esta versión inicial todavía no permite
          gestionar información de salud.
        </p>
      </div>
    </main>
  );
}
