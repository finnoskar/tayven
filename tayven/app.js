import express from "express";
import ejs from "ejs";
import multer from "multer";
import mongoose from "mongoose";
import session from "express-session";
import 'dotenv/config';


import { connectDB, ProductModel, QuoteModel, Info } from "./data.js"
import cartRouter from "./routes/cart-routes.js";
import productRouter from "./routes/product-routes.js";

const app = express();
const PORT = process.env.PORT;
const DB_URI = process.env.DB_URI;

app.set("view engine", "ejs");
console.log("remove something");

app.use(express.json());
app.use(express.urlencoded({ extended: true }))
app.use(express.static('public'));
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60, // after development, set it to 1000 * 60 * 60 * 2
        secure: false,
    }
}));

export const db = await connectDB();
(async function debug_connection() {
    const collections = await mongoose.connection.db
        .listCollections()
        .toArray();

    console.log("COLLECTIONS:", collections.map(c => c.name));

    const rawData = await mongoose.connection.db
        .collection("tayveninfo")
        .find({})
        .toArray();

    console.log("RAW DATA:", rawData);

    console.log("MODEL COLLECTION:", Info.collection.name);

    console.log(
        "MONGOOSE COUNT:",
        await Info.countDocuments()
    );

    console.log(
        "MONGOOSE DATA:",
        await Info.find().lean()
    );
})()
export const products = await ProductModel.find();

export const quotes = await QuoteModel.find();

export const tayvenInfo = await Info.findOne().lean();

app.get("/", async (req, res) => {
    res.render("index", {
        ...tayvenInfo
    });
    console.log('Home page loaded: /index')
})

app.post("/add-to-cart/:sku", async (req, res) => {
    console.log("received request: add");
    console.log(req.params.sku);
    const product = await ProductModel.findOne({ sku: req.params.sku }).lean();
    if (!product) {
        console.log("Could not find product sku: " + req.params.sku);
        return res.status(400).send("Could not find product sku: " + req.params.sku) ;
    } else {
        let cartStructure = {
            contact: {},
            items: []
        }
        req.session.cart = req.session.cart || {...cartStructure};

        const isDuplicate = req.session.cart.items.some(item => item.sku === req.params.sku);

        if (isDuplicate) {
            req.session.cart.items.find(item => item.sku === req.params.sku).quantity += 1;
            return res.send("Incremented Quantity of Product");
        }
        req.session.cart.items.push({sku: req.params.sku, quantity: 1})
        return res.send("Added");
    }
})

app.get("/mowing", (req, res) => {
    res.render("mowing", {
        ...tayvenInfo
    });
})

app.post("/quotes", async (req, res) => {
    res.redirect("/");
    const { contact, options } = req.body;
    const quote = new QuoteModel({
        contact: contact,
        details: options
    });
    await quote.save();
    // use email api to send the data
})

app.use("/products", productRouter);

app.use("/cart", cartRouter);

app.get("/*error", (req, res) => {
    res.render("error", {
        message: `Oops! We can't find the page at "${req.path}". It might be mispelled or otherwise malformed. <br>Please return to the home page`,
        errorcode: 404,
        ...tayvenInfo
    });
})

app.listen(PORT, ()=>{console.log("Server running on port: " + PORT)});

