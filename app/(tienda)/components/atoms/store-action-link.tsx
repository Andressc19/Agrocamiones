import type { AnchorHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import styles from "../../storefront.module.css";

type StoreActionLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> & {
  href: string;
  children: ReactNode;
};

/** Enlace de acción principal del catálogo con el estilo de marca de la tienda. */
export function StoreActionLink({ children, className = "", href, ...props }: StoreActionLinkProps) {
  return <Link className={`${styles.actionLink} ${className}`.trim()} href={href} {...props}>{children}</Link>;
}
