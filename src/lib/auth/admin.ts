import type { User } from "./accounts";
import { currentUser } from "./session";
import { isModerator } from "../groups";

/** Angemeldeter Moderator (ADMIN_EMAILS) oder null. */
export async function currentAdmin(): Promise<User | null> {
  const user = await currentUser();
  return user && isModerator(user) ? user : null;
}
