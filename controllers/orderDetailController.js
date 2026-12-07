const db = require('../config/db');

exports.getAllOrderDetails = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                od.detail_id,
                od.order_id,
                od.product_id,
                p.name AS product_name,
                od.quantity,
                od.price,
                (od.quantity * od.price) AS subtotal
            FROM order_detail od
            LEFT JOIN product p
                ON od.product_id = p.product_id
            ORDER BY od.detail_id DESC
        `);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getOrderDetailById = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                od.detail_id,
                od.order_id,
                od.product_id,
                p.name AS product_name,
                od.quantity,
                od.price,
                (od.quantity * od.price) AS subtotal
            FROM order_detail od
            LEFT JOIN product p
                ON od.product_id = p.product_id
            WHERE od.detail_id = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Order detail not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createOrderDetail = async (req, res) => {
    try {
        const {
            order_id,
            product_id,
            quantity,
            price
        } = req.body;

        if (!order_id || !product_id || quantity === undefined || price === undefined) {
            return res.status(400).json({
                message: 'order_id, product_id, quantity and price are required'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO order_detail
             (order_id, product_id, quantity, price)
             VALUES (?, ?, ?, ?)`,
            [order_id, product_id, quantity, price]
        );

        res.status(201).json({
            status: 'success',
            detail_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateOrderDetail = async (req, res) => {
    try {
        const {
            order_id,
            product_id,
            quantity,
            price
        } = req.body;

        if (!order_id || !product_id || quantity === undefined || price === undefined) {
            return res.status(400).json({
                message: 'order_id, product_id, quantity and price are required'
            });
        }

        const [result] = await db.execute(
            `UPDATE order_detail
             SET order_id = ?,
                 product_id = ?,
                 quantity = ?,
                 price = ?
             WHERE detail_id = ?`,
            [order_id, product_id, quantity, price, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Order detail not found' });
        }

        res.json({
            status: 'success',
            message: 'Order detail updated successfully'
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteOrderDetail = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM order_detail WHERE detail_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Order detail not found' });
        }

        res.json({
            status: 'success',
            message: 'Order detail deleted successfully'
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};