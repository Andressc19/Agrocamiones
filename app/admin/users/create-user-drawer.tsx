"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, UserPlus } from "lucide-react";
import { Dialog } from "@/components/ui/geist/dialog";
import { CreateMemberForm } from "./management-forms";
import styles from "./user-management.module.css";

type Role = { id: string; name: string; permissions: string[] };

export function CreateUserDrawer({ roles }: { roles: Role[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return <>
    <button type="button" className={styles.button} onClick={() => setOpen(true)}><UserPlus aria-hidden="true" />Agregar usuario</button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Agregar usuario" className={styles.createDrawer}>
      {open && <div className={styles.drawerBody}>
        {roles.length ? <>
          <p className={styles.drawerIntro}>Define quién tendrá acceso y qué podrá hacer en el equipo.</p>
          <CreateMemberForm roles={roles} />
          <div className={styles.activationNote}><ShieldCheck aria-hidden="true" /><div><strong>La contraseña la elige cada persona</strong><p>Después de crear la cuenta, podrás enviarle una invitación para activarla.</p></div></div>
        </> : <div className={styles.rolePrerequisite}>
          <span><ShieldCheck aria-hidden="true" /></span>
          <h3>Primero, define un rol</h3>
          <p>El rol determina los módulos y acciones que podrá usar la persona que agregues.</p>
          <Link href="/admin/settings/roles" className={styles.button}>Crear un rol <ArrowUpRight aria-hidden="true" /></Link>
        </div>}
      </div>}
    </Dialog>
  </>;
}
