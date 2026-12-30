import { get } from "@vercel/blob";
import { notFound } from "next/navigation";
import { names, type Algorithm } from "../../classifiers";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "ModelForge · Shared evaluation",
  robots: { index: false, follow: false },
};
export default async function Shared({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const blob = await get("shares/" + token + ".json", {
    access: "private",
    useCache: false,
  });
  if (!blob?.stream) notFound();
  const { algorithm, correct, total, count } = await new Response(
    blob.stream,
  ).json();
  return (
    <div className="content" style={{ maxWidth: 720 }}>
      <a href="/">ModelForge</a>
      <section className="hero">
        <small>SHARED EVALUATION</small>
        <h1>{names[algorithm as Algorithm]}</h1>Binary classifier · {count}{" "}
        numeric features
      </section>
      <section>
        <h2>Held-out accuracy</h2>
        <strong>{((correct / total) * 100).toFixed(1)}%</strong>
        {correct} of {total} test rows classified correctly.
        <p>
          ModelForge fitted this model on a seeded 80% split and evaluated it on
          the remaining rows at a class 1 threshold of 0.5. This score describes
          one split of a user-supplied dataset.
        </p>
      </section>
      <a href="/lab">Explore the interactive lab →</a>
    </div>
  );
}
