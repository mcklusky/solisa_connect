'use client';

export default function GlobalError({ reset }) { return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><section className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm"><h1 className="text-xl font-bold text-slate-900">Something went wrong</h1><p className="mt-2 text-slate-600">Solis Connect could not load this view.</p><button className="mt-6 rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white" onClick={() => reset()}>Try again</button></section></main>; }
