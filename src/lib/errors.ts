/** Single base error of the library with a stable machine-readable `code`. */
export class RagDocsError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message.length > 200 ? `${message.slice(0, 197)}...` : message);
    this.name = "RagDocsError";
    this.code = code;
  }
}
