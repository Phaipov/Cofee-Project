const db = require('../config/db');

exports.getAllInventory = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                i.inventory_id,
                i.product_id,
                p.name AS product_name,
                i.stock_quantity,
                i.supplier,
                i.last_update
            FROM inventory i
            LEFT JOIN product p
                ON i.product_id = p.product_id
            ORDER BY i.inventory_id DESC
        `);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getInventoryById = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                i.inventory_id,
                i.product_id,
                p.name AS product_name,
                i.stock_quantity,
                i.supplier,
                i.last_update
            FROM inventory i
            LEFT JOIN product p
                ON i.product_id = p.product_id
            WHERE i.inventory_id = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Inventory not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createInventory = async (req, res) => {
    try {
        const { product_id, stock_quantity, supplier } = req.body;

        if (!product_id || stock_quantity === undefined) {
            return res.status(400).json({
                message: 'product_id and stock_quantity are required'
            });
        }

        const [result] = await db.execute(
            'INSERT INTO inventory (product_id, stock_quantity, supplier) VALUES (?, ?, ?)',
            [product_id, stock_quantity, supplier || null]
        );

        res.status(201).json({
            status: 'success',
            inventory_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateInventory = async (req, res) => {
    try {
        const { product_id, stock_quantity, supplier } = req.body;

        if (!product_id || stock_quantity === undefined) {
            return res.status(400).json({
                message: 'product_id and stock_quantity are required'
            });
        }

        const [result] = await db.execute(
            `UPDATE inventory
             SET product_id = ?, stock_quantity = ?, supplier = ?
             WHERE inventory_id = ?`,
            [product_id, stock_quantity, supplier || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Inventory not found' });
        }

        res.json({ status: 'success', message: 'Inventory updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteInventory = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM inventory WHERE inventory_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Inventory not found' });
        }

        res.json({ status: 'success', message: 'Inventory deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};