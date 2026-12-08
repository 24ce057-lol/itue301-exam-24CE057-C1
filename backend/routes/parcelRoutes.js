const router = require("express").Router();
const controller = require("../controllers/parcelController");
const auth = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
router.use(auth);
router.post(
  "/",
  authorize("customer"),
  require("../middleware/validateParcel"),
  controller.create,
);
router.get("/my", authorize("customer"), controller.mine);
router.patch("/:id/cancel", controller.cancel);
router.patch("/:id/status", authorize("agent"), controller.updateStatus);
module.exports = router;
