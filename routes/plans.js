import express from "express";
import pool from "../db.js";
import { authenticate, authorizeRoles } from "../middleware/middleauth.js";

const router = express.Router();
const allowedTypes = ["Health", "Life", "Car", "Home", "Travel"];

function validatePlan(req, res, next) {
  const { name, type, premium, coverAmount, description, image = "" } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Plan name is required." });
  }
  if (!allowedTypes.includes(type)) {
    return res.status(400).json({ error: "Choose a valid insurance type." });
  }
  if (!Number.isFinite(Number(premium)) || Number(premium) <= 0) {
    return res.status(400).json({ error: "Premium must be a positive number." });
  }
  if (!Number.isFinite(Number(coverAmount)) || Number(coverAmount) <= 0) {
    return res.status(400).json({ error: "Cover amount must be a positive number." });
  }
  if (typeof description !== "string" || !description.trim()) {
    return res.status(400).json({ error: "Description is required." });
  }
  if (typeof image !== "string") {
    return res.status(400).json({ error: "Image must be a text URL." });
  }

  req.plan = {
    name: name.trim(),
    type,
    premium: Number(premium),
    coverAmount: Number(coverAmount),
    image: image.trim(),
    description: description.trim()
  };
  next();
}

// Public: the Plans page loads plans before login.
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, type, premium, cover_amount AS "coverAmount",
              image, description
       FROM insurance_plans
       ORDER BY id ASC`
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Get plans error:", error.message);
    return res.status(500).json({ error: "Could not load insurance plans." });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "Invalid plan ID." });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, type, premium, cover_amount AS "coverAmount",
              image, description
       FROM insurance_plans WHERE id = $1`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Plan not found." });
    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Get plan error:", error.message);
    return res.status(500).json({ error: "Could not load this plan." });
  }
});

// Admin-only create/update/delete.
router.post("/", authenticate, authorizeRoles("admin"), validatePlan, async (req, res) => {
  try {
    const p = req.plan;
    const result = await pool.query(
      `INSERT INTO insurance_plans (name, type, premium, cover_amount, image, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, type, premium, cover_amount AS "coverAmount", image, description`,
      [p.name, p.type, p.premium, p.coverAmount, p.image, p.description]
    );
    return res.status(201).json({ message: "Plan added successfully.", plan: result.rows[0] });
  } catch (error) {
    console.error("Create plan error:", error.message);
    return res.status(500).json({ error: "Could not add the plan." });
  }
});

router.put("/:id", authenticate, authorizeRoles("admin"), validatePlan, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid plan ID." });

  try {
    const p = req.plan;
    const result = await pool.query(
      `UPDATE insurance_plans
       SET name=$1, type=$2, premium=$3, cover_amount=$4, image=$5, description=$6
       WHERE id=$7
       RETURNING id, name, type, premium, cover_amount AS "coverAmount", image, description`,
      [p.name, p.type, p.premium, p.coverAmount, p.image, p.description, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Plan not found." });
    return res.json({ message: "Plan updated successfully.", plan: result.rows[0] });
  } catch (error) {
    console.error("Update plan error:", error.message);
    return res.status(500).json({ error: "Could not update the plan." });
  }
});

router.delete("/:id", authenticate, authorizeRoles("admin"), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid plan ID." });

  try {
    const result = await pool.query(
      `DELETE FROM insurance_plans
       WHERE id=$1
       RETURNING id, name, type, premium, cover_amount AS "coverAmount", image, description`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Plan not found." });
    return res.json({ message: "Plan deleted successfully.", plan: result.rows[0] });
  } catch (error) {
    console.error("Delete plan error:", error.message);
    return res.status(500).json({ error: "Could not delete the plan." });
  }
});

export default router;
