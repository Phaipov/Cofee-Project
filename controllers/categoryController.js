const db = require('../config/db');

exports.getAllCategories = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM category ORDER BY category_id DESC'
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getCategoryById = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM category WHERE category_id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createCategory = async (req, res) => {
    try {
        const { category_name } = req.body;

        if (!category_name) {
            return res.status(400).json({ message: 'category_name is required' });
        }

        const [result] = await db.execute(
            'INSERT INTO category (category_name) VALUES (?)',
            [category_name]
        );

        res.status(201).json({
            status: 'success',
            category_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateCategory = async (req, res) => {
    try {
        const { category_name } = req.body;

        if (!category_name) {
            return res.status(400).json({ message: 'category_name is required' });
        }

        const [result] = await db.execute(
            'UPDATE category SET category_name = ? WHERE category_id = ?',
            [category_name, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json({ status: 'success', message: 'Category updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteCategory = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM category WHERE category_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json({ status: 'success', message: 'Category deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};