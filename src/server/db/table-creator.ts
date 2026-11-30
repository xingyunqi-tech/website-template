import { pgTableCreator } from 'drizzle-orm/pg-core';

// Business tables use an "app_" prefix to avoid naming conflicts.
export const createTable = pgTableCreator((name) => `app_${name}`);
