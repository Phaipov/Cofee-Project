const db = require('../config/db');

exports.getAllTables = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM coffee_table ORDER BY table_id DESC'
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getTableById = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM coffee_table WHERE table_id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Table not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createTable = async (req, res) => {
    try {
        const { table_number, capacity, status } = req.body;

        if (!table_number) {
            return res.status(400).json({ message: 'table_number is required' });
        }

        const [result] = await db.execute(
            'INSERT INTO coffee_table (table_number, capacity, status) VALUES (?, ?, ?)',
            [table_number, capacity || null, status || 'available']
        );

        res.status(201).json({
            status: 'success',
            table_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateTable = async (req, res) => {
    try {
        const { table_number, capacity, status } = req.body;

        if (!table_number) {
            return res.status(400).json({ message: 'table_number is required' });
        }

        const [result] = await db.execute(
            `UPDATE coffee_table
             SET table_number = ?, capacity = ?, status = ?
             WHERE table_id = ?`,
            [table_number, capacity || null, status || 'available', req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Table not found' });
        }

        res.json({ status: 'success', message: 'Table updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteTable = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM coffee_table WHERE table_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Table not found' });
        }

        res.json({ status: 'success', message: 'Table deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};