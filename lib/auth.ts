import "dotenv/config";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth/minimal";
import { admin } from "better-auth/plugins";
import * as schema from "@/lib/db/schema";
import { db } from "@/lib/db";
import {
  accessControl,
  adminRole,
  representativeRole,
} from "@/lib/auth/permissions";

export const auth = betterAuth({
  appName: "Agrocamiones",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  plugins: [
    admin({
      ac: accessControl,
      roles: {
        admin: adminRole,
        representative: representativeRole,
      },
      defaultRole: "representative",
      adminRoles: ["admin"],
    }),
  ],
});
