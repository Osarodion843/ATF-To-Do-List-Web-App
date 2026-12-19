"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAuthApiError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { logInSchema, signUpSchema } from "@/lib/validation";

export type AuthFormState = {
  fieldErrors?: { email?: string; password?: string };
  formError?: string;
  /** Sign-up hit an existing account: the form offers a link to log in. */
  accountExists?: boolean;
  /** Echoed back so the email field keeps its value. Never the password. */
  email?: string;
};

const GENERIC_ERROR = "Something went wrong. Please try again.";

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
}

function toFieldErrors(
  error: z.ZodError<{ email: string; password: string }>,
): AuthFormState["fieldErrors"] {
  const { fieldErrors } = z.flattenError(error);
  return { email: fieldErrors.email?.[0], password: fieldErrors.password?.[0] };
}

export async function signUp(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = readCredentials(formData);
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), email: raw.email };
  }
  const { email, password } = parsed.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      if (
        error.code === "user_already_exists" ||
        error.code === "email_exists"
      ) {
        return { accountExists: true, email };
      }
      if (error.code === "weak_password") {
        return {
          fieldErrors: { password: "Use at least 8 characters" },
          email,
        };
      }
      if (error.code === "email_address_invalid") {
        return {
          fieldErrors: { email: "Enter a valid email address" },
          email,
        };
      }
      return { formError: GENERIC_ERROR, email };
    }

    // With email confirmation on, Supabase hides duplicates behind a fake
    // success: a user with no identities and no session.
    if (!data.session) {
      return data.user?.identities?.length === 0
        ? { accountExists: true, email }
        : { formError: GENERIC_ERROR, email };
    }
  } catch {
    return { formError: GENERIC_ERROR, email };
  }

  revalidatePath("/", "layout");
  redirect("/lists");
}

export async function logIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = readCredentials(formData);
  const parsed = logInSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), email: raw.email };
  }
  const { email, password } = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Never reveal whether the email or the password was wrong.
      const badCredentials =
        error.code === "invalid_credentials" ||
        (isAuthApiError(error) && error.status === 400);
      return {
        formError: badCredentials
          ? "Incorrect email or password"
          : GENERIC_ERROR,
        email,
      };
    }
  } catch {
    return { formError: GENERIC_ERROR, email };
  }

  revalidatePath("/", "layout");
  redirect("/lists");
}

export async function logOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Drop every cached page so Back cannot show signed-in data.
  revalidatePath("/", "layout");
  redirect("/login");
}
