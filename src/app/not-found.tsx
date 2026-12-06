import Link from "next/link";
export default function NotFound() {
  return (
    <main className="bg-geometric-dark grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-display text-8xl font-black text-gold/40">404</p>
        <h1 className="mt-2 font-display text-4xl text-white">Page not found</h1>
        <p className="mt-3 font-serif text-xl text-gold-pale/80">The page you are looking for does not exist or has moved.</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded bg-gold px-6 font-sans font-semibold text-deep">Return home</Link>
      </div>
    </main>
  );
}
