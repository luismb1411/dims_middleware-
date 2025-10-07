import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { z } from "zod";
import { haWorkersTable } from "../db/schema";
import {
    workerIdParam,
    newWorker,
    searchWorkersParams,
    updateWorker,
} from "../schemas/workers.schema";

export type NewWorker = InferInsertModel<typeof haWorkersTable>;
export type Worker = InferSelectModel<typeof haWorkersTable>;

export type NewWorkerBody = z.infer<typeof newWorker>;
export type UpdateWorkerBody = z.infer<typeof updateWorker>;
export type GetWorkerParams = z.infer<typeof workerIdParam>;
export type SearchWorkersParams = z.infer<typeof searchWorkersParams>;