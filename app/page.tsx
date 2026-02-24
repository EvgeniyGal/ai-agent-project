import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-2xl font-semibold text-gray-900">AI Agent</h1>
      <p className="mt-2 text-gray-600">Multimodal assistant — text, images, voice</p>
      <Link
        href="/chat"
        className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700"
      >
        Open chat
      </Link>
    </main>
  );
}
