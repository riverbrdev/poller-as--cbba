import { burgerBatch } from "./burger-batch-data.ts";
import { runVenueBatch } from "./venue-batch.ts";

await runVenueBatch({ batch: burgerBatch, label: "hamburgueserías", productionUrlVar: "BURGER_PRODUCTION_DATABASE_URL" });
