var express = require('express');
var router = express.Router();
let inventoryModel = require('../schemas/inventories');

// GET all inventories (populate product)
router.get('/', async function (req, res, next) {
    try {
        let result = await inventoryModel.find().populate({
            path: 'product',
            select: 'title slug price category'
        });
        res.send(result);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// GET inventory by ID (populate product)
router.get('/:id', async function (req, res, next) {
    try {
        let result = await inventoryModel.findById(req.params.id).populate({
            path: 'product',
            select: 'title slug price category'
        });
        if (result) {
            res.send(result);
        } else {
            res.status(404).send({ message: 'Inventory not found' });
        }
    } catch (error) {
        res.status(404).send({ message: error.message });
    }
});

// POST /add-stock - { product, quantity }
router.post('/add-stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product and a positive quantity are required' });
        }
        let inventory = await inventoryModel.findOneAndUpdate(
            { product },
            { $inc: { stock: quantity } },
            { new: true, runValidators: true }
        ).populate('product', 'title slug price');
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory not found for this product' });
        }
        res.send(inventory);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST /remove-stock - { product, quantity }
router.post('/remove-stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product and a positive quantity are required' });
        }
        let inventory = await inventoryModel.findOne({ product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory not found for this product' });
        }
        if (inventory.stock < quantity) {
            return res.status(400).send({ message: 'Insufficient stock' });
        }
        inventory.stock -= quantity;
        await inventory.save();
        await inventory.populate('product', 'title slug price');
        res.send(inventory);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST /reservation - { product, quantity } — giảm stock, tăng reserved
router.post('/reservation', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product and a positive quantity are required' });
        }
        let inventory = await inventoryModel.findOne({ product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory not found for this product' });
        }
        if (inventory.stock < quantity) {
            return res.status(400).send({ message: 'Insufficient stock to reserve' });
        }
        inventory.stock -= quantity;
        inventory.reserved += quantity;
        await inventory.save();
        await inventory.populate('product', 'title slug price');
        res.send(inventory);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST /sold - { product, quantity } — giảm reserved, tăng soldCount
router.post('/sold', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product and a positive quantity are required' });
        }
        let inventory = await inventoryModel.findOne({ product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory not found for this product' });
        }
        if (inventory.reserved < quantity) {
            return res.status(400).send({ message: 'Insufficient reserved quantity' });
        }
        inventory.reserved -= quantity;
        inventory.soldCount += quantity;
        await inventory.save();
        await inventory.populate('product', 'title slug price');
        res.send(inventory);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
