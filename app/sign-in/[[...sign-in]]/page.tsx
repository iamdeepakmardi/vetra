import Link from "next/link";
import { ClientSignInForm } from "@/components/auth/client-sign-in-form";

export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Dark band — the brand world from the landing */}
      <div className="grain relative overflow-hidden bg-[#131120] px-6 pt-16 pb-28 text-center text-white">
        <div
          aria-hidden
          className="absolute -top-28 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,92,214,0.4),transparent_65%)] blur-3xl"
        />
        <div className="relative z-10">
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-tight"
          >
            Vetra<span className="text-[#9F8BEF]">.</span>
          </Link>
          <p className="mt-2 text-sm text-white/60">
            Sign in to get back to your agency workspace.
          </p>
        </div>
      </div>

      {/* Form overlaps the seam */}
      <div className="relative z-10 -mt-14 flex flex-1 flex-col items-center px-6 pb-16">
        <ClientSignInForm />
      </div>
    </main>
  );
}
