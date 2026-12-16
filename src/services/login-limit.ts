const WINDOW_MS = 15 * 60_000;
const PER_CLIENT = 5;
const OVERALL = 50;

// Failed sign-ins in the last WINDOW_MS, per client and across all clients. The overall cap still holds when a
// client can rotate addresses.
export class LoginLimit {
  private readonly byClient = new Map<string, number[]>();
  private overall: number[] = [];

  retryAfterS(client: string, now = Date.now()): number | null {
    this.prune(now);
    const mine = this.byClient.get(client) ?? [];
    const blockedSince = [
      mine.length >= PER_CLIENT ? mine[mine.length - PER_CLIENT] : null,
      this.overall.length >= OVERALL ? this.overall[this.overall.length - OVERALL] : null,
    ].filter(ts => ts !== null);
    if (blockedSince.length === 0) return null;
    return Math.ceil((Math.max(...blockedSince) + WINDOW_MS - now) / 1000);
  }

  fail(client: string, now = Date.now()): void {
    this.byClient.set(client, [...(this.byClient.get(client) ?? []), now]);
    this.overall.push(now);
  }

  succeed(client: string): void {
    this.byClient.delete(client);
  }

  private prune(now: number): void {
    const cutoff = now - WINDOW_MS;
    this.overall = this.overall.filter(ts => ts > cutoff);
    for (const [client, times] of this.byClient) {
      const kept = times.filter(ts => ts > cutoff);
      if (kept.length === 0) this.byClient.delete(client);
      else this.byClient.set(client, kept);
    }
  }
}
