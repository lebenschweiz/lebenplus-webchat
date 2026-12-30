import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell,{Notice,primaryButton} from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isModerator } from "@/lib/groups";
import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";
export const metadata={title:"Analytics — LebenPlus",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function AnalyticsPage(){
 const user=await currentUser();if(!user)redirect("/login?next=/admin/analytics");
 if(!isModerator(user))return <AccountShell title="Analytics"><Notice tone="error">Dieses interne Dashboard ist nur für Moderatoren.</Notice><Link href="/konto" className={primaryButton}>Zum Konto</Link></AccountShell>;
 return <AnalyticsDashboard/>;
}
