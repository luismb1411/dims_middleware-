import { and, asc, between, eq, getTableColumns, ilike, isNull, or } from "drizzle-orm";
import db from "../db/postgresConnection";
import { controllersTable } from "../db/schema";
import {
    NewController,
    Controller,
    SearchControllerParams,
} from "../types/controllers.types";

const { deletedAt, ...columns } = getTableColumns(controllersTable);

export const createController = (newController: NewController) =>
	db.insert(controllersTable).values(newController).returning(columns);

export const updateController = (
	id: Controller["id"],
	controller: Partial<NewController>
) =>
	db
		.update(controllersTable)
		.set(controller)
		.where(and(eq(controllersTable.id, id), isNull(controllersTable.deletedAt)))
		.returning(columns);

export const softDeleteController = (id: Controller["id"]) =>
	db
		.update(controllersTable)
		.set({ deletedAt: new Date() })
		.where(eq(controllersTable.id, id))
		.returning(columns);

export const deleteController = (id: Controller["id"]) =>
	db.delete(controllersTable).where(eq(controllersTable.id, id)).returning();

export const getControllerById = (id: Controller["id"]) =>
	db
		.select(columns)
		.from(controllersTable)
		.where(and(eq(controllersTable.id, id), isNull(controllersTable.deletedAt)));

export const checkOrgNameAndBucket = (
	org: Controller["orgName"],
	bucket: Controller["bucketName"]
) =>
	db
		.select(columns)
		.from(controllersTable)
		.where(
			or(
				eq(controllersTable.orgName, org),
				eq(controllersTable.bucketName, bucket)
			)
		);

export const searchControllers = async (params: SearchControllerParams) => {
	const conditions = [];

	conditions.push(isNull(controllersTable.deletedAt));
	params.id && conditions.push(eq(controllersTable.id, params.id));
	params.name && conditions.push(ilike(controllersTable.name, `%${params.name}%`));
	params.email && conditions.push(eq(controllersTable.email, params.email));
	params.description &&
		conditions.push(ilike(controllersTable.description, `%${params.description}%`));
	params.isActive && conditions.push(eq(controllersTable.isActive, params.isActive));

	if (params.createdAfter && params.createdBefore) {
		conditions.push(
			between(
				controllersTable.createdAt,
				new Date(params.createdAfter),
				new Date(params.createdBefore)
			)
		);
	}
	if (params.updatedAfter && params.updatedBefore) {
		conditions.push(
			between(
				controllersTable.updatedAt,
				new Date(params.updatedAfter),
				new Date(params.updatedBefore)
			)
		);
	}

	const controllers = await db
		.select(columns)
		.from(controllersTable)
		.where(and(...conditions))
		.orderBy(asc(controllersTable.name), asc(controllersTable.id))
		.groupBy(controllersTable.id)
		.limit(params.size)
		.offset((params.page - 1) * params.size);

	const total = await db.$count(controllersTable, and(...conditions));

	return {
		items: controllers,
		total: total,
		page: params.page,
		size: params.size,
	};
};