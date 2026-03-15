import express from "express";
import { db } from "../config/firebase.js";

const router = express.Router();

/* CREATE / ADD CATEGORY */
/* CREATE / ADD CATEGORY */
router.post("/add", async (req, res) => {
  try {
    const { name, icon, ageGroup, visible } = req.body;
    if (!name || !name.trim()) 
      return res.status(400).json({ error: "Category name is required." });

    // Generate docId based on category name
    const docId = name.trim().toLowerCase().replace(/\s+/g, "_");

    // Check if category already exists
    const docRef = db.collection("categories").doc(docId);
    const docSnap = await docRef.get();
    if (docSnap.exists) {
        // console.log("Category already exists.");
        
      return res.status(400).json({ error: "Category already exists." });
    }

    // Add category
    await docRef.set({
      name,
      icon,
      ageGroup,
      visible: visible !== undefined ? visible : true,
      createdAt: new Date(),
    });

    res.json({ success: true, message: "Category added!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


/* GET ALL CATEGORIES */
router.get("/", async (req, res) => {
  try {
    const snapshot = await db.collection("categories").get();
    const categories = [];
    snapshot.forEach((doc) => categories.push({ id: doc.id, ...doc.data() }));
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* UPDATE CATEGORY */
router.put("/update/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { name, icon, ageGroup, visible } = req.body;

    await db.collection("categories").doc(id).update({
      name,
      icon,
      ageGroup,
      visible,
      updatedAt: new Date(),
    });

    res.json({ success: true, message: "Category updated!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* DELETE CATEGORY */
router.delete("/delete/:id", async (req, res) => {
  try {
    const id = req.params.id;
    await db.collection("categories").doc(id).delete();
    res.json({ success: true, message: "Category deleted!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
