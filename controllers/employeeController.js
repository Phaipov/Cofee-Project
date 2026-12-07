const db = require('../config/db');

exports.getAllEmployees = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM employee ORDER BY employee_id DESC'
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getEmployeeById = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM employee WHERE employee_id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createEmployee = async (req, res) => {
    try {
        const { name, position, salary, phone } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }

        const [result] = await db.execute(
            'INSERT INTO employee (name, position, salary, phone) VALUES (?, ?, ?, ?)',
            [name, position || null, salary || 0, phone || null]
        );

        res.status(201).json({
            status: 'success',
            employee_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateEmployee = async (req, res) => {
    try {
        const { name, position, salary, phone } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }

        const [result] = await db.execute(
            `UPDATE employee
             SET name = ?, position = ?, salary = ?, phone = ?
             WHERE employee_id = ?`,
            [name, position || null, salary || 0, phone || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.json({ status: 'success', message: 'Employee updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteEmployee = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM employee WHERE employee_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.json({ status: 'success', message: 'Employee deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};