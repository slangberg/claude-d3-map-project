import Link from "next/link";
import { MapPinnedIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  /** Page name shown after the brand, e.g. a map title */
  title?: React.ReactNode;
  /** Right-hand actions (buttons, user menu) */
  children?: React.ReactNode;
  className?: string;
}

/** Top bar shared by every app page: brand link, optional page title, actions. */
export function AppHeader({ title, children, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "flex h-14 shrink-0 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/60",
        className,
      )}
    >
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <MapPinnedIcon className="size-4" />
        </span>
        <span className={cn(title && "hidden sm:inline")}>Pinscape</span>
      </Link>
      {title && (
        <>
          <span className="text-muted-foreground/50" aria-hidden>
            /
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>
        </>
      )}
      <div className={cn("flex items-center gap-2", !title && "ml-auto")}>{children}</div>
    </header>
  );
}
