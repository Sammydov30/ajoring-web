import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="w-full max-w-md text-center">
        <h1 className="text-4xl font-bold tracking-tight">AjoRing</h1>
        <p className="mt-3 text-gray-500">Cooperative microfinance</p>
        <div className="mt-8 flex flex-col gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-black px-4 py-3 font-medium text-white transition hover:bg-gray-800"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-gray-300 px-4 py-3 font-medium transition hover:bg-gray-50"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
