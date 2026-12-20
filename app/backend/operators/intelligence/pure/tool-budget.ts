// Allocate a fresh guard for each chat stream. Never persist arguments.
type Part = { type: string; name?: string; params?: unknown; reason?: string };
export function stopRound(): (part: Part) => boolean {
  const seen: string[] = [];
  return (part): boolean => {
    if (part.type === "error") return true;
    if (part.type === "finish") return part.reason !== "tool-calls";
    if (part.type !== "tool-call") return false;
    const key = JSON.stringify([part.name, part.params]);
    if (seen.length >= 6 || seen.includes(key)) return true;
    seen.push(key);
    return false;
  };
}
