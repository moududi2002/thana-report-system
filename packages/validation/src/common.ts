// packages/validation/src/common.ts
import { z } from "zod";

export const idSchema = z.string().uuid("আইডি সঠিক নয়");