export {};

declare global {
  namespace Express {
    export interface Request {
      id?: int;
      role?: string
    }
  }
}