import { DatabaseSync } from "node:sqlite";
import type { WorkerEnv } from "../src/worker/env.ts";

/** Lightweight D1 adapter over Node built-in node:sqlite for fast, deterministic tests. */
export function createTestD1(): D1Database {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const makeStmt = (
    sql: string,
    bound: unknown[] = [],
  ): D1PreparedStatement => {
    const runRaw = () => sqlite.prepare(sql).all(...(bound as never[]));
    const execRaw = () => sqlite.prepare(sql).run(...(bound as never[]));

    return {
      bind(...values: unknown[]) {
        return makeStmt(
          sql,
          values.map((v) => (v === undefined ? null : v)),
        );
      },
      async first<T = unknown>(col?: string): Promise<T | null> {
        const rows = runRaw() as Record<string, unknown>[];
        if (!rows[0]) return null;
        return (col ? rows[0][col] : rows[0]) as T;
      },
      async all<T = unknown>() {
        const results = runRaw() as T[];
        return {
          results,
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: results.length,
            rows_written: 0,
            last_row_id: 0,
            changed_db: false,
            changes: 0,
          },
        };
      },
      async raw<T = unknown[]>() {
        const rows = runRaw() as Record<string, unknown>[];
        return rows.map((r) => Object.values(r)) as T[];
      },
      async run() {
        const info = execRaw();
        return {
          results: [],
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: 0,
            rows_written: Number(info.changes ?? 0),
            last_row_id: Number(info.lastInsertRowid ?? 0),
            changed_db: Number(info.changes ?? 0) > 0,
            changes: Number(info.changes ?? 0),
          },
        };
      },
    } as unknown as D1PreparedStatement;
  };

  return {
    prepare(sql: string) {
      return makeStmt(sql);
    },
    async batch(stmts: D1PreparedStatement[]) {
      const results = [];
      for (const s of stmts) {
        results.push(await s.run());
      }
      return results;
    },
    async exec(sql: string) {
      sqlite.exec(sql);
      return { count: 1, duration: 0 };
    },
  } as unknown as D1Database;
}

/** In-memory R2 Bucket mock for private media tests. */
export function createTestR2(): R2Bucket {
  const store = new Map<string, { body: Uint8Array; contentType?: string }>();
  return {
    async put(
      key: string,
      value: string | ArrayBuffer | ArrayBufferView,
      opts?: R2PutOptions,
    ) {
      let bytes: Uint8Array;
      if (typeof value === "string") {
        bytes = new TextEncoder().encode(value);
      } else if (value instanceof ArrayBuffer) {
        bytes = new Uint8Array(value);
      } else {
        bytes = new Uint8Array(
          value.buffer,
          value.byteOffset,
          value.byteLength,
        );
      }
      const httpMeta = opts?.httpMetadata as R2HTTPMetadata | undefined;
      store.set(key, { body: bytes, contentType: httpMeta?.contentType });
      return {} as R2Object;
    },
    async get(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return {
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(item.body);
            controller.close();
          },
        }),
        httpMetadata: { contentType: item.contentType },
      } as unknown as R2ObjectBody;
    },
    async delete(key: string | string[]) {
      const keys = Array.isArray(key) ? key : [key];
      for (const k of keys) store.delete(k);
    },
  } as unknown as R2Bucket;
}

export function createTestEnv(overrides?: Partial<WorkerEnv>): WorkerEnv {
  return {
    DB: createTestD1(),
    BUCKET: createTestR2(),
    ALLOW_REGISTRATION: "true",
    ...overrides,
  };
}
