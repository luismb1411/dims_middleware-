import { Point } from "@influxdata/influxdb-client";
import { subHours } from "date-fns";
import { FastifyReply, FastifyRequest } from "fastify";
import { adminClient, queryClient, writeClient } from "../db/influxConnection";
import { getControllerById } from "../repositories/controllers.repository";
import {
    DeleteData,
    InfluxRowData,
    NewData,
    RowData,
    SearchData,
} from "../types/data.types";

class DataController {
	async registerData(req: FastifyRequest<{ Body: NewData }>, res: FastifyReply) {
		const newData = req.body as NewData;

		const [org] = await getControllerById(String(newData.controllerId));

		if (!org) {
			return res.status(404).send({ message: "Controller não encontrado" });
		}

		const writeApi = writeClient(org.orgId, org.bucketId);

		const point = new Point(String(newData.sensorName))
			.floatField("value", Number(newData.value))
			.tag("unit", String(newData.unit))
			.timestamp(new Date(String(newData.date)));

		if (newData.raw) {
			point.stringField("raw", JSON.stringify(newData.raw));
		}

		if (typeof newData.tag === "string") {
			point.tag("tag", newData.tag);
		}

		try {
			writeApi.writePoint(point);
			await writeApi.close();
		} catch (error) {
			return res.status(500).send({ message: "Erro ao salvar dados" });
		}

		return res.status(201).send({ message: "Dados salvos com sucesso" });
	}

	async deleteData(req: FastifyRequest<{ Body: DeleteData }>, res: FastifyReply) {
		const deleteData = req.body as DeleteData;

		const [org] = await getControllerById(String(deleteData.controllerId));

		if (!org) {
			return res.status(404).send({ message: "Controller não encontrado" });
		}

		let predicate = "";
		if (deleteData.sensorName) {
			predicate += `_measurement="${deleteData.sensorName}"`;
		}

		if (deleteData.tag) {
			if (deleteData.sensorName) {
				predicate += ` and `;
			}
			predicate += `"tag"="${deleteData.tag}"`;
		}

		// Ensure deleteRange is of expected type
		const deleteRange = deleteData.deleteRange as { after: string; before: string };
		if (!deleteRange || typeof deleteRange.after !== "string" || typeof deleteRange.before !== "string") {
			return res.status(400).send({ message: "deleteRange inválido" });
		}

		await adminClient.delete
			.postDelete({
				body: {
					start: deleteRange.after,
					stop: deleteRange.before,
					predicate: predicate,
				},
				orgID: org.orgId,
				bucketID: org.bucketId,
			})
			.catch((error: any) => {
				console.error("Error deleting data:", error);
				return res.status(500).send({ message: "Erro ao excluir dados" });
			});

		return res.status(200).send({ message: "Dados excluídos com sucesso" });
	}

	async searchData(
		req: FastifyRequest<{ Querystring: SearchData }>,
		res: FastifyReply
	) {
		const searchData = req.query as SearchData;

		const [org] = await getControllerById(String(searchData.controllerId));

		if (!org) {
			return res.status(404).send({ message: "Controller não encontrado" });
		}

		const queryApi = queryClient(org.orgId);

		let queryString = `from(bucket: "${org.bucketName}")\n`;

		if (searchData.startAfter && searchData.endBefore) {
			queryString += `|> range(start: ${searchData.startAfter}, stop: ${searchData.endBefore})\n`;
		} else {
			const now = new Date();
			const start = subHours(now, 24); // Default to 24 hours ago
			queryString += `|> range(start: ${start.toISOString()})\n`;
		}

		if (Array.isArray(searchData.sensorName) && searchData.sensorName.length > 0) {
			const sensorNames = searchData.sensorName
				.map((s: string) => `r._measurement == "${s}"`)
				.join(" or ");

			queryString += `|> filter(fn: (r) => ${sensorNames})\n`;
		}

		if (Array.isArray(searchData.tags) && searchData.tags.length > 0) {
			const tagsFilter = searchData.tags
				.map((tag: string) => `r.tag == "${tag}"`)
				.join(" or ");

			queryString += `|> filter(fn: (r) => ${tagsFilter})\n`;
		}

		queryString += `|> yield(name: "mean")`;

		const results: RowData[] = [];

		for await (const { values, tableMeta } of queryApi.iterateRows(queryString)) {
			const row = tableMeta.toObject(values) as InfluxRowData;
			results.push({
				sensorName: row._measurement,
				value: row._value,
				date: row._time,
				unit: row.unit,
				tag: row.tag,
				raw: row.raw,
			});
		}

		if (results.length === 0) {
			return res.status(404).send({ message: "Nenhum dado encontrado" });
		}

		return res.status(200).send(results);
	}
}

export default new DataController();