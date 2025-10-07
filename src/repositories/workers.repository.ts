import { and, asc, between, eq, getTableColumns, like, isNull } from "drizzle-orm";
import db from "../db/postgresConnection";
import { haWorkersTable } from "../db/schema";
import {
	Worker,
	NewWorker,
	SearchWorkersParams,
} from "../types/workers.types";

const { deletedAt, ...columns } = getTableColumns(haWorkersTable);

export const createWorker = (newWorker: NewWorker) =>
	db.insert(haWorkersTable).values(newWorker).returning(columns);

export const getWorkerById = (id: Worker["id"]) =>
	db
		.select(columns)
		.from(haWorkersTable)
		.where(and(eq(haWorkersTable.id, id), isNull(haWorkersTable.deletedAt)));

export const updateWorker = (id: Worker["id"], worker: Partial<Worker>) =>
	db
		.update(haWorkersTable)
		.set(worker)
		.where(and(eq(haWorkersTable.id, id), isNull(haWorkersTable.deletedAt)))
		.returning(columns);

export const softDeleteWorker = (id: Worker["id"]) =>
	db
		.update(haWorkersTable)
		.set({ deletedAt: new Date() })
		.where(eq(haWorkersTable.id, id))
		.returning(columns);

export const deleteWorker = (id: Worker["id"]) =>
	db.delete(haWorkersTable).where(eq(haWorkersTable.id, id)).returning();

export const searchWorkers = async (params: SearchWorkersParams) => {
	const conditions = [];

	conditions.push(isNull(haWorkersTable.deletedAt));
	if (typeof params.id === "string" && params.id) {
		conditions.push(eq(haWorkersTable.id, params.id));
	}
	if (typeof params.name === "string" && params.name) {
		conditions.push(like(haWorkersTable.name, `%${params.name}%`));
	}
	if (typeof params.macAddress === "string" && params.macAddress) {
		conditions.push(like(haWorkersTable.macAddress, `%${params.macAddress}%`));
	}
	if (params.createdAfter && params.createdBefore && typeof params.createdAfter === "string" && typeof params.createdBefore === "string") {
		conditions.push(
			between(
				haWorkersTable.createdAt,
				new Date(params.createdAfter),
				new Date(params.createdBefore)
			)
		);
	}
	if (params.updatedAfter && params.updatedBefore && typeof params.updatedAfter === "string" && typeof params.updatedBefore === "string") {
		conditions.push(
			between(
				haWorkersTable.updatedAt,
				new Date(params.updatedAfter),
				new Date(params.updatedBefore)
			)
		);
	}
	const size = typeof params.size === "number" ? params.size : 10;
	const page = typeof params.page === "number" ? params.page : 1;

	const workers = await db
		.select()
		.from(haWorkersTable)
		.where(and(...conditions))
		.orderBy(asc(haWorkersTable.name), asc(haWorkersTable.id))
		.groupBy(haWorkersTable.id)
		.limit(size)
		.offset((page - 1) * size);

	const total = await db.$count(haWorkersTable, and(...conditions));

	return {
		items: workers,
		total: total,
		page: page,
		size: size,
	};
};