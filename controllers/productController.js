const db = require('../config/db');

exports.getAllProducts = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                p.product_id,
                p.category_id,
                p.name,
                p.price,
                p.description,
                c.category_name
            FROM product p
            LEFT JOIN category c
                ON p.category_id = c.category_id
            ORDER BY p.product_id DESC
        `);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                p.product_id,
                p.category_id,
                p.name,
                p.price,
                p.description,
                c.category_name
            FROM product p
            LEFT JOIN category c
                ON p.category_id = c.category_id
            WHERE p.product_id = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.createProduct = async (req, res) => {
    try {
        const data = req.body;

        if (Array.isArray(data)) {
            if (data.length === 0) {
                return res.status(400).json({ message: 'Data cannot be empty' });
            }

            const values = data.map(item => {
                if (!item.name || item.price === undefined) {
                    throw new Error('Each product needs name and price');
                }

                return [
                    item.category_id || null,
                    item.name,
                    item.price,
                    item.description || null
                ];
            });

            const [result] = await db.query(
                'INSERT INTO product (category_id, name, price, description) VALUES ?',
                [values]
            );

            return res.status(201).json({
                status: 'success',
                message: `${result.affectedRows} products added successfully`,
                startingId: result.insertId
            });
        }

        const { category_id, name, price, description } = data;

        if (!name || price === undefined) {
            return res.status(400).json({ message: 'Name and price are required' });
        }

        const [result] = await db.execute(
            'INSERT INTO product (category_id, name, price, description) VALUES (?, ?, ?, ?)',
            [category_id || null, name, price, description || null]
        );

        res.status(201).json({
            status: 'success',
            product_id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.updateProduct = async (req, res) => {
    try {
        const { category_id, name, price, description } = req.body;

        if (!name || price === undefined) {
            return res.status(400).json({ message: 'Name and price are required' });
        }

        const [result] = await db.execute(
            `UPDATE product
             SET category_id = ?, name = ?, price = ?, description = ?
             WHERE product_id = ?`,
            [category_id || null, name, price, description || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json({ status: 'success', message: 'Product updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM product WHERE product_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json({ status: 'success', message: 'Product deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || err.message });
    }
};