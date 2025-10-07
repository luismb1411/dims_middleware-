import { FastifyReply, FastifyRequest } from "fastify";
import createHttpError from "http-errors";
import {
    createWorker,
    getWorkerById,
    searchWorkers,
    softDeleteWorker,
    updateWorker,
} from "../repositories/workers.repository";
import {
    GetWorkerParams,
    NewWorkerBody,
    SearchWorkersParams,
    UpdateWorkerBody,
} from "../types/workers.types";

class WorkersController {
	async createWorker(
		req: FastifyRequest<{ Body: NewWorkerBody }>,
		res: FastifyReply
	) {
		const { name, controllerId, macAddress } = req.body as NewWorkerBody;

		if (!name || !controllerId || !macAddress) {
			throw createHttpError.BadRequest("Campos obrigatórios ausentes: name, controllerId, macAddress");
		}

		const [worker] = await createWorker({ name, controllerId, macAddress });

		if (!worker) {
			throw createHttpError.InternalServerError(
				"Erro ao criar worker no banco"
			);
		}

		return res.status(201).send(worker);
	}

	async getWorker(
		req: FastifyRequest<{ Params: GetWorkerParams }>,
		res: FastifyReply
	) {
		const { id } = req.params as GetWorkerParams;

		const [worker] = await getWorkerById(id);

		if (!worker) {
			throw createHttpError.NotFound("Worker não encontrado");
		}

		return res.send(worker);
	}

	async updateWorker(
		req: FastifyRequest<{ Params: GetWorkerParams; Body: UpdateWorkerBody }>,
		res: FastifyReply
	) {
		const { id } = req.params as GetWorkerParams;

		const [worker] = await getWorkerById(id);

		if (!worker) {
			throw createHttpError.NotFound("Worker não encontrado");
		}

		const updatedWorker = await updateWorker(id, req.body as UpdateWorkerBody);

		if (!updatedWorker) {
			throw createHttpError.InternalServerError(
				"Erro ao atualizar worker no banco"
			);
		}

		return res.send(updatedWorker);
	}

	async deleteWorker(
		req: FastifyRequest<{ Params: GetWorkerParams }>,
		res: FastifyReply
	) {
		const { id } = req.params as GetWorkerParams;

		const [worker] = await getWorkerById(id);

		if (!worker) {
			throw createHttpError.NotFound("Worker não encontrado");
		}

		const deletedWorker = await softDeleteWorker(id);

		if (!deletedWorker) {
			throw createHttpError.InternalServerError(
				"Erro ao deletar worker no banco"
			);
		}

		return res.send();
	}

	async searchWorkers(
		req: FastifyRequest<{ Querystring: SearchWorkersParams }>,
		res: FastifyReply
	) {
		const params = req.query as SearchWorkersParams;

		const workers = await searchWorkers(params);

		return res.send(workers);
	}
}

export default new WorkersController();