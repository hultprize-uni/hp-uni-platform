/** Aviso a pantalla completa. Archivo aparte del marco, que consulta la base y solo admite componentes de servidor. */
export function Message({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  tone?: "success";
  children: React.ReactNode;
}) {
  return (
    <div role="status" className="text-center">
      <Icon aria-hidden className={`mx-auto size-12 ${tone === "success" ? "text-[#4ade9a]" : "text-white/45"}`} />
      <h1 className="mt-4 text-balance text-2xl font-bold leading-tight">{title}</h1>
      <p className="mt-3 break-words leading-7 text-white/70">{children}</p>
    </div>
  );
}
