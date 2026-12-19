export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
      <p className="mb-8 text-center text-lg font-semibold tracking-tight">
        <span aria-hidden="true">✓ </span>To-Do
      </p>
      {children}
    </main>
  );
}
