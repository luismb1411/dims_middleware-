import { FastifyReply, FastifyRequest } from "fastify";
import createHttpError from "http-errors";
import { adminClient } from "../db/influxConnection";
import {
    checkOrgNameAndBucket,
    createController,
    getControllerById,
    searchControllers,
    softDeleteController,
    updateController,
} from "../repositories/controllers.repository";
import {
    GetControllerParams,
    NewControllerBody,
    SearchControllerParams,
    UpdateControllerBody,
} from "../types/controllers.types";

class ControllersController {
	async createController(
		req: FastifyRequest<{ Body: NewControllerBody }>,
		res: FastifyReply
	) {
		const body = req.body as NewControllerBody;
		const orgName = body.name.toLocaleLowerCase().replace(/\s+/g, "-");
		const bucketName = `bucket-${orgName}`;

		// Check if the controller or bucket already exists
		const existingController = await checkOrgNameAndBucket(orgName, bucketName);

		if (existingController.length > 0) {
			throw createHttpError.Conflict("Controller com esse nome já existe");
		}

		//Create the organization and bucket in influxDB
		const org = await adminClient.orgs
			.postOrgs({
				body: {
					name: orgName,
					description: `Organização criada pelo sistema para o Controller [${body.name}]`,
				},
			})
			.catch((err) => {
				console.error("Erro ao criar organização no InfluxDB", err);
				throw createHttpError.InternalServerError(
					"Erro ao criar organização no InfluxDB"
				);
			});

		const bucket = await adminClient.buckets
			.postBuckets({
				body: {
					name: bucketName,
					description: `Bucket criado pelo sistema para o Controller [${body.name}]`,
					orgID: org.id!,
				},
			})
			.catch((err) => {
				console.error("Erro ao criar bucket no InfluxDB", err);
				throw createHttpError.InternalServerError(
					"Erro ao criar bucket no InfluxDB"
				);
			});

		const [controller] = await createController({
			...body,
			orgName,
			orgId: org.id!,
			bucketName,
			bucketId: bucket.id!,
		});

		if (!controller) {
			throw createHttpError.InternalServerError(
				"Erro ao criar controller no banco"
			);
		}

		return res.status(201).send(controller);
	}

	async getController(
		req: FastifyRequest<{ Params: GetControllerParams }>,
		res: FastifyReply
	): Promise<void> {
		const params = req.params as GetControllerParams;
		const { id } = params;

		const [controller] = await getControllerById(id);

		if (!controller) {
			throw createHttpError.NotFound("Controller não encontrado");
		}

		return res.send(controller);
	}

	async updateController(
		req: FastifyRequest<{
			Params: GetControllerParams;
			Body: UpdateControllerBody;
		}>,
		res: FastifyReply
	): Promise<void> {
		const params = req.params as GetControllerParams;
		const body = req.body as UpdateControllerBody;
		const { id } = params;

		const [controller] = await getControllerById(id);

		if (!controller) {
			throw createHttpError.NotFound("Controller não encontrado");
		}

		let orgName: string | undefined = undefined;
		let bucketName: string | undefined = undefined;
		if (body.name && body.name !== controller.name) {
			orgName = body.name.toLocaleLowerCase().replace(/\s+/g, "-");
			bucketName = `bucket-${orgName}`;

			await adminClient.orgs
				.patchOrgsID({
					body: {
						name: orgName,
						description: `Organização criada pelo sistema para o Controller [${body.name}]`,
					},
					orgID: controller.orgId,
				})
				.catch((err) => {
					console.error("Erro ao atualizar organização no InfluxDB", err);
					throw createHttpError.InternalServerError(
						"Erro ao atualizar organização no InfluxDB"
					);
				});

			await adminClient.buckets
				.patchBucketsID({
					body: {
						name: bucketName,
						description: `Bucket criado pelo sistema para o Controller [${body.name}]`,
					},
					bucketID: controller.bucketId,
				})
				.catch((err) => {
					console.error("Erro ao atualizar organização no InfluxDB", err);
					throw createHttpError.InternalServerError(
						"Erro ao atualizar organização no InfluxDB"
					);
				});
		}

		const updatedController = await updateController(id, {
			...body,
			orgName: orgName || controller.orgName,
			bucketName: bucketName || controller.bucketName,
		});

		if (!updatedController) {
			throw createHttpError.InternalServerError(
				"Erro ao atualizar controller no banco"
			);
		}

		return res.send(updatedController);
	}

	async deleteController(
		req: FastifyRequest<{ Params: GetControllerParams }>,
		res: FastifyReply
	): Promise<void> {
		const params = req.params as GetControllerParams;
		const { id } = params;

		const [controller] = await getControllerById(id);

		if (!controller) {
			throw createHttpError.NotFound("Controller não encontrado");
		}

		// Soft delete the organization in InfluxDB
		await adminClient.orgs
			.deleteOrgsID({
				orgID: controller.orgId,
			})
			.catch((err) => {
				console.error("Erro ao deletar organização no InfluxDB", err);
				throw createHttpError.InternalServerError(
					"Erro ao deletar organização no InfluxDB"
				);
			});

		const deletedController = await softDeleteController(id);

		if (!deletedController) {
			throw createHttpError.InternalServerError(
				"Erro ao deletar controller no banco"
			);
		}

		return res.send();
	}

	async searchControllers(
		req: FastifyRequest<{ Querystring: SearchControllerParams }>,
		res: FastifyReply
	): Promise<void> {
		const params = req.query as SearchControllerParams;

		const controllers = await searchControllers(params);

		return res.send(controllers);
	}
}

export default new ControllersController();