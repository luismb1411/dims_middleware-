import { isBefore } from "date-fns";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import z from "zod";
import { controllersTable } from "../db/schema";
import { paginationSchema } from "./utils.schema";

export const controllerId = z
	.string({
		invalid_type_error: "ID deve ser uma string",
		required_error: "ID é obrigatório",
		description: "ID do controller",
	})
	.uuid({ message: "ID deve ser um UUID válido" });

export const controllerIdParam = z.object({ id: controllerId });

export const controller = createSelectSchema(controllersTable)
	.omit({ deletedAt: true })
	.strict()
	.describe("Controller");

export const newController = createInsertSchema(controllersTable, {
	isActive: z.boolean({
		invalid_type_error: "isActive deve ser um booleano",
		description: "Se o acesso do controller está ativo",
	}),
	name: z
		.string({
			invalid_type_error: "name deve ser uma string",
			description: "Nome do controller",
		})
		.transform((val) => val.trim()),
	description: z
		.string({
			invalid_type_error: "description deve ser uma string",
			description: "Descrição do controller",
		})
		.transform((val) => val.trim()),
	email: z
		.string({
			invalid_type_error: "email deve ser uma string",
			description: "Email do controller",
		})
		.email({ message: "Email deve ser um email válido" })
		.transform((val) => val.trim()),
})
	.omit({
		id: true,
		bucketName: true,
		orgName: true,
		orgId: true,
		bucketId: true,
		createdAt: true,
		updatedAt: true,
		deletedAt: true,
	})
	.strict();

export const updateController = newController.partial().strict();

export const searchControllerParams = z
	.object({
		id: controllerId.optional(),
		name: z
			.string({
				invalid_type_error: "name deve ser uma string",
				description: "[Parcial] Nome do controller",
			})
			.optional(),
		email: z
			.string({
				invalid_type_error: "email deve ser uma string",
				description: "[Exato] Email do controller",
			})
			.optional(),
		description: z
			.string({
				invalid_type_error: "description deve ser uma string",
				description: "[Parcial] Descrição do controller",
			})
			.optional(),
		isActive: z
			.boolean({
				invalid_type_error: "isActive deve ser um booleano",
				description: "[Exato] Se o acesso do controller está ativo",
			})
			.optional(),
		createdAfter: z
			.string({
				invalid_type_error: "Data inicial deve ser uma string",
				description:
					"Data inicial do intervalo da data de criação, exemplo: '2023-10-01T00:00:00Z'",
			})
			.datetime({ offset: true })
			.optional(),
		createdBefore: z
			.string({
				invalid_type_error: "Data final deve ser uma string",
				description:
					"Data final do intervalo da data de criação, exemplo: '2023-10-01T00:00:00Z'",
			})
			.datetime({ offset: true })
			.optional(),
		updatedAfter: z
			.string({
				invalid_type_error: "Data inicial deve ser uma string",
				description:
					"Data inicial do intervalo da data de atualização, exemplo: '2023-10-01T00:00:00Z'",
			})
			.datetime({ offset: true })
			.optional(),
		updatedBefore: z
			.string({
				invalid_type_error: "Data final deve ser uma string",
				description:
					"Data final do intervalo da data de atualização, exemplo: '2023-10-01T00:00:00Z'",
			})
			.datetime({ offset: true })
			.optional(),
	})
	.extend(paginationSchema.shape)
	.strict()
	.refine(
		(d) =>
			(d.createdAfter && d.createdBefore) || (!d.createdAfter && !d.createdBefore),
		{
			message:
				"Se a data de criação for informada, deve-se informar o intervalo completo.",
		}
	)
	.refine(
		(d) =>
			(d.updatedAfter && d.updatedBefore) || (!d.updatedAfter && !d.updatedBefore),
		{
			message:
				"Se a data de atualização for informada, deve-se informar o intervalo completo.",
		}
	)
	.refine(
		(d) => {
			if (!d.createdAfter || !d.createdBefore) return true;
			return isBefore(d.createdAfter, d.createdBefore);
		},
		{
			message: "A data inicial deve ser anterior à data final",
		}
	)
	.refine(
		(d) => {
			if (!d.updatedAfter || !d.updatedBefore) return true;
			return isBefore(d.updatedAfter, d.updatedBefore);
		},
		{
			message: "A data inicial deve ser anterior à data final",
		}
	);