"use client";

interface BreadcrumbItem {
  id: string;
  label: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  onNavigate: (id: string) => void;
}

export function Breadcrumbs({ items, onNavigate }: BreadcrumbsProps) {
  if (items.length === 0) return null;

  return (
    <nav className="flex items-center gap-1 text-sm">
      {items.map((item, index) => (
        <span key={item.id} className="flex items-center gap-1">
          {index > 0 && (
            <svg
              className="h-4 w-4 text-zinc-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          )}
          <button
            onClick={() => onNavigate(item.id)}
            className={`rounded px-2 py-1 transition-colors ${
              index === items.length - 1
                ? "font-medium text-zinc-100"
                : "text-zinc-400 hover:bg-violet-500/10 hover:text-violet-300"
            }`}
          >
            {item.label}
          </button>
        </span>
      ))}
    </nav>
  );
}
