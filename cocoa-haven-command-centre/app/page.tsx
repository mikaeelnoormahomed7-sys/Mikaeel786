import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAdminEmailAllowed, isLocalPreviewHost } from "@/lib/auth";
import { chatGPTSignInPath, chatGPTSignOutPath, getChatGPTUser } from "./chatgpt-auth";
import { CommandCentre } from "./command-centre";
export const dynamic = "force-dynamic";
export default async function Home() {
  const requestHeaders = await headers(); const preview = isLocalPreviewHost(requestHeaders.get("host")); const user = await getChatGPTUser();
  if (!preview && !user) redirect(chatGPTSignInPath("/"));
  if (user && !isAdminEmailAllowed(user.email)) return <main className="access-page"><section className="access-card"><div className="brand-mark large">MZ</div><p className="eyebrow">The Cocoa Haven</p><h1>This account does not have command-centre access.</h1><p>Sign in with an approved Cocoa Haven account, or ask the owner to add this email to the team.</p><a className="primary-button" href={chatGPTSignOutPath("/")}>Sign in with another account</a></section></main>;
  return <CommandCentre userName={user?.displayName ?? "Cocoa Haven team"} preview={preview} signOutPath={preview ? null : chatGPTSignOutPath("/")} />;
}
