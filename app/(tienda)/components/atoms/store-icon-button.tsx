import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "../../storefront.module.css";

type StoreIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children: ReactNode;
};

/** Botón de icono compacto para acciones del catálogo público. */
export function StoreIconButton({ children, className = "", ...props }: StoreIconButtonProps) {
  return <button className={`${styles.iconButton} ${className}`.trim()} {...props}>{children}</button>;
}
