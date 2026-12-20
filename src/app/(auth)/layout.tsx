import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="absolute top-2 right-2">
        <ThemeToggle />
      </div>
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
        <p className="mb-8 text-center text-lg font-semibold tracking-tight">
          <span aria-hidden="true">✓ </span>To-Do
        </p>
        {children}
      </main>
    </>
  );
}
