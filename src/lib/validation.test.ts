import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  dueAtSchema,
  itemTextSchema,
  listNameSchema,
  logInSchema,
  signUpSchema,
} from "./validation";

type Credentials = { email: string; password: string };

function fieldErrors(
  result: z.ZodSafeParseResult<Credentials>,
): Partial<Record<keyof Credentials, string[]>> {
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

function firstError<T>(result: z.ZodSafeParseResult<T>) {
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("logInSchema", () => {
  it("accepts a valid email and password, trimming the email", () => {
    const result = logInSchema.safeParse({
      email: "  user@example.com ",
      password: "x",
    });
    expect(result.success && result.data.email).toBe("user@example.com");
  });

  it("asks for both fields when empty", () => {
    const errors = fieldErrors(
      logInSchema.safeParse({ email: "", password: "" }),
    );
    expect(errors.email).toEqual(["Enter your email"]);
    expect(errors.password).toEqual(["Enter your password"]);
  });

  it("treats a whitespace-only email as empty", () => {
    const errors = fieldErrors(
      logInSchema.safeParse({ email: "   ", password: "x" }),
    );
    expect(errors.email).toEqual(["Enter your email"]);
  });

  it("rejects a badly formatted email", () => {
    const errors = fieldErrors(
      logInSchema.safeParse({ email: "not-an-email", password: "x" }),
    );
    expect(errors.email).toEqual(["Enter a valid email address"]);
  });
});

describe("signUpSchema", () => {
  it("accepts an 8-character password", () => {
    expect(
      signUpSchema.safeParse({ email: "a@b.co", password: "12345678" }).success,
    ).toBe(true);
  });

  it("rejects a short password", () => {
    const errors = fieldErrors(
      signUpSchema.safeParse({ email: "a@b.co", password: "1234567" }),
    );
    expect(errors.password).toEqual(["Use at least 8 characters"]);
  });

  it("does not trim passwords", () => {
    const result = signUpSchema.safeParse({
      email: "a@b.co",
      password: " spaced  ",
    });
    expect(result.success && result.data.password).toBe(" spaced  ");
  });

  it("rejects a password longer than 72 characters", () => {
    expect(
      signUpSchema.safeParse({ email: "a@b.co", password: "x".repeat(73) })
        .success,
    ).toBe(false);
  });
});

describe("listNameSchema", () => {
  it("trims a valid name", () => {
    expect(listNameSchema.parse("  Groceries ")).toBe("Groceries");
  });

  it.each(["", "    "])("rejects an empty name (%j)", (name) => {
    expect(firstError(listNameSchema.safeParse(name))).toBe(
      "Enter a list name",
    );
  });

  it("accepts 100 characters and rejects 101", () => {
    expect(listNameSchema.safeParse("x".repeat(100)).success).toBe(true);
    expect(listNameSchema.safeParse("x".repeat(101)).success).toBe(false);
  });
});

describe("itemTextSchema", () => {
  it.each(["", "  "])("rejects empty text (%j)", (text) => {
    expect(firstError(itemTextSchema.safeParse(text))).toBe("Enter some text");
  });

  it("accepts 500 characters and rejects 501", () => {
    expect(itemTextSchema.safeParse("x".repeat(500)).success).toBe(true);
    expect(itemTextSchema.safeParse("x".repeat(501)).success).toBe(false);
  });
});

describe("dueAtSchema", () => {
  it("treats an empty value as no due date", () => {
    expect(dueAtSchema.parse("")).toBeNull();
  });

  it("accepts a UTC timestamp", () => {
    expect(dueAtSchema.parse("2026-12-21T13:00:00.000Z")).toBe(
      "2026-12-21T13:00:00.000Z",
    );
  });

  it.each(["2026-12-21T14:00", "2026-12-21T14:00:00+01:00", "tomorrow"])(
    "rejects %j (not a UTC timestamp)",
    (value) => {
      expect(firstError(dueAtSchema.safeParse(value))).toBe(
        "Enter a valid date and time",
      );
    },
  );

  it("rejects dates outside 2000-2100", () => {
    expect(firstError(dueAtSchema.safeParse("1999-12-31T23:00:00.000Z"))).toBe(
      "Choose a date between 2000 and 2100",
    );
  });
});
