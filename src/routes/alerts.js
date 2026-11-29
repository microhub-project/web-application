import express from "express";
import alertController from "../controllers/alert.controller.js";
import verifyJWT from "../authMiddleware.js";

const router = express.Router();

router.use(verifyJWT);

router.get("/listar", alertController.listar);
router.get("/resumo", alertController.resumo);
router.post("/resolver", alertController.resolver);
router.post("/concluir", alertController.concluir);
router.get("/ranking", alertController.ranking);

export default router;