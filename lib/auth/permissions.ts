import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
} from "better-auth/plugins/admin/access";

export const accessControl = createAccessControl(defaultStatements);

export const adminRole = accessControl.newRole({
  // Las mutaciones se realizan mediante las acciones del dominio, con sus restricciones.
  // Evita que las APIs genéricas permitan modificar, bloquear o suplantar a otro administrador.
  user: ["list"],
  session: [],
});

export const representativeRole = accessControl.newRole({
  user: [],
  session: [],
});
