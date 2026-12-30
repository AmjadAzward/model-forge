import { useState } from "react";
export default function Members({ credential }: { credential: string }) {
  const [members, set] = useState<{ id: string; name: string }[]>([]),
    [issued, show] = useState(""),
    [busy, wait] = useState(false);
  async function request(action: string, name?: string, id?: string) {
    const r = await fetch("/api/accounts", {
      method: "POST",
      headers: {
        "x-api-key": credential.trim(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, name, id }),
    });
    const value = await r.json();
    if (!r.ok) throw Error(value.error);
    return value;
  }
  async function manage(action: string, name?: string, id?: string) {
    wait(true);
    show("");
    try {
      if (action !== "list") {
        const data = await request(action, name, id);
        if (data.key)
          show("Save this member key now. It appears only once. " + data.key);
      }
      set(await request("list"));
    } catch (e) {
      show(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Manage member accounts · owner only</summary>
      <p>
        Each member receives a separate model library. Revoking access leaves
        saved models in private storage.
      </p>
      <fieldset disabled={busy}>
        <button onClick={() => manage("list")}>List members</button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            manage("create", String(new FormData(e.currentTarget).get("name")));
          }}
        >
          <label>
            Member name
            <input name="name" required maxLength={36} />
          </label>
          <button>Issue member key</button>
        </form>
        <p style={{ overflowWrap: "anywhere" }} role="status">
          {issued}
        </p>
        {members.map((m) => (
          <p key={m.id}>
            {m.name} · {m.id.slice(0, 8)}{" "}
            <button
              onClick={() => {
                if (confirm("Permanently revoke this member key?"))
                  manage("revoke", undefined, m.id);
              }}
            >
              Revoke
            </button>
          </p>
        ))}
      </fieldset>
    </details>
  );
}
