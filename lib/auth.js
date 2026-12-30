import "dotenv/config";
import { betterAuth } from "better-auth";
import db from "../db.js";
import {
  sendVerificationEmail,
  sendChangeEmailConfirmation,
  sendPasswordResetEmail,
} from "../services/emailService.js";

export const auth = betterAuth({
  database: db,

  baseURL: process.env.BETTER_AUTH_URL,

  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      void sendPasswordResetEmail({ user, url }).catch((error) => {
        console.error("Password reset email failed:", error);
      });
    },
  },

  emailVerification: {
    sendVerificationEmail,
  },

  user: {
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation,
    },
  },
});
