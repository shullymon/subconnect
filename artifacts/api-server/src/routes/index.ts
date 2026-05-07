import { Router, type IRouter } from "express";
import healthRouter from "./health";
import subsRouter from "./subs";
import availabilityRouter from "./availability";
import positionsRouter from "./positions";
import assignmentsRouter from "./assignments";
import ratingsRouter from "./ratings";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(subsRouter);
router.use(availabilityRouter);
router.use(positionsRouter);
router.use(assignmentsRouter);
router.use(ratingsRouter);
router.use(adminRouter);

export default router;
