import Link from "next/link";
import { salon } from "@/config/salon";
import type { Status } from "@/lib/types";

const icons = {
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  message: "M4 5h16v11H10l-5 4v-4H4z",
  check: "M5 12l5 5 9-10",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  right: "M9 5l7 7-7 7",
  left: "M15 5l-7 7 7 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  pin: "M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.5 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  close: "M6 6l12 12M18 6L6 18",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  plus: "M12 5v14M5 12h14",
  pencil: "M4 20h4L19 9l-4-4L4 16z",
} as const;
export type IconName = keyof typeof icons;

export function Icon({ name, size = 20, strong }: { name: IconName; size?: number; strong?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strong ? 2 : 1.7}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={icons[name]} />
    </svg>
  );
}

const variants = {
  primary: "bg-accent text-white hover:bg-[#731636]",
  outline: "border border-edge bg-white text-ink hover:border-accent hover:text-accent",
  dark: "bg-ink text-white hover:bg-accent",
  light: "bg-white text-ink hover:bg-blush",
  sand: "bg-sand text-ink hover:bg-blush",
  danger: "border border-[#e3b9c1] bg-white text-danger hover:bg-blush",
};

export const btn = (variant: keyof typeof variants = "primary", small = false) =>
  `flex items-center justify-center gap-2 rounded-full px-5 text-center font-semibold ${
    small ? "min-h-11 text-[15px]" : "min-h-13 text-base"
  } ${variants[variant]}`;

export const chip = (on: boolean) =>
  `h-11 rounded-full border border-line px-3 text-[15px] font-semibold min-[380px]:px-4 ${
    on ? "bg-blush text-accent" : "bg-white hover:text-accent"
  }`;

export function Logo({ className = "", light }: { className?: string; light?: boolean }) {
  const [first, ...rest] = salon.name.split(" ");
  return (
    <span className={`font-display font-semibold whitespace-nowrap ${light ? "text-white" : "text-ink"} ${className}`}>
      <em className={`font-medium ${light ? "text-peach" : "text-accent"}`}>{first}</em> {rest.join(" ")}
    </span>
  );
}

const statusColors: Record<Status, string> = {
  pending: "bg-[#fdf0d9] text-[#754a00]",
  proposed: "bg-[#fdf0d9] text-[#754a00]",
  accepted: "bg-[#e4f1ea] text-[#1c5a3f]",
  declined: "bg-blush text-danger",
  cancelled: "bg-sand text-muted",
  done: "bg-sand text-muted",
};
export function StatusBadge({ status, label }: { status: Status; label: string }) {
  return <span className={`self-start rounded-lg px-2.5 py-1 text-[13px] font-semibold ${statusColors[status]}`}>{label}</span>;
}

export function DemoNote({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-[#b9adb2] bg-sand px-4 py-3 text-sm">
      <b>{label}.</b> {children}
    </p>
  );
}

/** Information que le salon doit encore fournir. */
export function Todo({ children }: { children: React.ReactNode }) {
  return <mark className="rounded bg-[#fdf0d9] px-1 text-[#754a00]">[{children}]</mark>;
}

export function PageTitle({ title, intro, action }: { title: string; intro?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 pt-5 md:pt-15">
      <div>
        <h1 className="pt-1.5 text-[32px] leading-[1.1] md:pt-0 md:text-[58px]">{title}</h1>
        {intro && <p className="mt-2 max-w-140 text-muted md:mt-3.5 md:text-[19px]">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function ButtonLink({ href, variant, small, className = "", children }: {
  href: string; variant?: keyof typeof variants; small?: boolean; className?: string; children: React.ReactNode;
}) {
  return <Link href={href} className={`${btn(variant, small)} ${className}`}>{children}</Link>;
}
