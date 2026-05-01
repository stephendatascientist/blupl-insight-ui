"use client";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-primary text-lg font-bold">B</span>
          </div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-6 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
