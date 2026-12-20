import Link from 'next/link';
export default function NotFound() {
  return <div className="grid min-h-screen place-items-center text-center"><div><h1 className="text-3xl font-bold">Page not found</h1><Link href="/" className="mt-3 inline-block font-semibold text-violet">Go home →</Link></div></div>;
}
