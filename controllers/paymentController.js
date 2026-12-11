const db = require('../config/db');

exports.getAllPayments = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                pay.payment_id,
                pay.order_id,
                pay.amount,
                pay.payment_type,
                pay.payment_date,
                o.total_amount
            FROM payment pay
            LEFT JOIN orders o
                ON pay.order_id = o.order_id
            ORDER BY pay.payment_id DESC
        `);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getPaymentById = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                pay.payment_id,
                pay.order_id,
                pay.amount,
                pay.payment_type,
                pay.payment_date,
                o.total_amount
            FROM payment pay
            LEFT JOIN orders o
                ON pay.order_id = o.order_id
            WHERE pay.payment_id = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createPayment = async (req, res) => {
    try {
        const {
            order_id,
            amount,
            payment_type,
            payment_date
        } = req.body;

        if (!order_id || amount === undefined) {
            return res.status(400).json({
                message: 'order_id and amount are required'
            });
        }

        let sql;
        let values;

        if (payment_date) {
            sql = `
                INSERT INTO payment
                (order_id, amount, payment_type, payment_date)
                VALUES (?, ?, ?, ?)
            `;

            values = [
                order_id,
                amount,
                payment_type || null,
                payment_date
            ];
        } else {
            sql = `
                INSERT INTO payment
                (order_id, amount, payment_type)
                VALUES (?, ?, ?)
            `;

            values = [
                order_id,
                amount,
                payment_type || null
            ];
        }

        const [result] = await db.execute(sql, values);

        await db.execute(
            `UPDATE coffee_table t
             JOIN orders o ON o.table_id = t.table_id
             SET t.status = 'available'
             WHERE o.order_id = ?`,
            [order_id]
        );

        res.status(201).json({
            status: 'success',
            payment_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updatePayment = async (req, res) => {
    try {
        const {
            order_id,
            amount,
            payment_type,
            payment_date
        } = req.body;

        if (!order_id || amount === undefined) {
            return res.status(400).json({
                message: 'order_id and amount are required'
            });
        }

        const [result] = await db.execute(
            `UPDATE payment
             SET order_id = ?,
                 amount = ?,
                 payment_type = ?,
                 payment_date = COALESCE(?, payment_date)
             WHERE payment_id = ?`,
            [
                order_id,
                amount,
                payment_type || null,
                payment_date || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        res.json({ status: 'success', message: 'Payment updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deletePayment = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM payment WHERE payment_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        res.json({ status: 'success', message: 'Payment deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};