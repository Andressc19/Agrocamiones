import type { ReactNode } from "react";
import styles from "./geist.module.css";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" }) {
  return <span className={`${styles.badge} ${tone === "green" ? styles.badgeGreen : ""}`}>{children}</span>;
}
