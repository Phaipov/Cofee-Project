const db = require('../config/db');

exports.getAllOrders = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                o.order_id,
                o.customer_id,
                c.name AS customer_name,
                o.employee_id,
                e.name AS employee_name,
                o.table_id,
                t.table_number,
                o.order_date,
                o.total_amount
            FROM orders o
            LEFT JOIN customer c
                ON o.customer_id = c.customer_id
            LEFT JOIN employee e
                ON o.employee_id = e.employee_id
            LEFT JOIN coffee_table t
                ON o.table_id = t.table_id
            ORDER BY o.order_id DESC
        `);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                o.order_id,
                o.customer_id,
                c.name AS customer_name,
                o.employee_id,
                e.name AS employee_name,
                o.table_id,
                t.table_number,
                o.order_date,
                o.total_amount
            FROM orders o
            LEFT JOIN customer c
                ON o.customer_id = c.customer_id
            LEFT JOIN employee e
                ON o.employee_id = e.employee_id
            LEFT JOIN coffee_table t
                ON o.table_id = t.table_id
            WHERE o.order_id = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createOrder = async (req, res) => {
    try {
        const {
            customer_id,
            employee_id,
            table_id,
            total_amount,
            order_date
        } = req.body;

        if (total_amount === undefined) {
            return res.status(400).json({ message: 'total_amount is required' });
        }

        let sql;
        let values;

        if (order_date) {
            sql = `
                INSERT INTO orders
                (customer_id, employee_id, table_id, order_date, total_amount)
                VALUES (?, ?, ?, ?, ?)
            `;

            values = [
                customer_id || null,
                employee_id || null,
                table_id || null,
                order_date,
                total_amount
            ];
        } else {
            sql = `
                INSERT INTO orders
                (customer_id, employee_id, table_id, total_amount)
                VALUES (?, ?, ?, ?)
            `;

            values = [
                customer_id || null,
                employee_id || null,
                table_id || null,
                total_amount
            ];
        }

        const [result] = await db.execute(sql, values);

        res.status(201).json({
            status: 'success',
            order_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateOrder = async (req, res) => {
    try {
        const {
            customer_id,
            employee_id,
            table_id,
            order_date,
            total_amount
        } = req.body;

        if (total_amount === undefined) {
            return res.status(400).json({ message: 'total_amount is required' });
        }

        const [result] = await db.execute(
            `UPDATE orders
             SET customer_id = ?,
                 employee_id = ?,
                 table_id = ?,
                 order_date = COALESCE(?, order_date),
                 total_amount = ?
             WHERE order_id = ?`,
            [
                customer_id || null,
                employee_id || null,
                table_id || null,
                order_date || null,
                total_amount,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json({ status: 'success', message: 'Order updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteOrder = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM orders WHERE order_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json({ status: 'success', message: 'Order deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};