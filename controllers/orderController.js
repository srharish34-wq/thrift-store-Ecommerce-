const Order = require('../models/Order');
const Product = require('../models/Product');

// Generate Order Number
const generateOrderNumber = () => {
    return 'ORD' + Date.now() + Math.floor(Math.random() * 1000);
};

// Create Order
exports.createOrder = async (req, res) => {
    try {
        const { products, shippingAddress, paymentMethod } = req.body;

        let totalAmount = 0;
        const orderProducts = [];

        for (let item of products) {
            const product = await Product.findById(item.productId);
            if (!product) {
                return res.status(404).json({ message: `Product not found` });
            }

            totalAmount += product.price * item.quantity;
            orderProducts.push({
                product: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                size: item.size
            });
        }

        const order = new Order({
            user: req.userId || null,
            orderNumber: generateOrderNumber(),
            products: orderProducts,
            totalAmount,
            shippingAddress,
            paymentMethod,
            orderStatus: 'Pending'
        });

        await order.save();

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            order
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get User Orders
exports.getUserOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .populate('products.product');
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// Get Single Order
exports.getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('products.product');
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.json(order);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};