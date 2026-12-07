import "dotenv/config";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth/minimal";
import { admin } from "better-auth/plugins";
import * as schema from "@/lib/db/schema";
import { db } from "@/lib/db";
import { sendAccountVerificationEmail } from "@/lib/users/invitation-email";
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
  user: {
    additionalFields: {
      firstName: { type: "string", required: false, input: false },
      lastName: { type: "string", required: false, input: false },
      phone: { type: "string", required: false, input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  emailVerification: {
    expiresIn: 86400,
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }) => { await sendAccountVerificationEmail(user.email, url); },
  },
  plugins: [
    admin({
      ac: accessControl,
      roles: {
        admin: adminRole,
        representative: representativeRole,
        staff: representativeRole,
      },
      defaultRole: "representative",
      adminRoles: ["admin"],
    }),
  ],
});
