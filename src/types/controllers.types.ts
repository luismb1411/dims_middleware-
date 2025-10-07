import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { z } from "zod";
import { controllersTable } from "../db/schema";
import {
    newController,
    controllerIdParam,
    searchControllerParams,
    updateController,
} from "../schemas/controllers.schemas";

export type NewController = InferInsertModel<typeof controllersTable>;
export type Controller = InferSelectModel<typeof controllersTable>;

export type NewControllerBody = z.infer<typeof newController>;
export type UpdateControllerBody = z.infer<typeof updateController>;
export type GetControllerParams = z.infer<typeof controllerIdParam>;
export type SearchControllerParams = z.infer<typeof searchControllerParams>;