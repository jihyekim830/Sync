import { type DbError } from '@/shared/model/error';

export type DbResult<T> = { data: T; error: null } | { data: null; error: DbError };

