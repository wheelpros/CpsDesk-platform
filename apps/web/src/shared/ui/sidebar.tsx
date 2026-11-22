import { useDirection } from "@radix-ui/react-direction";
import { Slot } from "@radix-ui/react-slot";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { cn } from "@/shared/lib/cn";
import { Sheet, SheetContent, SheetTitle } from "./sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/*
 * shadcn/ui Sidebar, cut down to what the shell uses and restyled with the
 * app's tokens. Three widths, as the original portal had them:
 *   wider than 950px   full 260px sidebar, which the person can collapse to a rail
 *   769 to 950px       the 78px icon rail only
 *   768px and narrower a drawer from the reading side, opened from the top bar
 * The collapse choice is remembered in browser storage under storageKey.
 */

type SidebarMode = "full" | "rail" | "drawer";

const PHONE = "(max-width: 768px)";
const NARROW = "(max-width: 950px)";

interface SidebarContextValue {
  mode: SidebarMode;
  /** Only the widest screens let the person choose; narrower ones are always a rail or a drawer. */
  canCollapse: boolean;
  isCollapsed: boolean;
  toggleCollapsed: () => void;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** The button that opens the drawer, where focus goes back when it closes. */
  drawerTriggerRef: RefObject<HTMLButtonElement | null>;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("useSidebar outside SidebarProvider");
  return context;
}

function readCollapsed(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function saveCollapsed(key: string, collapsed: boolean) {
  try {
    localStorage.setItem(key, collapsed ? "1" : "0");
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
}

export function SidebarProvider({
  storageKey,
  children,
}: {
  storageKey: string;
  children: ReactNode;
}) {
  const isPhone = useMediaQuery(PHONE);
  const isNarrow = useMediaQuery(NARROW);
  const [isCollapsed, setCollapsed] = useState(() => readCollapsed(storageKey));
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((collapsed) => {
      saveCollapsed(storageKey, !collapsed);
      return !collapsed;
    });
  }, [storageKey]);

  const mode: SidebarMode = isPhone ? "drawer" : isNarrow || isCollapsed ? "rail" : "full";
  const value = useMemo(
    () => ({
      mode,
      canCollapse: !isNarrow,
      isCollapsed,
      toggleCollapsed,
      isDrawerOpen: isPhone && isDrawerOpen,
      setDrawerOpen,
      drawerTriggerRef,
    }),
    [mode, isNarrow, isCollapsed, toggleCollapsed, isPhone, isDrawerOpen],
  );
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

const panelClass = "group/sidebar flex flex-col justify-between gap-3 bg-surface";

/** The sidebar itself, or on phones the drawer that holds the same contents; label names the drawer. */
export function Sidebar({ label, children }: { label: string; children: ReactNode }) {
  const { mode, isDrawerOpen, setDrawerOpen, drawerTriggerRef } = useSidebar();
  if (mode === "drawer")
    return (
      <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="start"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            drawerTriggerRef.current?.focus();
          }}
          data-mode="drawer"
          className={cn(panelClass, "w-70 max-w-[86vw] overflow-y-auto px-3 pt-4 pb-4")}
        >
          <SheetTitle className="sr-only">{label}</SheetTitle>
          {children}
        </SheetContent>
      </Sheet>
    );
  return (
    <aside
      data-mode={mode}
      className={cn(
        panelClass,
        "sticky top-0 h-dvh shrink-0 overflow-y-auto border-e border-line pt-5.5 pb-4 transition-[width] duration-200",
        mode === "rail" ? "w-19.5 px-2" : "w-65 px-3",
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mb-6 flex min-h-10 items-center justify-between gap-2 px-1.5 group-data-[mode=rail]/sidebar:flex-col group-data-[mode=rail]/sidebar:px-0",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex min-h-0 flex-col", className)} {...props} />;
}

export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("relative", className)} {...props} />;
}

export function SidebarMenu({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cn("grid gap-0.75", className)} {...props} />;
}

export function SidebarMenuItem(props: ComponentProps<"li">) {
  return <li {...props} />;
}

interface SidebarMenuButtonProps extends ComponentProps<"button"> {
  asChild?: boolean;
  isActive?: boolean;
  /** Shown beside the icon while the sidebar is a rail and the label is hidden. */
  tooltip?: string;
}

export function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  ...props
}: SidebarMenuButtonProps) {
  const { mode } = useSidebar();
  const direction = useDirection();
  const Component = asChild ? Slot : "button";
  const button = (
    <Component
      data-active={isActive}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group/button relative flex w-full items-center gap-3 rounded-nav px-3 py-2.5 text-sm font-semibold whitespace-nowrap text-ink-muted transition-colors hover:bg-nav-hover hover:text-ink data-[active=true]:bg-brand data-[active=true]:text-brand-ink [&_svg]:size-4.5 [&_svg]:shrink-0",
        "group-data-[mode=drawer]/sidebar:py-2.25",
        "group-data-[mode=rail]/sidebar:mx-auto group-data-[mode=rail]/sidebar:size-10 group-data-[mode=rail]/sidebar:justify-center group-data-[mode=rail]/sidebar:p-0",
        className,
      )}
      {...props}
    />
  );
  if (!tooltip || mode !== "rail") return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side={direction === "rtl" ? "left" : "right"}>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

/** The label beside a menu icon; read out but not drawn while the sidebar is a rail. */
export function SidebarMenuLabel({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "min-w-0 flex-1 truncate text-start group-data-[mode=rail]/sidebar:sr-only",
        className,
      )}
      {...props}
    />
  );
}

/** A count on a menu item. On a rail it shrinks to a dot on the icon. */
export function SidebarMenuBadge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "grid h-5 min-w-5 place-items-center rounded-full bg-badge px-1.5 text-[11px] font-bold text-badge-ink tabular-nums group-data-[active=true]/button:bg-surface group-data-[active=true]/button:text-brand",
        "group-data-[mode=rail]/sidebar:absolute group-data-[mode=rail]/sidebar:end-1 group-data-[mode=rail]/sidebar:top-1 group-data-[mode=rail]/sidebar:size-2.5 group-data-[mode=rail]/sidebar:min-w-0 group-data-[mode=rail]/sidebar:p-0 group-data-[mode=rail]/sidebar:text-[0px] group-data-[mode=rail]/sidebar:ring-2 group-data-[mode=rail]/sidebar:ring-surface",
        className,
      )}
      {...props}
    />
  );
}
