import Chat from "@/components/Chat";
import GuestPreview from "@/components/GuestPreview";
import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";

export default async function Home() {
  const user = await currentUser();
  if (!user) return <GuestPreview />;
  return <Chat account={{ email: user.email, premium: await isPremium(user) }} />;
}
