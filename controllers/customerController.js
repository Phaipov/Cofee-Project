const db = require('../config/db');

exports.getAllCustomers = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM customer ORDER BY customer_id DESC'
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getCustomerById = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM customer WHERE customer_id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createCustomer = async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }

        const [result] = await db.execute(
            'INSERT INTO customer (name, phone, email, address) VALUES (?, ?, ?, ?)',
            [name, phone || null, email || null, address || null]
        );

        res.status(201).json({
            status: 'success',
            customer_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateCustomer = async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }

        const [result] = await db.execute(
            `UPDATE customer
             SET name = ?, phone = ?, email = ?, address = ?
             WHERE customer_id = ?`,
            [name, phone || null, email || null, address || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        res.json({ status: 'success', message: 'Customer updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteCustomer = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM customer WHERE customer_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        res.json({ status: 'success', message: 'Customer deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};