import { get, put, del, list } from "@vercel/blob";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function owner(req: Request) {
  const key = Buffer.from(process.env.FORGE_CLOUD_KEY || "");
  const input = Buffer.from(req.headers.get("x-api-key") || "");
  return (
    key.length > 0 && input.length === key.length && timingSafeEqual(input, key)
  );
}
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export async function scope(req: Request) {
  if (owner(req)) return "classifiers/";
  const key = req.headers.get("x-api-key") || "";
  if (!/^mf_[0-9a-f]{64}$/.test(key)) return null;
  const id = hash(key);
  const account = await get("accounts/" + id + ".json", {
    access: "private",
    useCache: false,
  });
  if (!account?.stream) return null;
  await new Response(account.stream).text();
  return "members/" + id + "/";
}
export async function accounts(req: Request) {
  if (!owner(req))
    return Response.json({ error: "Owner access required" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (
    body?.action === "create" &&
    typeof body.name === "string" &&
    /^[\w -]{1,36}$/.test(body.name) &&
    body.name.trim()
  ) {
    const key = "mf_" + randomBytes(32).toString("hex");
    const id = hash(key);
    await put("accounts/" + id + ".json", JSON.stringify({ name: body.name }), {
      access: "private",
      addRandomSuffix: false,
    });
    return Response.json({ key, id });
  }
  if (
    body?.action === "revoke" &&
    typeof body.id === "string" &&
    /^[0-9a-f]{64}$/.test(body.id)
  ) {
    await del("accounts/" + body.id + ".json");
    return Response.json({ revoked: true });
  }
  if (body?.action === "list") {
    const result = await list({ prefix: "accounts/", limit: 100 });
    return Response.json(
      await Promise.all(
        result.blobs.map(async (b) => {
          const record = await get(b.pathname, {
            access: "private",
            useCache: false,
          });
          return {
            id: b.pathname.slice(9, -5),
            name: record?.stream
              ? (await new Response(record.stream).json()).name
              : "Revoked",
          };
        }),
      ),
    );
  }
  return Response.json(
    { error: "Use 1–36 letters, numbers, spaces or hyphens" },
    { status: 422 },
  );
}
