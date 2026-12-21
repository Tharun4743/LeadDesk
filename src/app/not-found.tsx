import Link from "next/link";

export default function NotFound() {
  return (
    <main
      className="flex min-h-dvh w-full items-center justify-center px-4 py-12 text-[#171321]"
      style={{
        backgroundColor: "#FFF6F8",
        backgroundImage:
          "radial-gradient(circle at 20% 25%, #FFE4EC 0%, transparent 45%), radial-gradient(circle at 80% 75%, #F1EDFF 0%, transparent 45%)",
      }}
    >
      <div className="w-full max-w-md rounded-[28px] border border-[#F3E8EE] bg-white p-8 text-center shadow-[0_24px_64px_-24px_rgba(23,19,33,0.14)] sm:p-10">
        <p className="text-sm font-bold uppercase tracking-widest text-[#E51D48]">
          404
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#171321]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#555365]">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#E51D48] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#D1163F]"
          >
            Go Home
          </Link>
          <Link
            href="/track-enquiry"
            className="inline-flex items-center justify-center rounded-full border border-[#E2DCE8] bg-white px-6 py-2.5 text-sm font-semibold text-[#171321] transition hover:bg-[#FFF0F4]"
          >
            Track Enquiry
          </Link>
        </div>
      </div>
    </main>
  );
}
