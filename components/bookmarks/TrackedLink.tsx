"use client";

export function TrackedLink({
  id,
  url,
  children,
  className,
}: {
  id: string;
  url: string;
  children: React.ReactNode;
  className?: string;
}) {
  const handleClick = () => {
    fetch(`/api/bookmarks/${id}/click`, { method: "POST" }).catch(() => {});
  };
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={className}
    >
      {children}
    </a>
  );
}
