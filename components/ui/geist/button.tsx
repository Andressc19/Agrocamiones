import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import styles from "./geist.module.css";

type Variant = "primary" | "secondary" | "tertiary" | "accent";
type ButtonStyle = { variant?: Variant; compact?: boolean };

function buttonClass({ variant = "secondary", compact = false }: ButtonStyle, className = "") {
  return `${styles.button} ${styles[variant]} ${compact ? styles.compact : ""} ${className}`;
}

export function Button({ variant, compact, className, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return <button className={buttonClass({ variant, compact }, className)} type={type} {...props} />;
}

export function ButtonLink({ variant, compact, className, ...props }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link className={buttonClass({ variant, compact }, className)} {...props} />;
}
