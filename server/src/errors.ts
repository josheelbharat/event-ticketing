/** An expected failure that maps directly to an HTTP response. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const validationError = (message: string, details?: Record<string, string>) =>
  new AppError(400, 'VALIDATION_ERROR', message, details);
/** A validation failure on one named field. */
export const fieldError = (field: string, message: string) =>
  validationError(`${field}: ${message}`, { [field]: message });
export const unauthorized = (message = 'Authentication required') =>
  new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message: string) => new AppError(403, 'FORBIDDEN', message);
export const notFound = (message: string) => new AppError(404, 'NOT_FOUND', message);
export const conflict = (code: string, message: string) => new AppError(409, code, message);
