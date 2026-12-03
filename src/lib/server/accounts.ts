// ---------------------------------------------------------------------------
// Account administration
//
// Account records live in Supabase Auth, not in the workspace tables. These
// helpers run only on the server with the service-role key. Deleting a user
// also deletes their `workspaces` row through the foreign key's cascade.
// ---------------------------------------------------------------------------

import { serviceClient } from "@/lib/server/supabase-service";
import { deleteUserResourceFiles } from "@/lib/server/resource-storage";

export interface AccountSummary {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  confirmedAt: string | null;
}

function toSummary(user: {
  id: string;
  email?: string | null;
  created_at?: string;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
}): AccountSummary {
  return {
    id: user.id,
    email: user.email ?? "(no email)",
    createdAt: user.created_at ?? "",
    lastSignInAt: user.last_sign_in_at ?? null,
    confirmedAt: user.email_confirmed_at ?? null,
  };
}

export async function listAccounts(): Promise<AccountSummary[]> {
  const supabase = serviceClient();
  if (!supabase) throw new Error("Supabase is not configured on the server.");

  const accounts: AccountSummary[] = [];
  const perPage = 200;
  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Could not list accounts: ${error.message}`);
    const users = data?.users ?? [];
    accounts.push(...users.map(toSummary));
    if (users.length < perPage) break;
  }
  return accounts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function findAccount(userId: string): Promise<AccountSummary | null> {
  const supabase = serviceClient();
  if (!supabase) throw new Error("Supabase is not configured on the server.");
  const { data, error } = await supabase.auth.admin.getUserById(userId);
  if (error) {
    if (/not found/i.test(error.message)) return null;
    throw new Error(`Could not read the account: ${error.message}`);
  }
  return data?.user ? toSummary(data.user) : null;
}

export async function deleteAccount(userId: string): Promise<void> {
  const supabase = serviceClient();
  if (!supabase) throw new Error("Supabase is not configured on the server.");
  await deleteUserResourceFiles(supabase, userId);
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Could not delete the account: ${error.message}`);
}
