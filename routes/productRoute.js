import express from "express";
import multer from "multer";
import { db } from "../config/firebase.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// ADD PRODUCT (NO IMAGES SAVED)
router.post("/add-product", upload.any(), async (req, res) => {
  try {
    const {
      name,
      category,
      ageGroup,
      description,
      basePrice,
      discountType,
      discountValue,
      variants,
    } = req.body;

    const parsedVariants = JSON.parse(variants);

    // No image upload → save empty arrays
    const productImgs = [];

    const finalVariants = parsedVariants.map(v => ({
      type: v.type,
      value: v.value,
      useImage: v.useImage,
      images: [],
    }));

    await db.collection("products").add({
      name,
      category,
      ageGroup,
      description,
      basePrice: Number(basePrice),
      discountType,
      discountValue,
      images: productImgs,
      variants: finalVariants,
      createdAt: new Date(),
    });

    return res.json({
      status: true,
      message: "Product added successfully without images!",
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ status: false, error: "Server Error" });
  }
});


// GET ALL PRODUCTS
router.get("/all", async (req, res) => {
  try {
    const snapshot = await db
      .collection("products")
      .orderBy("createdAt", "desc")
      .get();

    const list = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.status(200).json({
      status: true,
      products: list,
    });

  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});


router.get("/:id", async (req, res) => {
  try {
    const doc = await db.collection("products").doc(req.params.id).get();

    if (!doc.exists) return res.json({ status: false, message: "Not found" });

    res.json({ status: true, product: { id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

router.put("/update/:id", upload.any(), async (req, res) => {
  try {
    const { name, category, ageGroup, description, basePrice, discountType, discountValue, variants } = req.body;
    const parsedVariants = JSON.parse(variants);
    const productRef = db.collection("products").doc(req.params.id);

    // Upload images if any
    const uploadedImages = [];
    if (req.files) {
      for (let file of req.files) {
        const blob = bucket.file(`products/${Date.now()}_${file.originalname}`);
        const blobStream = blob.createWriteStream({
          metadata: { contentType: file.mimetype },
        });

        await new Promise((resolve, reject) => {
          blobStream.on("finish", resolve);
          blobStream.on("error", reject);
          blobStream.end(file.buffer);
        });

        const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(blob.name)}?alt=media`;
        uploadedImages.push(url);
      }
    }

    // Update product
    await productRef.update({
      name,
      category,
      ageGroup,
      description,
      basePrice: Number(basePrice),
      discountType,
      discountValue,
      images: uploadedImages.length > 0 ? uploadedImages : [], // replace if new images uploaded
      variants: parsedVariants.map(v => ({
        id: v.id || uuidv4(),
        type: v.type,
        value: v.value,
        useImage: v.useImage,
        images: v.images || [],
      })),
      updatedAt: new Date(),
    });

    res.json({ status: true, message: "Product updated successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: false, error: err.message });
  }
});
router.delete("/delete/:id", async (req, res) => {
  try {
    const docRef = db.collection("products").doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) return res.status(404).json({ status: false, message: "Product not found" });

    const productData = doc.data();

    // Delete main images from Firebase Storage
    if (productData.images && productData.images.length > 0) {
      for (let url of productData.images) {
        const filePath = decodeURIComponent(url.split(`/o/`)[1].split("?")[0]);
        const file = bucket.file(filePath);
        try {
          await file.delete();
        } catch (err) {
          console.warn("Failed to delete image:", filePath, err.message);
        }
      }
    }

    // Delete variant images
    if (productData.variants && productData.variants.length > 0) {
      for (let v of productData.variants) {
        if (v.images && v.images.length > 0) {
          for (let url of v.images) {
            const filePath = decodeURIComponent(url.split(`/o/`)[1].split("?")[0]);
            const file = bucket.file(filePath);
            try {
              await file.delete();
            } catch (err) {
              console.warn("Failed to delete variant image:", filePath, err.message);
            }
          }
        }
      }
    }

    // Delete document from Firestore
    await docRef.delete();

    res.json({ status: true, message: "Product deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: false, error: err.message });
  }
});

router.patch("/update-status/:id", async (req, res) => {
  try {
    const productId = req.params.id;
    const { status } = req.body;

    await db.collection("products").doc(productId).update({ status });

    res.json({ status: true, message: "Product status updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: false, error: err.message });
  }
});




export default router;
