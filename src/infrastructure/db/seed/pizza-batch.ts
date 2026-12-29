import { pizzaBatch } from "./pizza-batch-data.ts";
import { runVenueBatch } from "./venue-batch.ts";

await runVenueBatch({ batch: pizzaBatch, label: "pizzerías", productionUrlVar: "PIZZA_PRODUCTION_DATABASE_URL" });
