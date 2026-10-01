export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <span className="font-semibold text-ink-900 text-lg">CreatorFlow</span>
          </div>
          {children}
        </div>
      </div>
      <div className="hidden lg:flex flex-1 bg-ink-900 relative overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 opacity-[0.07]" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '32px 32px'
        }} />
        <div className="relative z-10 max-w-md">
          <p className="text-white text-2xl font-medium leading-snug">
            Every brand deal, finally in one place.
          </p>
          <p className="text-ink-300 text-sm mt-4 leading-relaxed">
            Track deals, deliverables, invoices, payments, and usage rights — built for how creators in India actually work with brands.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              ['₹', 'INR-first invoicing'],
              ['GST', 'Tax-ready bills'],
              ['UPI', 'Indian payments'],
            ].map(([label, desc]) => (
              <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="text-brand-500 font-semibold text-sm">{label}</div>
                <div className="text-ink-300 text-xs mt-1">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
