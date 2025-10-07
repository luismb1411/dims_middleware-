import { FastifyInstance } from "fastify";
import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { WORKERS_TAG } from "../constants/swagger";
import WorkersController from "../controllers/workers.controller";
import {
    defaultErrorSchema,
    postgresErrorSchema,
    zodErrorSchema,
} from "../schemas/errors.schema";
import {
    worker,
    workerIdParam,
    newWorker,
    searchWorkersParams,
    updateWorker,
} from "../schemas/workers.schema";
import { paginatedResponseSchema } from "../schemas/utils.schema";

const workersRouter: FastifyPluginAsyncZod = async (fastify: FastifyInstance) => {
	fastify.post(
		"/",
		{
			schema: {
				tags: [WORKERS_TAG],
				summary: "Cadastro de um novo worker",
				body: newWorker,
				response: {
					200: worker,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		WorkersController.createWorker
	);
	fastify.get(
		"/:id",
		{
			schema: {
				tags: [WORKERS_TAG],
				summary: "Consultar um worker por ID",
				params: workerIdParam,
				response: {
					200: worker,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		WorkersController.getWorker
	);
	fastify.patch(
		"/:id",
		{
			schema: {
				tags: [WORKERS_TAG],
				summary: "Atualizar um worker por ID",
				params: workerIdParam,
				body: updateWorker,
				response: {
					200: worker,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		WorkersController.updateWorker
	);
	fastify.delete(
		"/:id",
		{
			schema: {
				tags: [WORKERS_TAG],
				summary: "Deletar um worker por ID",
				params: workerIdParam,
				response: {
					200: z.object({}).describe("Worker deletado com sucesso"),
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		WorkersController.deleteWorker
	);
	fastify.get(
		"/search",
		{
			schema: {
				tags: [WORKERS_TAG],
				summary: "Consultar um ou mais workers",
				querystring: searchWorkersParams,
				response: {
					200: z
						.object({ items: z.array(worker) })
						.extend(paginatedResponseSchema.shape)
						.describe("Lista de workers"),
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		WorkersController.searchWorkers
	);
};

export default workersRouter;