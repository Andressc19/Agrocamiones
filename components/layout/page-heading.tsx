import type { ReactNode } from "react";
import styles from "./page-heading.module.css";

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <header className={styles.heading}><div><h1>{title}</h1><p>{description}</p></div>{action && <div className={styles.actions}>{action}</div>}</header>;
}
