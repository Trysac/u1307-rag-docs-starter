// Ambient declaration for the optional "pg" peer used by the pgvector adapter.
// The package is not a runtime dependency; when it is absent the adapter
// reports PG_CLIENT_MISSING.
declare module "pg" {
  export interface PgQueryResult {
    rows: Record<string, unknown>[];
  }

  export class Client {
    constructor(config?: { connectionString?: string });
    connect(): Promise<void>;
    end(): Promise<void>;
    query(sql: string, values?: unknown[]): Promise<PgQueryResult>;
  }

  export default Client;
}
