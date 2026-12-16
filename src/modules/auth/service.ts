import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getAdminEmails } from "@/core/config/env";
import type { UserRole } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { users, type UserRecord } from "./schema";

function resolveInitialRole(
  email: string,
  metadataRole: unknown
): UserRole {
  const adminEmails = getAdminEmails();
  if (email && adminEmails.includes(email.toLowerCase())) {
    return "admin";
  }
  if (
    metadataRole === "admin" ||
    metadataRole === "tecnico" ||
    metadataRole === "empresa" ||
    metadataRole === "particular"
  ) {
    return metadataRole;
  }
  return "particular";
}

export async function getCurrentAppUser(): Promise<UserRecord | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const db = getDb();
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.externalAuthId, userId))
    .limit(1);

  if (existing) {
    const adminEmails = getAdminEmails();
    if (
      existing.role !== "admin" &&
      adminEmails.includes(existing.email.toLowerCase())
    ) {
      const [promoted] = await db
        .update(users)
        .set({ role: "admin", updatedAt: new Date() })
        .where(eq(users.id, existing.id))
        .returning();
      return promoted ?? existing;
    }
    return existing;
  }

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const primaryEmail =
    clerkUser.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    `${userId}@clerk.local`;

  const normalizedEmail = primaryEmail.toLowerCase();
  const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
    clerkUser.username ||
    normalizedEmail.split("@")[0] ||
    "Cliente";

  const phone =
    clerkUser.phoneNumbers
      .find((p) => p.id === clerkUser.primaryPhoneNumberId)
      ?.phoneNumber?.replace(/\D/g, "") ?? "";

  const role = resolveInitialRole(
    normalizedEmail,
    clerkUser.publicMetadata?.role
  );

  // If a migrated record with the same email already exists, link it safely.
  const [byEmail] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (byEmail) {
    const [linked] = await db
      .update(users)
      .set({
        externalAuthId: userId,
        name: byEmail.name || fullName,
        phone: byEmail.phone || phone,
        role: role === "admin" ? "admin" : byEmail.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, byEmail.id))
      .returning();
    return linked ?? byEmail;
  }

  const [created] = await db
    .insert(users)
    .values({
      externalAuthId: userId,
      name: fullName,
      email: normalizedEmail,
      phone,
      role,
    })
    .onConflictDoNothing({ target: users.externalAuthId })
    .returning();

  if (created) return created;

  const [refetched] = await db
    .select()
    .from(users)
    .where(eq(users.externalAuthId, userId))
    .limit(1);

  return refetched ?? null;
}

export async function updateUserProfile(
  user: UserRecord,
  data: {
    name: string;
    phone: string;
    accountType: "particular" | "empresa";
    companyName: string;
    rfc: string;
    fiscalRegime: string;
    fiscalZipCode: string;
    cfdiUse: string;
    billingEmail: string;
    defaultAddress: string;
  }
): Promise<UserRecord> {
  const db = getDb();
  // Never downgrade an admin or tecnico through the public profile form.
  const nextRole: UserRole =
    user.role === "admin" || user.role === "tecnico"
      ? user.role
      : data.accountType;

  const [updated] = await db
    .update(users)
    .set({
      name: data.name,
      phone: data.phone,
      role: nextRole,
      companyName: data.companyName || null,
      rfc: data.rfc || null,
      fiscalRegime: data.fiscalRegime || null,
      fiscalZipCode: data.fiscalZipCode || null,
      cfdiUse: data.cfdiUse || null,
      billingEmail: data.billingEmail || null,
      defaultAddress: data.defaultAddress || null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))
    .returning();

  return updated ?? user;
}
