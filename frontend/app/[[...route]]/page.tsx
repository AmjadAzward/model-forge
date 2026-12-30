import Demo from "../demo";
import Workbench from "../workbench";
import Landing from "../landing";
export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>;
}) {
  const page = (await params).route?.[0];
  const hosted = process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL;
  if (page === "lab" || page === "cloud")
    return <Demo initialCloud={page === "cloud"} />;
  if (hosted) return <Landing />;
  return <Workbench />;
}
