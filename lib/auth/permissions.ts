import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
} from "better-auth/plugins/admin/access";

export const accessControl = createAccessControl(defaultStatements);

export const adminRole = accessControl.newRole({
  ...adminAc.statements,
});

export const representativeRole = accessControl.newRole({
  user: [],
  session: [],
});
