import { randomBytes } from "node:crypto";

const TOKEN_TTL_MS = 60_000;

export class LiveStreams {
  private readonly tokens = new Map<string, { cameraId: string; expiresAt: number }>();
  private active = 0;

  constructor(readonly max: number) {}

  get full(): boolean {
    return this.active >= this.max;
  }

  issue(cameraId: string): { token: string; expiresAt: number } {
    const now = Date.now();
    for (const [token, entry] of this.tokens) if (entry.expiresAt <= now) this.tokens.delete(token);
    const token = randomBytes(24).toString("base64url");
    const expiresAt = now + TOKEN_TTL_MS;
    this.tokens.set(token, { cameraId, expiresAt });
    return { token, expiresAt };
  }

  redeem(token: string | undefined, cameraId: string): boolean {
    if (token === undefined) return false;
    const entry = this.tokens.get(token);
    this.tokens.delete(token);
    return entry !== undefined && entry.cameraId === cameraId && entry.expiresAt > Date.now();
  }

  acquire(): (() => void) | null {
    if (this.full) return null;
    this.active++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.active--;
    };
  }
}
