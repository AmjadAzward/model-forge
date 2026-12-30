import Demo from "../demo";
import Workbench from "../workbench";

export default function Page() {
  return process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL ? (
    <Demo />
  ) : (
    <Workbench />
  );
}
