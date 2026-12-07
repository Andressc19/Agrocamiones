import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/geist/button";
import { Badge } from "@/components/ui/geist/badge";
import type { ReactNode } from "react";
import cardStyles from "@/components/ui/product-card.module.css";

type Product = { name: string; brand: string | null; sku: string; reference: string | null; category: string | null; image: string | null };
import styles from "@/app/(tienda)/components/catalog-geist.module.css";

export function CatalogProductCard({ product, quantity = 0, onAdd, onView, href, status, footer, unoptimized = false }: { product: Product; quantity?: number; onAdd?(): void; onView?(): void; href?: string; status?: ReactNode; footer?: ReactNode; unoptimized?: boolean }) {
  const media = <>{product.image ? <Image src={product.image} alt={product.name} width={480} height={380} unoptimized={unoptimized} sizes="(max-width: 430px) 90vw, (max-width: 980px) 40vw, 28vw" /> : <Package className={styles.imagePlaceholder} aria-label="Sin imagen" />}<span className={styles.imageAction}>Ver detalle <ArrowUpRight aria-hidden="true" /></span></>;
  return (
    <article className={`${cardStyles.card} ${styles.productCard} ${quantity ? styles.productSelected : ""}`}>
      <div className={styles.productMedia}>
        <div className={styles.cardBadges}>{product.category && <Badge>{product.category}</Badge>}{status}{quantity > 0 && <Badge tone="green"><Check aria-hidden="true" />{quantity} en cotización</Badge>}</div>
        {href ? <Link className={styles.imageButton} href={href} aria-label={`Ver detalles de ${product.name}`}>{media}</Link> : <button className={styles.imageButton} type="button" onClick={onView} aria-label={`Ver detalles de ${product.name}`}>{media}</button>}
      </div>
      <div className={styles.productCopy}>
        <p className={styles.productBrand}>{product.brand || "Producto"}</p>
        <h3>{href ? <Link href={href}>{product.name}</Link> : <button type="button" onClick={onView}>{product.name}</button>}</h3>
        <dl className={styles.productSpecs}>
          <div><dt>SKU</dt><dd>{product.sku}</dd></div>
          <div><dt>Referencia</dt><dd>{product.reference || "No registrada"}</dd></div>
        </dl>
        <div className={styles.cardFooter}>
          {footer ?? <><span>Precio al cotizar</span>
          <Button compact variant={quantity ? "primary" : "secondary"} onClick={onAdd} aria-label={`Agregar ${product.name} a la cotización`}>
            {quantity ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}{quantity ? "Agregar otro" : "Agregar"}
          </Button></>}
        </div>
      </div>
    </article>
  );
}
