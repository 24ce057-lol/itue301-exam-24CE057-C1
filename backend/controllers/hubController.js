const Hub = require("../models/Hub");
const cache = require("../utils/cache");
let generation = 0;
exports.list = async (req, res) => {
  let hubs = cache.get("hubs:all");
  if (hubs !== undefined)
    return res.set("X-Cache", "HIT").json({ success: true, hubs });
  const version = generation;
  hubs = await Hub.find().sort({ name: 1 }).lean();
  // An overlapping PATCH must not allow an old query to repopulate the cache.
  if (version === generation) cache.set("hubs:all", hubs);
  res.set("X-Cache", "MISS").json({ success: true, hubs });
};
exports.toggle = async (req, res) => {
  // MongoDB flips the stored value atomically, avoiding a read-then-write race.
  const hub = await Hub.findOneAndUpdate(
    { _id: req.params.id },
    [
      {
        $set: {
          isOperational: { $not: ["$isOperational"] },
          updatedAt: "$$NOW",
        },
      },
    ],
    { returnDocument: "after", updatePipeline: true },
  );
  if (!hub)
    return res.status(404).json({ success: false, message: "Hub not found" });
  // Invalidate both cached data and any older read still awaiting MongoDB.
  generation++;
  cache.del("hubs:all");
  res.json({ success: true, hub });
};
