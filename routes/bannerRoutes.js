import express from "express";
import multer from "multer";
import { db } from "../config/firebase.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// GET ALL BANNERS
router.get("/all", async (req, res) => {
  try {
    const snapshot = await db.collection("banners").orderBy("createdAt", "desc").get();
    const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ status: true, banners: list });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

// ADD BANNER
router.post("/add", upload.fields([{ name: "thumb" }, { name: "full" }]), async (req, res) => {
  try {
    const { thumb, full } = req.files || {};
    // For simplicity, save URLs temporarily (you can implement real storage like Firebase Storage)
    const banner = {
      thumb: thumb ? `uploads/${thumb[0].originalname}` : "",
      full: full ? `uploads/${full[0].originalname}` : "",
      createdAt: new Date(),
    };
    const docRef = await db.collection("banners").add(banner);
    res.json({ status: true, banner: { id: docRef.id, ...banner } });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

// UPDATE BANNER
router.patch("/update/:id", upload.fields([{ name: "thumb" }, { name: "full" }]), async (req, res) => {
  try {
    const { id } = req.params;
    const { thumb, full } = req.files || {};
    const updateData = {};
    if (thumb) updateData.thumb = `uploads/${thumb[0].originalname}`;
    if (full) updateData.full = `uploads/${full[0].originalname}`;
    await db.collection("banners").doc(id).update(updateData);
    res.json({ status: true, message: "Banner updated" });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

// DELETE BANNER
router.delete("/delete/:id", async (req, res) => {
  try {
    await db.collection("banners").doc(req.params.id).delete();
    res.json({ status: true, message: "Banner deleted" });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

export default router;
