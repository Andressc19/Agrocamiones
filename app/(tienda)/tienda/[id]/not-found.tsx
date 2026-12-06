import { ButtonLink } from "@/components/ui/geist/button";
import { StoreShell } from "../../components/templates/store-shell";
import styles from "../../components/product-detail.module.css";

export default function ProductNotFound() {
  return <StoreShell currentPage="catalog" categories={[]} brands={[]}><main id="contenido" className={styles.notFound}><span>404 / PRODUCTO</span><h1>No encontramos este producto</h1><p>Puede que ya no esté publicado o que el enlace sea incorrecto.</p><ButtonLink variant="primary" href="/tienda">Volver al catálogo</ButtonLink></main></StoreShell>;
}
