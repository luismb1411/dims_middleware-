import { FastifyInstance } from "fastify";
import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { CONTROLLERS_TAG } from "../constants/swagger";
import ControllersController from "../controllers/controllers.controller";
import {
    defaultErrorSchema,
    postgresErrorSchema,
    zodErrorSchema,
} from "../schemas/errors.schema";
import {
    newController,
    controller,
    controllerIdParam,
    searchControllerParams,
    updateController,
} from "../schemas/controllers.schema";
import { paginatedResponseSchema } from "../schemas/utils.schema";

const controllersRouter: FastifyPluginAsyncZod = async (fastify: FastifyInstance) => {
	fastify.post(
		"/",
		{
			schema: {
				tags: [CONTROLLERS_TAG],
				summary: "Criar um novo controller",
				body: newController,
				response: {
					201: controller,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		ControllersController.createController
	);
	fastify.get(
		"/:id",
		{
			schema: {
				tags: [CONTROLLERS_TAG],
				summary: "Consultar um controller por ID",
				params: controllerIdParam,
				response: {
					200: controller,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		ControllersController.getController
	);
	fastify.patch(
		"/:id",
		{
			schema: {
				tags: [CONTROLLERS_TAG],
				summary: "Atualizar um controller por ID",
				params: controllerIdParam,
				body: updateController,
				response: {
					200: controller,
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		ControllersController.updateController
	);
	fastify.delete(
		"/:id",
		{
			schema: {
				tags: [CONTROLLERS_TAG],
				summary: "Deletar um controller por ID",
				params: controllerIdParam,
				response: {
					200: z.object({}).describe("Controller deletado com sucesso"),
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		ControllersController.deleteController
	);
	fastify.get(
		"/search",
		{
			schema: {
				tags: [CONTROLLERS_TAG],
				summary: "Procurar controllers",
				querystring: searchControllerParams,
				response: {
					200: z
						.object({ items: z.array(controller) })
						.extend(paginatedResponseSchema.shape)
						.describe("Lista de controllers encontrados"),
					400: zodErrorSchema,
					500: postgresErrorSchema,
					501: defaultErrorSchema,
				},
			},
		},
		ControllersController.searchControllers
	);
};

export default controllersRouter;