// oxlint-disable effecttsgo/async-function -- these implement Kysely's optional `Driver` savepoint methods, which Kysely awaits as Promises
import { CompiledQuery, type DatabaseConnection, type Driver } from "kysely";

const quoteIdentifier = (name: string) => `"${name.replaceAll('"', '""')}"`;

const runSavepointCommand = async (input: {
  readonly connection: DatabaseConnection;
  readonly command: "savepoint" | "rollback to savepoint" | "release savepoint";
  readonly savepointName: string;
}) => {
  await input.connection.executeQuery(
    CompiledQuery.raw(
      `${input.command} ${quoteIdentifier(input.savepointName)}`,
    ),
  );
};

/**
 * Kysely calls `driver.savepoint?.(…)`, so a custom driver without these
 * methods silently skips SAVEPOINT and a failed savepoint scope would then
 * roll back nothing. Every custom PostgreSQL driver here spreads them in.
 */
export const postgresSavepoints = {
  savepoint: (connection, savepointName) =>
    runSavepointCommand({ connection, command: "savepoint", savepointName }),
  rollbackToSavepoint: (connection, savepointName) =>
    runSavepointCommand({
      connection,
      command: "rollback to savepoint",
      savepointName,
    }),
  releaseSavepoint: (connection, savepointName) =>
    runSavepointCommand({
      connection,
      command: "release savepoint",
      savepointName,
    }),
} satisfies Required<
  Pick<Driver, "savepoint" | "rollbackToSavepoint" | "releaseSavepoint">
>;
