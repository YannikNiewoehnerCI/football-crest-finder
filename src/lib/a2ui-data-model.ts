// ---------------------------------------------------------------------------
// Reactive Data Model with JSON Pointer (RFC 6901) get/set
// ---------------------------------------------------------------------------

type Listener = () => void;

export class DataModel {
  private data: Record<string, unknown> = {};
  private listeners = new Set<Listener>();

  // -- Read -----------------------------------------------------------------

  /** Resolve a JSON Pointer (e.g. "/clubs/0/name") into the data tree. */
  get(pointer: string): unknown {
    if (!pointer || pointer === "/") return this.data;
    const segments = pointer.replace(/^\//, "").split("/");
    let current: unknown = this.data;
    for (const seg of segments) {
      if (current == null || typeof current !== "object") return undefined;
      current = (current as Record<string, unknown>)[seg];
    }
    return current;
  }

  getAll(): Record<string, unknown> {
    return this.data;
  }

  // -- Write ----------------------------------------------------------------

  /** Set a value at a JSON Pointer path, creating intermediates as needed. */
  set(pointer: string, value: unknown): void {
    if (!pointer || pointer === "/") {
      this.data = value as Record<string, unknown>;
      this.notify();
      return;
    }
    const segments = pointer.replace(/^\//, "").split("/");
    const last = segments.pop()!;
    let current: Record<string, unknown> = this.data;
    for (const seg of segments) {
      if (current[seg] == null || typeof current[seg] !== "object") {
        current[seg] = {};
      }
      current = current[seg] as Record<string, unknown>;
    }
    current[last] = value;
    this.notify();
  }

  /** Replace the entire data model. */
  replace(value: unknown): void {
    this.data = (value ?? {}) as Record<string, unknown>;
    this.notify();
  }

  /** Remove a key at a path. */
  delete(pointer: string): void {
    if (!pointer || pointer === "/") {
      this.data = {};
      this.notify();
      return;
    }
    const segments = pointer.replace(/^\//, "").split("/");
    const last = segments.pop()!;
    let current: Record<string, unknown> = this.data;
    for (const seg of segments) {
      if (current[seg] == null || typeof current[seg] !== "object") return;
      current = current[seg] as Record<string, unknown>;
    }
    delete current[last];
    this.notify();
  }

  // -- Pub/sub --------------------------------------------------------------

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }
}
